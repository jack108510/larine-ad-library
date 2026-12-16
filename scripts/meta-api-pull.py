"""Pull new ads for listed brands from Meta's official Ad Library API into a review queue.

The token is read from the META_AD_LIBRARY_TOKEN environment variable (a GitHub
Actions secret in CI). It is never written to disk or printed. With no token set,
the script exits quietly so the weekly workflow stays dormant.

Pulled ads go to data/meta-api/queue.json, never straight onto the site. Under
AGENTS.md every public reference needs a visual review (no realistic-looking
people) and a style guide, which the API cannot provide. Reviewed entries are
published with scripts/import-style-batch.py as before.

What the API covers: ads about social issues, elections or politics anywhere,
plus commercial ads that were delivered in the EU (kept for a year after their
last impression). Commercial ads shown only outside the EU are not returned.

Usage:
  META_AD_LIBRARY_TOKEN=... python3 scripts/meta-api-pull.py [--brand NAME] [--dry-run] [--no-media]
"""
import argparse
import html
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / 'data/meta-api/brands.json'
QUEUE = ROOT / 'data/meta-api/queue.json'
MEDIA_DIR = ROOT / 'data/meta-api/media'
ADS = ROOT / 'data/ads.json'
GRAPH_VERSION = os.environ.get('META_GRAPH_VERSION', 'v24.0')
GRAPH = f'https://graph.facebook.com/{GRAPH_VERSION}/ads_archive'
FIELDS = ','.join([
    'id', 'page_id', 'page_name', 'ad_creation_time', 'ad_delivery_start_time', 'ad_delivery_stop_time',
    'ad_creative_bodies', 'ad_creative_link_titles', 'ad_creative_link_descriptions', 'ad_creative_link_captions',
    'ad_snapshot_url', 'publisher_platforms', 'languages', 'eu_total_reach',
])
RATE_LIMIT_CODES = {4, 17, 32, 613, 80000, 80001, 80003, 80004}
USER_AGENT = 'ad-library-pull/1.0'


class RateLimited(Exception):
    pass


class TokenProblem(Exception):
    pass


def redact(text, token):
    text = str(text)
    if token:
        text = text.replace(token, '[token]')
    return re.sub(r'access_token=[^&\s"\']+', 'access_token=[token]', text)


def read_json(path, default=None):
    try:
        return json.loads(Path(path).read_text())
    except FileNotFoundError:
        return default


def write_json(path, data):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n')


def http_get(url, timeout=60):
    req = urllib.request.Request(url, headers={'User-Agent': USER_AGENT})
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return res.read(), res.headers.get('Content-Type', '')


class Graph:
    def __init__(self, token, budget, pause=1.0):
        self.token, self.budget, self.pause, self.calls = token, budget, pause, 0

    def get(self, url):
        if self.calls >= self.budget:
            raise RateLimited(f'stopped after {self.calls} API calls (maxGraphCallsPerRun)')
        self.calls += 1
        if self.calls > 1:
            time.sleep(self.pause)
        try:
            body, _ = http_get(url)
            return json.loads(body)
        except urllib.error.HTTPError as err:
            try:
                error = json.loads(err.read()).get('error', {})
            except Exception:
                error = {}
            code = error.get('code')
            message = redact(error.get('message') or err.reason, self.token)
            if code in RATE_LIMIT_CODES:
                raise RateLimited(f'Meta rate limit (code {code}): {message}')
            if code in (190, 10, 200) or err.code in (401, 403):
                raise TokenProblem(f'Meta refused the token (code {code}): {message}')
            raise RuntimeError(f'Meta API error {err.code} (code {code}): {message}')

    def search(self, cfg, brand, max_pages=3):
        params = {
            'access_token': self.token,
            'ad_type': 'ALL',
            'ad_reached_countries': json.dumps(cfg.get('countries') or ['ALL']),
            'ad_active_status': cfg.get('adActiveStatus', 'ACTIVE'),
            'media_type': cfg.get('mediaType', 'ALL'),
            'fields': FIELDS,
            'limit': '50',
        }
        if brand.get('pageIds'):
            params['search_page_ids'] = json.dumps([str(x) for x in brand['pageIds'][:10]])
        else:
            params['search_terms'] = (brand.get('searchTerms') or brand['brand'])[:100]
        url, pages = GRAPH + '?' + urllib.parse.urlencode(params), 0
        while url and pages < max_pages:
            pages += 1
            data = self.get(url)
            for ad in data.get('data', []):
                yield ad
            url = (data.get('paging') or {}).get('next')


