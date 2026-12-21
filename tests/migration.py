import argparse
import json
import os
import re
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from http.client import HTTPConnection
from pathlib import Path
from urllib.parse import urljoin, urlsplit


HOSTS = ('www.ponylang.io', 'tutorial.ponylang.io', 'patterns.ponylang.io')


def local_url(base, url):
    target = urlsplit(url)
    port = base + HOSTS.index(target.hostname)
    return target._replace(scheme='http', netloc=f'127.0.0.1:{port}').geturl()


def request(url):
    resource = urlsplit(url)
    assert resource.hostname == '127.0.0.1', url
    conn = HTTPConnection(resource.hostname, resource.port, timeout=10)
    path = resource.path + ('?' + resource.query if resource.query else '')
    conn.request('GET', path)
    response = conn.getresponse()
    target = response.getheader('Location')
    result = (response.status, urljoin(url, target) if target else None, response.read())
    conn.close()
    return result


def follow(url):
    seen = set()
    while url not in seen:
        seen.add(url)
        status, target, body = request(url)
        if status == 200:
            return url, body
        assert status in (301, 307) and target, (url, status)
        url = target
    raise ValueError(f'Redirect loop at {url}')


def check_pages(base, legacy):
    count = headings = post_links = 0
    listings = {}
    for site in ('website', 'tutorial', 'patterns'):
        old = legacy / site / 'site'
        for node in ET.parse(old / 'sitemap.xml').iterfind('.//{*}loc'):
            source = node.text
            path = urlsplit(source).path
            file = old / path.lstrip('/')
            if file.is_dir():
                file /= 'index.html'
            original = file.read_text()
            url, body = follow(local_url(base, source))
            route = urlsplit(url).path
            assert urlsplit(url).port == base, url
            count += 1
            html = body.decode()
            if route in ('/blog/', '/blog/archive/'):
                aliases = json.JSONDecoder().raw_decode(html.split('const aliases = ', 1)[1])[0]
                links = re.findall(r'<h2 id="([^"]+)"><a class="toclink" href="([^"]+)"', original)
                assert links, source
                expected = []
                for key, link in links:
                    dest = urlsplit(urljoin(source, link)).path
                    assert aliases.get(key) == dest, (source, key, dest)
                    expected.append(dest)
                    post_links += 1
                if route == '/blog/archive/':
                    assert path.startswith('/blog/') and url not in listings, source
                    status, dest, _ = request(local_url(base, source + 'index.html'))
                    assert status == 301 and dest == url, (source, status, dest, url)
                    heading, = re.findall(r'<h1 id="([^"]+)"', original)
                    listings[url] = (heading, expected)
                    continue
            if site == 'website':
                assert route == path, (source, route)
            else:
                suffix = path.removesuffix('.html').removesuffix('index')
                if site == 'tutorial':
                    expected = '/learn/tutorial' + ('/introduction' if suffix == '/' else suffix)
                else:
                    expected = '/use/patterns' + suffix.replace('/async/', '/asynchronous/')
                assert route == expected.rstrip('/') + '/', (source, route)
            ids = re.findall(r'<h[1-6][^>]*?\bid="([^"]+)"', original)
            for anchor in ids:
                if path == '/' and anchor in ('why-pony', 'why-not-pony', 'start-learning',
                                              'ponys-design-philosophy'):
                    continue
                if path == '/blog/' and anchor in aliases:
                    continue
                assert html.count(f' id="{anchor}"') == 1, (url, anchor)
                headings += 1
    print(f'Checked {count} sitemap URLs, {headings} retained headings and {post_links} post links')
    return listings


def check_browser(base, listings, legacy):
    from playwright.sync_api import sync_playwright, expect

    home = f'http://127.0.0.1:{base}'
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        page = browser.new_page(viewport={'width': 390, 'height': 800})
        page.route('https://**/*', lambda route: route.abort())
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        for url, (heading, expected) in listings.items():
            page.goto(url)
            expect(page.locator('#archive .controls')).to_be_visible()
            expect(page.locator('h1')).to_have_id(heading)
            actual = page.locator('#archive li:visible a').evaluate_all('as => as.map(a => a.pathname)')
            assert expected and expected == actual, (url, expected, actual)
        print(f'Checked post order on {len(listings)} archive pages')
        samples = [
            (0, '/#start-learning', '/learn/'),
            (0, '/#why-pony', '/discover/why-pony/'),
            (0, '/#why-not-pony', '/discover/why-not-pony/'),
            (0, '/#ponys-design-philosophy', '/discover/pony-philosophy/'),
            (0, '/faq/comparisons/', '/faq/about-pony/#erlang-elixir-comparison'),
            (0, '/faq/comparisons/#pony-actors-lightweight', '/faq/runtime/#pony-actors-lightweight'),
            (0, '/faq/#Foo%28%29-create-apply', '/faq/code/#Foo()-create-apply'),
            (0, '/faq/#green-threads', '/faq/runtime/#green-threads'),
            (0, '/reference/#performance', '/use/performance/'),
            (0, '/reference/#coverage', '/use/testing/'),
            (0, '/community/#papers', '/learn/papers/'),
            (1, '/index.html#help-us', '/learn/tutorial/introduction/#help-us'),
            (1, '/c-ffi/calling-c.html#ffi-functions-raising-errors',
             '/learn/tutorial/c-ffi/calling-c/#ffi-functions-raising-errors'),
            (2, '/code-sharing/index.html#mixin', '/use/patterns/code-sharing/#mixin'),
        ]
        blog = legacy / 'website/site/blog'
        for path in ('', 'categories/last-week-in-pony/page/2/', 'archive/2017/'):
            source = '/blog/' + path
            original = (blog / path / 'index.html').read_text()
            for key, dest in re.findall(r'<h2 id="([^"]+)"><a class="toclink" href="([^"]+)"', original):
                samples.append((0, source + '#' + key, urljoin(source, dest)))
        for offset, old, expected in samples:
            page.goto(f'http://127.0.0.1:{base + offset}{old}', wait_until='commit')
            expect(page).to_have_url(home + expected)
            if '#' in expected:
                anchor = expected.split('#')[1]
                expect(page.locator(f'[id="{anchor}"]')).to_have_count(1)
        page.reload()
        expect(page).to_have_url(home + samples[-1][2])
        assert not errors, errors
        browser.close()
    print(f'Checked {len(samples)} browser bookmarks')


