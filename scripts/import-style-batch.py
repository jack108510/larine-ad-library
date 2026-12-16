"""Import visually reviewed Meta stills and editorial style guides; no build or service.

Run only after full-image review under AGENTS.md. --reviewed attests that review;
it cannot detect people or establish source truth automatically.
"""
import argparse
import json
import re
from datetime import date
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_BATCH = 'style-expansion-2'
CATEGORIES = {'cartoon', 'animation', 'product-demo', 'motion-graphic', 'graphic'}
FIELDS = ('title', 'mood', 'composition', 'rendering', 'lighting', 'typography', 'texture', 'prompt')


def read(path):
    return json.loads(Path(path).read_text())


def validate_blueprint(blueprint, entry_id):
    for name in FIELDS:
        if not isinstance(blueprint.get(name), str) or not blueprint[name].strip():
            raise ValueError(f'{entry_id}: missing style field {name}')
    for name, minimum in [('palette', 2), ('steps', 4), ('checks', 3)]:
        values = blueprint.get(name)
        if not isinstance(values, list) or len(values) < minimum or any(not isinstance(x, str) or not x.strip() for x in values):
            raise ValueError(f'{entry_id}: incomplete {name}')
    return blueprint


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--selection', action='append', required=True)
    parser.add_argument('--existing-blueprints', required=True)
    parser.add_argument('--batch', default=DEFAULT_BATCH, help='Collection batch name; existing entries of this batch are replaced.')
    parser.add_argument('--image-prefix', default='batch2-', help='File name prefix for saved stills in images/.')
    parser.add_argument('--reviewed', action='store_true', help='Full stills were reviewed; no realistic human imagery or duplicate styles accepted.')
    args = parser.parse_args()
    BATCH = args.batch
    if not args.reviewed:
        parser.error('Review full stills under AGENTS.md before using --reviewed.')
    seed = read(ROOT / 'data/ads.json')
    retained = [a for a in seed['entries'] if a.get('collectionBatch') != BATCH]
    ids = {a['id'] for a in retained}
    styles = read(args.existing_blueprints)
    if 'blueprints' in styles:
        styles = styles['blueprints']
    for entry_id, blueprint in styles.items():
        validate_blueprint(blueprint, entry_id)
    for ad in retained:
        if ad['publication']['status'] == 'published' and ad['id'] not in styles:
            raise ValueError(f"Existing public source lacks a style guide: {ad['id']}")
    additions, seen_pixels = [], set()
    candidates = [a for path in args.selection for a in read(path)['entries']]
    # Validate the entire selection before writing canonical data or media.
    for candidate in candidates:
        entry_id = candidate['id']
        if not re.fullmatch(r'\d+', entry_id) or entry_id in ids:
            raise ValueError(f'Duplicate or invalid source id: {entry_id}')
        ids.add(entry_id)
        if candidate['category'] not in CATEGORIES:
            raise ValueError(f'{entry_id}: unreviewed category')
        if candidate.get('visualReview', {}).get('realisticPeople') is not False:
            raise ValueError(f'{entry_id}: full still must have an explicit no-realistic-people review')
        start, read_date = date.fromisoformat(candidate['start']), date.fromisoformat(candidate['readDate'])
        if start > read_date:
            raise ValueError(f'{entry_id}: start date is later than observation')
        if candidate['source'] != 'https://www.facebook.com/ads/library/?id=' + entry_id:
            raise ValueError(f'{entry_id}: source URL mismatch')
        if not candidate.get('brand') or not candidate.get('page'):
            raise ValueError(f'{entry_id}: missing credit')
        copies = candidate.get('copies')
        if copies is not None and (type(copies) is not int or copies < 1):
            raise ValueError(f'{entry_id}: copies must be explicitly observed positive count or null')
        image_path = Path(candidate['media']['localPath'])
        with Image.open(image_path) as image:
            if min(image.size) < 100:
                raise ValueError(f'{entry_id}: image is too small')
            pixels = image.convert('RGB').resize((80, 80)).tobytes()
            if pixels in seen_pixels:
                raise ValueError(f'{entry_id}: duplicate creative pixels')
            seen_pixels.add(pixels)
        styles[entry_id] = validate_blueprint(candidate['styleBlueprint'], entry_id)
    for candidate in candidates:
        entry_id, brand = candidate['id'], candidate['brand']
        target = ROOT / 'images' / (args.image_prefix + entry_id + '.jpg')
        with Image.open(candidate['media']['localPath']) as image:
            image = image.convert('RGB')
            image.thumbnail((900, 1100))
            image.save(target, quality=88)
            width, height = image.size
        media_path = str(target.relative_to(ROOT))
        entry = {
            'id': entry_id, 'slug': re.sub(r'[^a-z0-9]+', '-', brand.lower()).strip('-') + '-' + entry_id,
            'styleId': 'benefit-graphic', 'observedStyle': candidate['observedStyle'],
            'brand': brand, 'page': candidate['page'], 'angle': candidate['styleBlueprint']['title'],
            'format': 'Image', 'start': candidate['start'], 'copies': candidate.get('copies'),
            'readDate': candidate['readDate'], 'source': candidate['source'],
            'media': {'src': media_path, 'poster': media_path, 'width': width, 'height': height},
            'reference': {'product': 'Your product or subject', 'buyer': 'Your intended viewer', 'problem': 'Your own message', 'tried': 'Your own context', 'promise': 'A benefit you can substantiate', 'cta': 'Your next action'},
            'contentType': 'product-demo' if candidate['category'] == 'product-demo' else 'brand-graphic',
            'publication': {'status': 'published', 'reason': 'Full still visually reviewed for the selected style; no realistic-looking people.'},
            'visualReview': {'status': 'approved', 'category': candidate['category'], 'realisticPeople': False, 'reviewedAt': candidate['readDate'], 'scope': 'Full still image', 'notes': candidate.get('reviewNotes') or 'Full creative reviewed: stylized illustration, product/interface demo or designed graphic; no realistic human imagery visible.'},
            'aiProvenance': {'status': 'unverified', 'sources': []},
            'evidence': {'observedActive': True, 'winningVerified': False, 'performanceVerified': False},
            'collectionBatch': BATCH,
        }
        if candidate.get('reference'):
            entry['reference'] = candidate['reference']
        if candidate.get('strategy'):
            entry['strategy'] = candidate['strategy']
        additions.append(entry)
    seed['entries'] = retained + additions
    seed['latestReadDate'] = max(a['readDate'] for a in seed['entries'])
    (ROOT / 'data/ads.json').write_text(json.dumps(seed, indent=2) + '\n')
    (ROOT / 'data/style-blueprints.json').write_text(json.dumps(styles, indent=2) + '\n')
    print(json.dumps({'added': len(additions), 'public': sum(a['publication']['status'] == 'published' for a in seed['entries']), 'styles': len(styles)}))


if __name__ == '__main__':
    main()
