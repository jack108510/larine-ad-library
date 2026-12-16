"""Get the Meta Ad Library token for a GitHub Actions run, from Jack's key vault or a repo secret.

Order:
  1. The key vault, when the VAULT_URL and VAULT_BROKER_KEY secrets are both set.
  2. The META_AD_LIBRARY_TOKEN secret (passed in as META_TOKEN_SECRET), as a fallback.

The token is masked in the Actions log, then written to $GITHUB_ENV as
META_AD_LIBRARY_TOKEN for later steps. Neither the token nor the broker key is
ever printed. With neither source set, it writes nothing and the pull stays off.

How the vault is called is set with repository variables (not secrets), because
these are not sensitive:
  VAULT_TOKEN_PATH    path added to VAULT_URL, e.g. /keys/meta-ad-library (required for the vault)
  VAULT_METHOD        GET (default) or POST
  VAULT_AUTH_HEADER   header that carries the broker key (default: Authorization)
  VAULT_AUTH_PREFIX   text before the key in that header (default: "Bearer "; set to "none" for no prefix)
  VAULT_TOKEN_FIELD   where the token is in a JSON reply, dotted (e.g. data.value). If unset, a
                      plain-text reply is used whole, and a JSON reply is read from "value",
                      "token" or "secret".
"""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request


def fail(message):
    print('::error::' + message)
    sys.exit(1)


def env(name, default=''):
    return (os.environ.get(name) or default).strip()


def from_vault():
    base, key, path = env('VAULT_URL'), env('VAULT_BROKER_KEY'), env('VAULT_TOKEN_PATH')
    if not path:
        raise ValueError('VAULT_TOKEN_PATH repository variable is not set')
    url = base.rstrip('/') + '/' + path.lstrip('/')
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme != 'https' or not parsed.hostname:
        raise ValueError('VAULT_URL must be an https address')
    method = env('VAULT_METHOD', 'GET').upper()
    if method not in ('GET', 'POST'):
        raise ValueError('VAULT_METHOD must be GET or POST')
    header = env('VAULT_AUTH_HEADER', 'Authorization')
    prefix = os.environ.get('VAULT_AUTH_PREFIX')
    prefix = 'Bearer ' if prefix is None or prefix.strip() == '' else ('' if prefix.strip().lower() == 'none' else prefix)
    req = urllib.request.Request(url, method=method, data=b'' if method == 'POST' else None,
                                 headers={header: prefix + key, 'Accept': 'application/json, text/plain', 'User-Agent': 'ad-library-pull/1.0'})
    try:
        with urllib.request.urlopen(req, timeout=30) as res:
            body = res.read().decode('utf-8', 'replace').strip()
            kind = res.headers.get('Content-Type', '')
    except urllib.error.HTTPError as err:
        raise ValueError(f'vault replied HTTP {err.code}') from None
    except urllib.error.URLError as err:
        raise ValueError(f'vault could not be reached ({err.reason})') from None
    field = env('VAULT_TOKEN_FIELD')
    if 'json' in kind or body.startswith('{'):
        try:
            data = json.loads(body)
        except json.JSONDecodeError:
            raise ValueError('vault reply looked like JSON but could not be read') from None
        if field:
            for part in field.split('.'):
                data = data.get(part) if isinstance(data, dict) else None
        else:
            data = next((data[k] for k in ('value', 'token', 'secret') if isinstance(data, dict) and isinstance(data.get(k), str)), None)
        if not isinstance(data, str) or not data.strip():
            raise ValueError('no token found in the vault reply; set VAULT_TOKEN_FIELD')
        return data.strip()
    if field:
        raise ValueError('VAULT_TOKEN_FIELD is set but the vault reply is not JSON')
    if not body or '\n' in body or ' ' in body:
        raise ValueError('vault reply is not a single token')
    return body


def main():
    token, source = None, None
    if env('VAULT_URL') and env('VAULT_BROKER_KEY'):
        try:
            token, source = from_vault(), 'key vault'
        except ValueError as err:
            print(f'::warning::Could not get the Meta token from the vault: {err}')
    if not token and env('META_TOKEN_SECRET'):
        token, source = env('META_TOKEN_SECRET'), 'META_AD_LIBRARY_TOKEN secret'
    if not token:
        if env('VAULT_URL') and env('VAULT_BROKER_KEY'):
            fail('The vault is set up but returned no token, and there is no META_AD_LIBRARY_TOKEN fallback.')
        print('No vault or META_AD_LIBRARY_TOKEN secret set yet; the pull stays off.')
        return 0
    if any(c.isspace() for c in token):
        fail(f'The token from the {source} contains spaces or line breaks; check what the vault stores.')
    print('::add-mask::' + token)
    out = env('GITHUB_ENV')
    if not out:
        fail('GITHUB_ENV is not set; run this inside GitHub Actions.')
    with open(out, 'a') as fh:
        fh.write(f'META_AD_LIBRARY_TOKEN<<EOF_META_TOKEN\n{token}\nEOF_META_TOKEN\n')
    print(f'Meta token loaded from the {source}.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
