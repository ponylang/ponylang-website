import json
import os
import re
import shutil
from pathlib import Path
from urllib.parse import urlsplit

import markdown
import yaml
from bs4 import BeautifulSoup
from pymdownx.superfences import fence_code_format

from migration import migration
from feeds import ORIGIN, write_feeds, write_sitemap
from links import local, pattern_path, resolve, stem


OUTPUT = Path('public')
AUTHORS = yaml.safe_load(Path('docs/blog/.authors.yml').read_text())['authors']
SITES = {
    'Docs': ('docs', 'https://www.ponylang.io/', ''),
    'Tutorial': ('tutorial/docs', 'https://tutorial.ponylang.io/', 'learn/tutorial'),
    'Patterns': ('patterns/docs', 'https://patterns.ponylang.io/', 'use/patterns'),
}
HUBS = {'/', '/learn/', '/use/', '/discover/', '/community/', '/contribute/',
        '/blog/', '/faq/', '/learn/tutorial/'}


def navigation():
    tree = yaml.safe_load(Path('scripts/navigation.yml').read_text())
    for kind in ('Tutorial', 'Patterns'):
        folder = kind.lower()
        root = SITES[kind][2]
        chapters = []
        if kind == 'Tutorial':
            chapters.append(dict(path=root + '/introduction', label='Introduction'))
        for entry in yaml.safe_load(Path(folder, 'nav.yml').read_text())['nav'][1:]:
            (label, items), = entry.items()
            overview, *lessons = [next(iter(item.items())) for item in items]

            def path(name):
                suffix = stem('/' + name)
                return root + (pattern_path(suffix) if kind == 'Patterns' else suffix)

            chapters.append(dict(path=path(overview[1]), label=label, children=[
                dict(label=title, path=path(name)) for title, name in lessons]))
        tree[root] = chapters
    return tree


def entries(nodes, parent):
    for node in nodes:
        yield local(node['path']), node, parent
        yield from entries(node.get('children', []), local(node['path']))


def renderer(kind):
    extensions = ['admonition', 'attr_list', 'footnotes', 'pymdownx.details',
                  'pymdownx.highlight', 'pymdownx.smartsymbols',
                  'pymdownx.superfences', 'smarty', 'tables', 'toc']
    config = {
        'pymdownx.superfences': {'custom_fences': [
            dict(name='mermaid', **{'class': 'mermaid'}, format=fence_code_format)
        ]},
        'pymdownx.highlight': {'guess_lang': False},
    }
    if kind == 'Tutorial':
        extensions.append('pymdownx.snippets')
        config['pymdownx.snippets'] = {
            'base_path': ['tutorial/code-samples'], 'check_paths': True,
            'restrict_base_path': True, 'dedent_subsections': True,
            'url_download': False,
        }
    return markdown.Markdown(extensions=extensions, extension_configs=config)


def article(source, kind, md):
    folder, host, prefix = SITES[kind]
    name = source.relative_to(folder).as_posix()
    raw = source.read_text()
    metadata = {}
    if raw.startswith('---\n'):
        _, header, raw = raw.split('---\n', 2)
        metadata = yaml.safe_load(header)
    if metadata.get('draft'):
        return
    path = stem('/' + name)
    info = {}
    if name.startswith('blog/posts/'):
        date = metadata['date'].isoformat()[:10]
        path = f"/blog/{date[:4]}/{date[5:7]}/{metadata['slug']}"
        info = dict(date=date, published=metadata['date'].isoformat(),
                    authors=[AUTHORS[a]['name'] for a in metadata['authors']],
                    categories=['Runtime' if name == 'runtime' else name
                                for name in metadata.get('categories', [])],
                    description=metadata.get('description'))
    elif kind == 'Tutorial' and not path:
        path = '/introduction'
    elif kind == 'Patterns':
        path = pattern_path(path)
    route = local(prefix + path)
    if kind == 'Tutorial':
        raw = '\n'.join(md.preprocessors['snippet'].run(raw.splitlines()))
        if '--8<--' in raw:
            raise ValueError(f'Unresolved sample in {source}')
    html = md.reset().convert(raw)
    return dict(route=route, source=str(source), base=host + name, html=html, raw=raw,
                kind='Blog' if info else kind, title=metadata.get('title'), **info)


SECTIONS = ('learn', 'discover', 'use', 'faq')


def markdown_links(text, route, links):
    def rewrite(match):
        if match['code']:
            return match[0]
        target = links.get(match['url'])
        if not target:
            return match[0]
        if target.startswith('#'):
            target = route + target
        path = urlsplit(target).path
        if target == path and path.endswith('/') and path.split('/')[1] in SECTIONS:
            target = path[:-1] + '.md'
        return match['prefix'] + ORIGIN + target

    return re.sub(
        r'(?P<code>^ *```.*?^ *```[ ]*$|`[^`\n]*`)|'
        r"""(?P<prefix>\]\(|(?:href|src)=["'])(?P<url>[^"')\s]+(?:\(\)[^"')\s]*)?)""",
        rewrite, text, flags=re.DOTALL | re.MULTILINE)