def check_captures(root, base, audit, legacy):
    for variant in ('created', 'updated'):
        name = f'feed_json_{variant}.json'
        captured = json.loads((audit / name).read_text())['items']
        actual = json.loads((root / name).read_text())['items']
        assert len(captured) == 20 and len(actual) == len(captured)
        for old, new in zip(captured, actual):
            for key in ('id', 'url', 'title', 'tags', 'authors', 'content_html',
                        'date_modified', 'date_published'):
                assert new[key] == old[key], (name, key, old['id'], new['id'])
        name = f'feed_rss_{variant}.xml'
        before = ET.parse(audit / name).findall('./channel/item')
        after = ET.parse(root / name).findall('./channel/item')
        assert len(before) == len(after) == 20
        for old, new in zip(before, after):
            for key in ('guid', 'link', 'title', 'category', '{*}creator'):
                assert [t.text for t in old.findall(key)] == [t.text for t in new.findall(key)], key
            assert parsedate_to_datetime(old.findtext('pubDate')) == parsedate_to_datetime(new.findtext('pubDate'))
            assert old.findtext('description') == new.findtext('description')
            assert old.find('source').attrib == new.find('source').attrib
    print('Checked four feeds against captures')
    downloads = (audit / 'downloads.tsv').read_text().splitlines()
    for line in downloads:
        kind, old, expected, *_ = line.split('\t')
        if old == 'https://tutorial.ponylang.io/index.md':
            expected = '/learn/tutorial/introduction.md'
        target, data = follow(local_url(base, old))
        assert target == f'http://127.0.0.1:{base}' + expected, (old, target, expected)
        assert data == (root / expected[1:]).read_bytes() and data, old
        if kind == 'file':
            url = urlsplit(old)
            site = ('website', 'tutorial', 'patterns')[HOSTS.index(url.hostname)]
            assert data == (legacy / site / 'site' / url.path[1:]).read_bytes(), old
    print(f'Checked {len(downloads)} old download URLs')


def check_aliases(base):
    home = f'http://127.0.0.1:{base}'
    for source, expected in [
        ('/index.xml', '/feed_rss_created.xml'), ('/blog/index.xml', '/feed_rss_created.xml'),
        ('/images/logo.png', '/assets/logo.png'), ('/reference/', '/use/debugging/'),
        ('/categories/release/index.xml', 'https://github.com/ponylang/ponyc/releases.atom'),
    ]:
        status, dest, _ = request(home + source)
        assert status == (307 if source == '/reference/' else 301), (source, status)
        if source == '/reference/':
            dest, _ = follow(home + source)
        assert dest == urljoin(home, expected), (source, dest)
    assert request(home + '/discover/what-is-pony/')[0] == 307
    for source, target in [('/capabilities/object-capabilities.html', '/object-capabilities/'),
                           ('/capabilities/aliasing.html', '/reference-capabilities/aliasing/')]:
        dest, _ = follow(f'http://127.0.0.1:{base + 1}' + source)
        assert dest == home + '/learn/tutorial' + target, dest
    code, _, body = request(home + '/missing-article/')
    assert code == 404 and b'href="/site-map/"' in body
    print('Checked alias precedence, status codes and missing pages')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('root', type=Path)
    parser.add_argument('legacy', type=Path)
    parser.add_argument('--audit', type=Path)
    parser.add_argument('--port', type=int, default=4330)
    args = parser.parse_args()
    check_aliases(args.port)
    if args.audit:
        check_captures(args.root, args.port, args.audit, args.legacy)
    listings = check_pages(args.port, args.legacy)
    check_browser(args.port, listings, args.legacy)