def norm(text):
    return re.sub(r'\s+', ' ', (text or '').strip().lower())


def matches_brand(ad, brand):
    if brand.get('pageIds'):
        return str(ad.get('page_id')) in {str(x) for x in brand['pageIds']}
    names = {norm(n) for n in brand.get('pageNames') or [brand['brand']]}
    return norm(ad.get('page_name')) in names


MEDIA_PATTERNS = [
    (re.compile(r'"video_hd_url":"([^"]+)"'), 'video'),
    (re.compile(r'"video_sd_url":"([^"]+)"'), 'video'),
    (re.compile(r'"video_preview_image_url":"([^"]+)"'), 'image'),
    (re.compile(r'"original_image_url":"([^"]+)"'), 'image'),
    (re.compile(r'"resized_image_url":"([^"]+)"'), 'image'),
    (re.compile(r'<video[^>]+poster="([^"]+)"'), 'image'),
    (re.compile(r'<img[^>]+src="(https://[^"]*(?:scontent|fbcdn)[^"]+)"'), 'image'),
]


def unescape_url(raw):
    raw = raw.encode('utf-8').decode('unicode_escape') if '\\u' in raw or '\\/' in raw else raw
    return html.unescape(raw.replace('\\/', '/'))


def find_creative(snapshot_html):
    """Return (kind, image_url) from an ad snapshot page; image_url may be a video poster."""
    kind, image = None, None
    for pattern, found_kind in MEDIA_PATTERNS:
        for raw in pattern.findall(snapshot_html):
            url = unescape_url(raw)
            if not url.startswith('https://'):
                continue
            host = urllib.parse.urlparse(url).hostname or ''
            if not (host.endswith('fbcdn.net') or host.endswith('facebook.com')):
                continue
            if re.search(r'/[sp]\d{2,3}x\d{2,3}/|_s\.jpg|profile', url):
                continue  # page avatars and small thumbnails
            if found_kind == 'video':
                kind = 'video'
                continue
            if image is None:
                image = url
        if image and kind:
            break
    return (kind or ('image' if image else None)), image


def save_image(raw, target):
    try:
        from PIL import Image
    except ImportError:
        target.write_bytes(raw)
        return None
    with Image.open(io.BytesIO(raw)) as image:
        image = image.convert('RGB')
        if min(image.size) < 100:
            raise ValueError('image too small')
        image.thumbnail((900, 1100))
        image.save(target, 'JPEG', quality=85)
        return image.size


def fetch_media(ad_id, snapshot_url, token):
    """Best effort: read the creative from Meta's snapshot page. Videos keep only a poster still."""
    try:
        page, _ = http_get(snapshot_url, timeout=45)
    except Exception as err:
        return {'status': 'missing', 'note': 'Snapshot page could not be read: ' + redact(err, token)}
    kind, image_url = find_creative(page.decode('utf-8', 'replace'))
    if not image_url:
        return {'status': 'missing', 'kind': kind, 'note': 'No image found on the snapshot page; open the source link to review.'}
    MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    target = MEDIA_DIR / f'{ad_id}.jpg'
    try:
        raw, _ = http_get(image_url, timeout=60)
        size = save_image(raw, target)
    except Exception as err:
        return {'status': 'missing', 'kind': kind, 'note': 'Image download failed: ' + redact(err, token)}
    media = {'status': 'saved', 'kind': kind, 'localPath': str(target.relative_to(ROOT))}
    if size:
        media['width'], media['height'] = size
    if kind == 'video':
        media['note'] = 'Video ad: only a still was saved. Review the full video on Meta before approving.'
    return media


def day(value):
    return value[:10] if value else None


