import re
import sys
from pathlib import Path
from textwrap import dedent
from urllib.parse import unquote, urlsplit

import markdown
import yaml
from bs4 import BeautifulSoup


def check_samples(root):
    count = 0
    for source in Path('tutorial/docs').rglob('*.md'):
        path = source.relative_to('tutorial/docs').with_suffix('')
        if path.name == 'index':
            path = path.parent if path.parent != Path('.') else Path('introduction')
        destination = root / 'learn/tutorial' / path
        markdown = destination.with_suffix('.md').read_text()
        assert '--8<--' not in markdown, source
        article = BeautifulSoup((destination / 'index.html').read_text(), 'html.parser')
        code = '\n'.join(block.text for block in article.select('.prose pre'))
        block = False
        for line in source.read_text().splitlines():
            if line == '--8<--':
                block = not block
                continue
            if not line or not (block or line.startswith('--8<-- ')):
                continue
            spec = line.removeprefix('--8<-- ').strip('"')
            name, *bounds = spec.split(':')
            lines = Path('tutorial/code-samples', name).read_text().splitlines()
            start, end = (bounds + ['', ''])[:2]
            first, last = int(start or 1), int(end or len(lines))
            assert 1 <= first <= last <= len(lines), (source, spec)
            selected = '\n'.join(lines[first - 1:last])
            sample = (dedent(selected) if bounds else selected).strip()
            _, in_markdown, markdown = markdown.partition(sample)
            _, in_code, code = code.partition(sample)
            assert in_markdown and in_code, (source, spec)
            count += 1
        assert not block, source
    print('Checked', count, 'tutorial sample inclusions')


def check_examples(root):
    count = 0
    for source in Path('src/properties').glob('*.html'):
        page = root / 'discover/what-makes-pony-different' / source.stem
        blocks = BeautifulSoup(source.read_text(), 'html.parser').select('.propSource code')
        expected = ['\n'.join(line.text for line in block.select('span')) for block in blocks]
        assert expected and all('\n' in code for code in expected), source
        for target in (page / 'index.html', page.with_suffix('.md')):
            html = BeautifulSoup(target.read_text(), 'html.parser')
            assert [block.text for block in html.select('.propSource code')] == expected, target
        count += len(expected)
    print('Checked', count, 'Discover examples in HTML and Markdown')


def check_markup(root):
    def page(path):
        return BeautifulSoup((root / path / 'index.html').read_text(), 'html.parser')

    post = page('blog/2025/08/last-week-in-pony---august-17-2025')
    photo = post.select_one('img[alt="Red onstage"]')
    assert photo['src'] == '/assets/red-carolina-codes-august-2025.png'
    note = page('learn/reference-capabilities').select_one('.prose blockquote')
    assert note.select_one('a')['href'] == '/learn/getting-help/'
    warning = page('use/compiler/custom-ponyc-builds').select_one('.prose blockquote')
    assert 'Not available on OpenBSD' in warning.text
    details = page('use/cross-compilation/riscv64-linux').select_one('.prose details')
    assert details.summary.text == 'GCC version' and details.code.text == 'gcc-10'
    print('Checked Markdown image, note, warning and collapsible details')


def check_posts(root):
    archive = BeautifulSoup((root / 'blog/archive/index.html').read_text(), 'html.parser')
    actual = [(row.time['datetime'], row.a['href']) for row in archive.select('#archive li')]
    expected = []
    for source in Path('docs/blog/posts').glob('*.md'):
        header = yaml.safe_load(source.read_text().split('---\n', 2)[1])
        if header.get('draft'):
            continue
        date = header['date']
        route = f"/blog/{date:%Y/%m}/{header['slug']}/"
        assert (root / route[1:] / 'index.html').exists(), route
        expected.append((date.strftime('%Y-%m-%d'), route))
    assert sorted(actual) == sorted(expected)
    assert actual == sorted(actual, key=lambda pair: pair[0], reverse=True)
    print('Checked', len(expected), 'published post dates and URLs')


def check_markdown_links(root, name, text):
    html = markdown.markdown(text, extensions=['tables', 'fenced_code'])
    document = BeautifulSoup(html, 'html.parser')
    for link in document.select('a[href], img[src]'):
        url = urlsplit(link.get('href', link.get('src')))
        assert url.scheme and url.hostname not in {
            'tutorial.ponylang.io', 'patterns.ponylang.io', 'ponylang.io'
        }, (name, url)
        if url.hostname != 'www.ponylang.io':
            continue
        target = root / unquote(url.path).lstrip('/')
        if target.is_dir():
            target /= 'index.html'
        assert target.is_file(), (name, url)
        if url.fragment:
            assert f'id="{unquote(url.fragment)}"' in target.read_text(), (name, url)


def check_markdown(root):
    paths = {page.parent.relative_to(root).with_suffix('.md')
             for section in ['discover', 'learn', 'use', 'faq']
             for page in (root / section).rglob('index.html')}
    index = (root / 'llms.txt').read_text()
    entries = re.findall(r'\]\(https://www\.ponylang\.io/(.+?\.md)\)', index)
    assert paths == set(map(Path, entries)) and len(paths) == len(entries)
    full = (root / 'llms-full.txt').read_text()
    assert '--8<--' not in full
    parts = []
    for name in entries:
        text = (root / name).read_text().removesuffix('\n')
        assert text.strip(), name
        check_markdown_links(root, name, text)
        parts.append(text)
    assert full == '\n\n'.join(parts) + '\n'
    check_markdown_links(root, 'llms-full.txt', full)
    print('Checked', len(entries), 'Markdown downloads and both llms files')


if __name__ == '__main__':
    root = Path(sys.argv[1])
    check_posts(root)
    check_examples(root)
    check_markup(root)
    check_markdown(root)
    check_samples(root)
