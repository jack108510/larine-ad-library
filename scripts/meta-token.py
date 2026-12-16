"""Get the Meta Ad Library token for a GitHub Actions run, from Jack's key vault or a repo secret.

Order:
  1. The key vault at agent-keys.wildeautomations.com, when the AGENT_KEYS_BEARER secret is set.
     Only one alias is fetched: meta_access_token (GET /v1/secrets/{alias}, Bearer auth,
     JSON reply with the secret in "value"). Redirects are refused, and the broker key is
     only ever sent to that host.
  2. The META_AD_LIBRARY_TOKEN secret (passed in as META_TOKEN_SECRET), as a fallback.

The token is masked in the Actions log, then written to $GITHUB_ENV as
META_AD_LIBRARY_TOKEN for later steps. Neither the token nor the broker key is
ever printed, nor is the token's length. With neither source set, it writes
nothing and the pull stays off.
"""
import json
import os
import sys
import urllib.error
import urllib.request

VAULT_HOST = 'agent-keys.wildeautomations.com'
VAULT_ALIAS = 'meta_access_token'
VAULT_URL = f'https://{VAULT_HOST}/v1/secrets/{VAULT_ALIAS}'


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None  # an HTTPError is raised instead of following


def fail(message):
    print('::error::' + message)
    sys.exit(1)


def env(name):
    return (os.environ.get(name) or '').strip()


def from_vault(broker_key):
    req = urllib.request.Request(VAULT_URL, headers={
        'Authorization': 'Bearer ' + broker_key,
        'Accept': 'application/json',
        'User-Agent': 'curl/8.5.0',
    })
    opener = urllib.request.build_opener(NoRedirect)
    try:
        with opener.open(req, timeout=30) as res:
            payload = json.loads(res.read().decode('utf-8'))
    except urllib.error.HTTPError as err:
        hint = {401: ' (check the AGENT_KEYS_BEARER secret: the key once, no "Bearer " inside it)',
                404: f' (alias {VAULT_ALIAS} not found)'}.get(err.code, '')
        raise ValueError(f'vault replied HTTP {err.code}{hint}') from None
    except urllib.error.URLError as err:
        raise ValueError(f'vault could not be reached ({err.reason})') from None
    except json.JSONDecodeError:
        raise ValueError('vault reply was not JSON') from None
    value = payload.get('value') if isinstance(payload, dict) else None
    if not isinstance(value, str) or not value.strip():
        keys = sorted(payload) if isinstance(payload, dict) else type(payload).__name__
        raise ValueError(f'no "value" field in the vault reply (keys: {keys})')
    return value.strip()


def main():
    token, source = None, None
    broker_key = env('AGENT_KEYS_BEARER')
    if broker_key:
        try:
            token, source = from_vault(broker_key), 'key vault'
        except ValueError as err:
            print(f'::warning::Could not get the Meta token from the vault: {err}')
    if not token and env('META_TOKEN_SECRET'):
        token, source = env('META_TOKEN_SECRET'), 'META_AD_LIBRARY_TOKEN secret'
    if not token:
        if broker_key:
            fail('The vault key is set but no Meta token came back, and there is no META_AD_LIBRARY_TOKEN fallback.')
        print('No vault key or META_AD_LIBRARY_TOKEN secret set yet; the pull stays off.')
        return 0
    if any(c.isspace() for c in token):
        fail(f'The token from the {source} contains spaces or line breaks.')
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
