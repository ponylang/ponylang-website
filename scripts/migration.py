from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlencode

from markdown.extensions.toc import slugify

from feeds import ORIGIN
from links import local, resolve, tutorial_rules


def archives(posts):
    counts = Counter()
    for post in posts:
        counts['archive/' + post['date'][:4]] += 1
        for category in post['categories']:
            counts['categories/' + slugify(category, '-')] += 1
    counts[''] = len(posts)
    for key, count in counts.items():
        params = {}
        if key.startswith('archive/'):
            params['year'] = key.split('/')[1]
        if key.startswith('categories/'):
            name = key.split('/')[1]
            params['show'] = 'weekly' if name == 'last-week-in-pony' else name
        for number in range(1, (count + 9) // 10 + 1):
            if not key and number == 1:
                continue
            source = local('blog/' + key)
            if number > 1:
                source += f'page/{number}/'
                params['page'] = number
            yield source, '/blog/archive/?' + urlencode(params)


def migration(output, pages, posts, routes, sites):
    fragments = defaultdict(dict)
    rules = {}

    def add(source, target, status='301!'):
        if source == target or (source in rules and rules[source] != (target, status)):
            raise ValueError(f'Conflicting redirect: {source} to {target}')
        rules[source] = (target, status)

    for kind in ('Tutorial', 'Patterns'):
        folder, origin, prefix = sites[kind]
        host = origin.rstrip('/')
        for route, page in pages.items():
            if page['kind'] != kind or 'source' not in page:
                continue
            original = Path(page['source']).relative_to(folder)
            html = original.with_suffix('.html').as_posix()
            add(host + '/' + html, ORIGIN + route)
            add(host + '/' + original.as_posix(), ORIGIN + route.rstrip('/') + '.md')
            if html.endswith('/index.html') or html == 'index.html':
                add(host + '/' + html.removesuffix('index.html'), ORIGIN + route)
            else:
                add(host + '/' + html.removesuffix('.html'), ORIGIN + route)
        if kind == 'Tutorial':
            for old in sorted(tutorial_rules, key=lambda k: k.endswith('*')):
                if old.endswith('*'):
                    continue
                add(host + old, ORIGIN + resolve(old, origin, routes))
            for old, new in tutorial_rules.items():
                if old.endswith('*'):
                    add(host + old, host + new)
        for name in ('llms.txt', 'llms-full.txt', 'sitemap.xml', 'sitemap.xml.gz', 'robots.txt'):
            add(host + '/' + name, ORIGIN + '/' + name)
        add(host + '/assets/*', ORIGIN + '/' + prefix + '/assets/:splat')

    for line in Path('docs/_redirects').read_text().splitlines():
        if not line.startswith(('/', 'https://')):
            continue
        source, target, status = line.split()
        if '#' in source:
            path, fragment = source.split('#', 1)
            if path == '/faq/comparisons/':
                continue
            base = resolve(path, ORIGIN, routes).split('#')[0]
            fragments[base][fragment] = resolve(target, ORIGIN, routes)
        else:
            if source == '/faq/comparisons/':
                target = '/faq/about-pony/?from=comparisons'
            add(source, target, status)

    for route in pages:
        if route.split('/')[1] in ('use', 'faq', 'learn', 'discover'):
            add(route + 'index.md', route.rstrip('/') + '.md')
    for old, new in archives(posts):
        add(old, new)
        add(old + 'index.html', new)
    fragments['/'].update({
        'start-learning': '/learn/',
        'why-pony': '/discover/why-pony/',
        'why-not-pony': '/discover/why-not-pony/',
        'ponys-design-philosophy': '/discover/pony-philosophy/',
    })
    for post in posts:
        key = slugify(post['title'], '-')
        if key in fragments['/blog/']:
            raise ValueError('Ambiguous blog heading: ' + key)
        fragments['/blog/'][key] = post['route']
    fragments['/blog/archive/'] = fragments['/blog/']
    (output / '_redirects').write_text(''.join(
        f'{source} {target} {status}\n' for source, (target, status) in rules.items()))
    return fragments