def queue_entry(ad, brand, today, media):
    ad_id = str(ad['id'])
    return {
        'id': ad_id,
        'brand': brand['brand'],
        'page': ad.get('page_name'),
        'pageId': str(ad.get('page_id') or ''),
        'start': day(ad.get('ad_delivery_start_time')) or day(ad.get('ad_creation_time')),
        'stop': day(ad.get('ad_delivery_stop_time')),
        'readDate': today,
        'copies': None,
        'source': 'https://www.facebook.com/ads/library/?id=' + ad_id,
        'copy': {
            'bodies': ad.get('ad_creative_bodies') or [],
            'linkTitles': ad.get('ad_creative_link_titles') or [],
            'linkDescriptions': ad.get('ad_creative_link_descriptions') or [],
            'linkCaptions': ad.get('ad_creative_link_captions') or [],
        },
        'platforms': ad.get('publisher_platforms') or [],
        'languages': ad.get('languages') or [],
        'euTotalReach': ad.get('eu_total_reach'),
        'media': media,
        'origin': 'meta-ad-library-api',
        # Filled in by a person during visual review (AGENTS.md); import-style-batch.py refuses entries without them.
        'category': None,
        'observedStyle': None,
        'styleBlueprint': None,
        'visualReview': {'status': 'pending', 'realisticPeople': None},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--brand', action='append', help='Only pull these brand names (repeatable).')
    parser.add_argument('--dry-run', action='store_true', help='Call the API and report, but write nothing.')
    parser.add_argument('--no-media', action='store_true', help='Skip reading snapshot pages for images.')
    args = parser.parse_args()

    token = os.environ.get('META_AD_LIBRARY_TOKEN', '').strip()
    if not token:
        print('META_AD_LIBRARY_TOKEN is not set; nothing to pull.')
        return 0

    cfg = read_json(CONFIG)
    queue = read_json(QUEUE, {'about': 'Ads pulled from the Meta Ad Library API waiting for visual review. Not shown on the site.', 'entries': []})
    published = read_json(ADS)['entries']
    known = {a['id'] for a in published} | {a['id'] for a in queue['entries']}
    today = datetime.now(timezone.utc).date().isoformat()

    cutoff = (date.fromisoformat(today) - timedelta(days=cfg.get('pruneUnreviewedAfterDays', 90))).isoformat()
    pruned = [a for a in queue['entries'] if a['visualReview']['status'] == 'pending' and a['readDate'] < cutoff]
    queue['entries'] = [a for a in queue['entries'] if a not in pruned]

    graph = Graph(token, cfg.get('maxGraphCallsPerRun', 150))
    wanted = {b.lower() for b in args.brand or []}
    summary, stopped, config_changed, images = [], None, False, 0
    for brand in cfg['brands']:
        if wanted and brand['brand'].lower() not in wanted:
            continue
        added = 0
        try:
            for ad in graph.search(cfg, brand, cfg.get('maxPagesPerBrand', 3)):
                if not matches_brand(ad, brand):
                    continue
                if not brand.get('pageIds') and ad.get('page_id'):
                    brand.setdefault('discoveredPageIds', [])
                    if str(ad['page_id']) not in brand['discoveredPageIds']:
                        brand['discoveredPageIds'].append(str(ad['page_id']))
                        config_changed = True
                ad_id = str(ad['id'])
                if ad_id in known:
                    continue
                known.add(ad_id)
                media = {'status': 'skipped'}
                if not args.no_media and not args.dry_run and ad.get('ad_snapshot_url'):
                    media = fetch_media(ad_id, ad['ad_snapshot_url'], token)
                images += media.get('status') == 'saved'
                queue['entries'].append(queue_entry(ad, brand, today, media))
                added += 1
                if added >= cfg.get('maxNewPerBrand', 8):
                    break
        except RateLimited as err:
            stopped = str(err)
        except TokenProblem as err:
            print(str(err), file=sys.stderr)
            return 2
        summary.append({'brand': brand['brand'], 'added': added})
        if stopped:
            break

    # A page ID found by exact page-name match is promoted so later runs query by page, which is more precise.
    for brand in cfg['brands']:
        found = brand.pop('discoveredPageIds', None)
        if found and not brand.get('pageIds'):
            brand['pageIds'] = found[:10]
            config_changed = True

    total = sum(s['added'] for s in summary)
    result = {
        'added': total,
        'brandsWithNewAds': sum(1 for s in summary if s['added']),
        'brandsChecked': len(summary),
        'apiCalls': graph.calls,
        'imagesSaved': images,
        'pruned': len(pruned),
        'queueSize': len(queue['entries']),
        'stoppedEarly': stopped,
        'byBrand': [s for s in summary if s['added']],
    }
    if not args.dry_run:
        for old in pruned:
            path = old.get('media', {}).get('localPath')
            if path and (ROOT / path).is_file() and (ROOT / path).resolve().is_relative_to(MEDIA_DIR.resolve()):
                (ROOT / path).unlink()
        queue['lastPull'] = {'date': today, **{k: v for k, v in result.items() if k != 'byBrand'}}
        write_json(QUEUE, queue)
        if config_changed:
            write_json(CONFIG, cfg)
    print(json.dumps(result, indent=2))
    return 0


if __name__ == '__main__':
    sys.exit(main())