def prepare(page, routes, source_routes):
    soup = BeautifulSoup(page.pop('html'), 'html.parser')
    links = {}
    for tag in soup.select('[href], [src]'):
        key = 'href' if tag.has_attr('href') else 'src'
        original = tag[key]
        if tag[key].endswith('/feed_rss_created.xml'):
            tag[key] = '/feed_rss_created.xml'
        elif page['kind'] == 'Tutorial' and tag[key] == 'https://github.com/ponylang/ponyc/blob/main/INSTALL.md':
            tag[key] = '/learn/installing-pony/'
        else:
            tag[key] = resolve(tag[key], page['base'], routes,
                               source=page.get('source'), source_routes=source_routes)
        if tag[key].startswith(('/', '#')):
            links[original] = tag[key]
    if page['route'].split('/')[1] in SECTIONS:
        page['raw'] = markdown_links(page['raw'], page['route'], links)
    for control in soup.select('.propExperiment input'):
        control['autocomplete'] = 'off'
    if page['kind'] != 'Blog' and soup.h1:
        heading = soup.h1.extract()
        page['title'] = heading.get_text(strip=False).strip()
        page['anchor'] = heading.get('id')
    if not page.get('title'):
        raise ValueError(f"Missing heading for {page['route']}")
    page['outline'] = [dict(id=h['id'], title=h.get_text().strip(), level=h.name)
                       for h in soup.select('h2[id], h3[id]')]
    page['body'] = str(soup)
    summary = ' '.join(soup.p.stripped_strings) if soup.p else page['title']
    page['summary'] = page.get('description') or (summary if len(summary) <= 240 else
                                                 summary[:239].rsplit(' ', 1)[0] + '…')
    page['diagrams'] = bool(soup.select_one('.mermaid'))


def write_markdown(pages):
    links = ['# Pony', '']
    full = []
    for route, page in sorted(pages.items()):
        if route.split('/')[1] not in SECTIONS:
            continue
        text = page['raw']
        target = route.rstrip('/') + '.md'
        output = OUTPUT / target[1:]
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(text + '\n')
        links.append(f"- [{page['title']}](https://www.ponylang.io{target})")
        full.append(text)
    (OUTPUT / 'llms.txt').write_text('\n'.join(links) + '\n')
    (OUTPUT / 'llms-full.txt').write_text('\n\n'.join(full) + '\n')


def build():
    pages = {}
    routes = {}
    for kind, (folder, host, prefix) in SITES.items():
        md = renderer(kind)
        for source in sorted(Path(folder).rglob('*.md')):
            page = article(source, kind, md)
            if page is None:
                continue
            route = page['route']
            if route in pages:
                raise ValueError(f'Duplicate route {route} in {source}')
            pages[route] = page
            if kind == 'Docs':
                routes['/' + source.relative_to(folder).as_posix()] = route
        shutil.copytree(Path(folder, 'assets'), OUTPUT / prefix / 'assets', dirs_exist_ok=True)
    shutil.copytree('docs/media', OUTPUT / 'media', dirs_exist_ok=True)
    scripts = 'contribute/developer-resources/performance-testing-scripts'
    shutil.copytree(Path('docs', scripts), OUTPUT / scripts, dirs_exist_ok=True)
    shutil.copy('docs/benchmarks_all.pdf', OUTPUT)
    shutil.copy('tutorial/LICENSE', OUTPUT / 'learn/tutorial/license.txt')
    shutil.copy('patterns/LICENSE.md', OUTPUT / 'use/patterns/license.txt')

    tree = navigation()
    for section, nodes in tree.items():
        for route, node, parent in entries(nodes, local(section)):
            if 'intro' in node:
                html = '<p>' + node['intro'] + '</p>'
                pages[route] = dict(route=route, kind='Docs', title=node['label'],
                                    html=html, raw='# ' + node['label'] + '\n\n' + html,
                                    base=SITES['Docs'][1])
            elif parent == '/discover/what-makes-pony-different/':
                file = Path('src/properties', route.split('/')[-2] + '.html')
                pages[route] = dict(route=route, kind='Docs', html=file.read_text(),
                                    raw=file.read_text(), base=SITES['Docs'][1])
            pages[route].update(parent=parent, label=node['label'], section=section)
    source_routes = {page['source']: route for route, page in pages.items() if 'source' in page}
    for route, page in pages.items():
        prepare(page, routes, source_routes)
        if page.get('section') == 'learn/tutorial' and route.count('/') == 4:
            page['title'] = page['label']
    chapters = tree['learn/tutorial']
    pages['/learn/tutorial/'] = dict(kind='Tutorial', title='Pony tutorial', raw='# Pony tutorial\n\n' + '\n'.join(
        f"- [{node['label']}](https://www.ponylang.io/{node['path']}.md)" for node in chapters))
    posts = [p for p in pages.values() if p['kind'] == 'Blog']
    if not os.getenv('POST_DATES'):
        raise SystemExit('Run python3 scripts/build.py OUTPUT_DIRECTORY for feed timestamps.')
    fragments = migration(OUTPUT, pages, posts, routes, SITES)
    write_feeds(OUTPUT, posts, json.loads(os.environ['POST_DATES']), routes, source_routes)
    write_sitemap(OUTPUT, set(pages) | {'/blog/archive/', '/site-map/'})
    shutil.copy('docs/robots.txt', OUTPUT)
    write_markdown(pages)
    pages = {k: v for k, v in pages.items() if k not in HUBS}
    for page in pages.values():
        for field in ('base', 'raw'):
            del page[field]
    Path('content.json').write_text(json.dumps({
        'pages': pages, 'tree': tree, 'fragments': fragments,
    }, ensure_ascii=False))


if __name__ == '__main__':
    build()
