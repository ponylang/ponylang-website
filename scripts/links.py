import os.path
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit, urlunsplit

import yaml


def stem(path):
    return path.rstrip('/').removesuffix('.html').removesuffix('.md').removesuffix('/index')


def local(path):
    return '/' + path.strip('/') + '/' if path.strip('/') else '/'


def pattern_path(path):
    if path == '/async' or path.startswith('/async/'):
        return '/asynchronous' + path[len('/async'):]
    return path


tutorial_rules = yaml.safe_load(Path('scripts/tutorial-links.yml').read_text())
redirects = {}
for line in Path('docs/_redirects').read_text().splitlines():
    if line.startswith('/'):
        source, destination, *_ = line.split()
        redirects[source.replace('/#', '#').rstrip('/')] = destination


def resolve(raw, base, routes, *, source=None, source_routes=None):
    if not raw or raw.startswith(('#', 'mailto:', 'tel:')):
        return raw
    if source and source_routes:
        reference = urlsplit(raw)
        if (not reference.scheme and not reference.netloc and reference.path
                and not reference.path.startswith('/')):
            filename = os.path.normpath(os.path.join(os.path.dirname(source), unquote(reference.path)))
            if filename in source_routes:
                return urlunsplit(('', '', source_routes[filename], reference.query, reference.fragment))
    url = urlsplit(urljoin(base, raw))
    host = url.hostname
    path = unquote(url.path)
    fragment = '#' + url.fragment if url.fragment else ''
    query = '?' + url.query if url.query else ''
    if host == 'tutorial.ponylang.io':
        for old, new in sorted(tutorial_rules.items(), key=lambda pair: pair[0].endswith('*')):
            if old == path or (old.endswith('*') and path.startswith(old[:-1])):
                path = new.replace(':splat', path[len(old)-1:])
                break
        if path.startswith('/assets/'):
            return '/learn/tutorial' + path + query + fragment
        page = stem(path) or ('/introduction' if fragment else '')
        return local('/learn/tutorial' + page) + query + fragment
    if host == 'patterns.ponylang.io':
        if path.startswith('/assets/'):
            return '/use/patterns' + path + query + fragment
        return local('/use/patterns' + pattern_path(stem(path))) + query + fragment
    if host not in {'ponylang.io', 'www.ponylang.io', 'ponylang.org', 'www.ponylang.org'}:
        return raw
    if path in routes:
        return routes[path] + query + fragment
    if path.startswith(('/media/', '/assets/')) or path.endswith(('.pdf', '.bash', '.sh')):
        return path + fragment
    if path.rstrip('/') == '/blog/categories/last-week-in-pony':
        return '/blog/archive/?show=weekly'
    if path.rstrip('/') == '/use/debugging/custom-ponyc-builds':
        path = '/use/compiler/custom-ponyc-builds/'
    if path.rstrip('/') == '/community/planet-pony' and fragment == '#2019':
        fragment = '#talks-presentations'
    if path.startswith('/blog/'):
        fragment = {
            '#we-re-migrating-container-images-from-dockerhub-to-github-container-registry':
                '#were-migrating-container-images-from-dockerhub-to-github-container-registry',
            '#stdlib-ponylang-io-improved': '#stdlibponylangio-improved',
            '#we-ve-broken-documentation-generation': '#weve-broken-documentation-generation',
        }.get(fragment, fragment)
    seen = set()
    while True:
        key = path.rstrip('/')
        if (key, fragment) in seen:
            raise ValueError(f'Redirect cycle for {raw} on {base}')
        seen.add((key, fragment))
        if key == '/use/pony-performance-cheatsheet' and fragment == '#avoid-error':
            return ('https://github.com/ponylang/ponylang-website/blob/'
                    '49195efe459a6aa12ebc47caf3115c3ad6faef3b/content/'
                    'reference/pony-performance-cheatsheet.md#L279')
        if fragment and key + fragment in redirects:
            dest = redirects[key + fragment]
            fragment = ''
        elif key in redirects:
            dest = redirects[key]
        elif path.startswith('/reference/'):
            dest = path.replace('/reference/', '/use/', 1)
        else:
            return local(stem(path)) + query + fragment
        if dest.startswith(('https://', 'http://')):
            return dest
        path, sep, anchor = dest.partition('#')
        if sep:
            fragment = '#' + anchor
