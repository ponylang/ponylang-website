import gzip
import json
import sys
import xml.etree.ElementTree as ET
from collections import defaultdict
from datetime import datetime
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit


class Page(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.ids = set()
        self.links = []
        self.canonical = []
        self.feeds = []
        self.feed(file.read_text())

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == 'link' and values.get('rel') == 'canonical':
            self.canonical.append(values.get('href'))
            return
        if tag == 'link' and values.get('rel') == 'alternate':
            self.feeds.append(values.get('href'))
            return
        if 'id' in values:
            self.ids.add(values['id'])
        for key in ('src', 'href'):
            if values.get(key):
                self.links.append(values[key])


def check_discovery(root):
    origin = 'https://www.ponylang.io/'
    pages = {origin + file.relative_to(root).as_posix().removesuffix('index.html')
             for file in root.rglob('index.html')}
    xml = (root / 'sitemap.xml').read_bytes()
    assert gzip.decompress((root / 'sitemap.xml.gz').read_bytes()) == xml
    urls = [node.text for node in ET.fromstring(xml).iterfind('.//{*}loc')]
    assert len(urls) == len(pages) and set(urls) == pages
    assert f'Sitemap: {origin}sitemap.xml' in (root / 'robots.txt').read_text()
    assert 'href="/feed_rss_created.xml"' in (root / 'community/news/index.html').read_text()
    for kind, field in [('created', 'date_published'), ('updated', 'date_modified')]:
        name = f'feed_json_{kind}.json'
        feed = json.loads((root / name).read_text())
        assert feed['feed_url'] == origin + name
        name = f'feed_rss_{kind}.xml'
        channel = ET.parse(root / name).find('channel')
        assert channel.find('{http://www.w3.org/2005/Atom}link').get('href') == origin + name
        items = channel.findall('item')
        assert len(items) == len(feed['items']) == 20
        times = [datetime.fromisoformat(i[field]) for i in feed['items']]
        assert times == sorted(times, reverse=True)
        assert len({i['id'] for i in feed['items']}) == len(items)
        for post, node, stamp in zip(feed['items'], items, times):
            assert post['id'] == post['url'] == node.findtext('guid') == node.findtext('link')
            assert post['id'] in pages and post['id'].startswith(origin + 'blog/')
            assert node.find('guid').get('isPermaLink') == 'true'
            assert node.find('source').get('url') == origin + name
            assert parsedate_to_datetime(node.findtext('pubDate')) == stamp
            assert post['title'] == node.findtext('title')
            assert post['content_html'].replace('\n', ' ') == node.findtext('description')
            assert post['tags'] == [tag.text for tag in node.findall('category')]
            assert [a['name'] for a in post['authors']] == [tag.text for tag in node.findall('{*}creator')]
    print('Checked canonical URLs, sitemap, robots and feed pairs')


def check(root):
    check_discovery(root)
    pages = {'/' + str(f.relative_to(root))[:-10]: Page(f)
             for f in root.rglob('index.html')}
    errors = defaultdict(list)
    children = defaultdict(set)
    for route, page in pages.items():
        if page.canonical != ['https://www.ponylang.io' + route]:
            errors['wrong canonical URL'].append(route)
        if sorted(page.feeds) != ['/feed_json_created.json', '/feed_rss_created.xml']:
            errors['wrong feed discovery links'].append(route)
        for link in page.links + page.feeds:
            target = urlsplit(urljoin('http://localhost' + route, link))
            if target.hostname in {'ponylang.io', 'www.ponylang.io',
                                   'patterns.ponylang.io', 'tutorial.ponylang.io'}:
                errors[link].append(route)
            if target.hostname != 'localhost':
                continue
            path = unquote(target.path)
            if path in pages:
                children[route].add(path)
                if target.fragment and unquote(target.fragment) not in pages[path].ids:
                    errors[path + '#' + target.fragment].append(route)
            elif not (root / path.lstrip('/')).is_file():
                errors[path].append(route)

    reached = set()
    todo = ['/']
    while todo:
        route = todo.pop()
        if route not in reached:
            reached.add(route)
            todo.extend(children[route])
    for missing in sorted(pages.keys() - reached):
        errors[missing].append('unreachable from /')
    for target, sources in errors.items():
        print(target, 'from', sources[0], f'({len(sources)} times)')
    print(len(pages), 'pages,', sum(len(p.links) for p in pages.values()),
          'references,', len(errors), 'invalid destinations')
    return bool(errors)


if __name__ == '__main__':
    sys.exit(check(Path(sys.argv[1])))
