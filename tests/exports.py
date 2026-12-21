import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

sys.path.insert(0, str(Path('scripts').resolve()))
from build import post_dates
from content import article, markdown_links, prepare, renderer
from feeds import write_feeds
from links import redirects, resolve


def check_inputs(output):
    with patch('build.subprocess.check_output', return_value='true\n'):
        try:
            post_dates()
        except SystemExit as error:
            assert 'full history' in str(error)
        else:
            raise AssertionError('accepted incomplete Git history')
    draft = output / 'draft.md'
    draft.write_text('---\ndraft: true\n---\n# Unfinished')
    with patch.dict('content.SITES', Docs=(output, 'https://www.ponylang.io/', '')):
        assert article(draft, 'Docs', renderer('Docs')) is None
    with patch.dict(redirects, {'/old': '/new', '/new': '/old'}):
        try:
            resolve('/old', 'https://www.ponylang.io/', {})
        except ValueError as error:
            assert 'cycle' in str(error)
        else:
            raise AssertionError('redirect loop was accepted')


def check_markdown():
    syntax = '[Help](getting-help.md)'
    samples = f'`{syntax}`\n\n```text\n{syntax}\n```\n'
    result = markdown_links(syntax + '\n\n' + samples, '/learn/', {'getting-help.md': '/learn/getting-help/'})
    assert result == '[Help](https://www.ponylang.io/learn/getting-help.md)\n\n' + samples


def check_source_links():
    source = 'docs/learn/reference-capabilities.md'
    chapter = 'tutorial/docs/reference-capabilities/reference-capabilities.md'
    route = '/learn/tutorial/reference-capabilities/reference-capabilities/'
    raw = ('[Reference](../../' + chapter + ')\n\n'
           '[Query](../../' + chapter + '?next=/)\n\n')
    page = dict(source=source, route='/learn/reference-capabilities/',
                kind='Docs', raw=raw, base='https://www.ponylang.io/learn/reference-capabilities.md',
                title='Reference capabilities', html=renderer('Docs').convert(raw))
    prepare(page, {}, {chapter: route})
    assert f'<a href="{route}">Reference</a>' in page['body']
    assert f'<a href="{route}?next=/">Query</a>' in page['body']
    assert f'[Reference](https://www.ponylang.io{route[:-1]}.md)' in page['raw']
    assert f'[Query](https://www.ponylang.io{route}?next=/)' in page['raw']

    cases = {
        'https://tutorial.ponylang.io/expressions/object-literals.html?h=lambda#lambdas':
            '/learn/tutorial/expressions/object-literals/?h=lambda#lambdas',
        'https://patterns.ponylang.io/code-sharing/notifier.html?h=noti':
            '/use/patterns/code-sharing/notifier/?h=noti',
        'https://tutorial.ponylang.io/assets/logo.png?version=1#logo':
            '/learn/tutorial/assets/logo.png?version=1#logo',
        'https://patterns.ponylang.io/assets/logo.png?version=2#logo':
            '/use/patterns/assets/logo.png?version=2#logo',
    }
    for url, target in cases.items():
        assert resolve(url, 'https://www.ponylang.io/', {}) == target, url


def check_feeds(output):
    posts = [dict(source=f'docs/blog/posts/{day}.md', route=f'/blog/2026/01/post-{day}/',
                  published=f'2026-01-{day:02}T23:50:00-05:00', title=f'Post {day}',
                  raw='[Help](/learn/getting-help/)\n\n<!-- more -->\n\nRest of post',
                  base='https://www.ponylang.io/blog/posts/test.md',
                  categories=['News'], authors=['Author'])
             for day in range(11, 32)]
    chapter = 'tutorial/docs/expressions/object-literals.md'
    route = '/learn/tutorial/expressions/object-literals/'
    posts[-1]['raw'] = f'[Lambdas](../../../{chapter}?h=lambda#lambdas)\n\n<!-- more -->\nRest of post'
    write_feeds(output, posts, {p['source']: 1700000000 for p in posts[:-1]}, {}, {chapter: route})
    created = json.loads((output / 'feed_json_created.json').read_text())['items']
    updated = json.loads((output / 'feed_json_updated.json').read_text())['items']
    assert [p['title'] for p in created] == [p['title'] for p in posts[:0:-1]]
    assert [p['title'] for p in updated] == ['Post 31'] + [p['title'] for p in posts[:19]]
    assert created[0]['id'] == 'https://www.ponylang.io/blog/2026/01/post-31/'
    assert created[0]['date_modified'] == '2026-02-01T04:50:00+00:00'
    assert created[0]['content_html'] == f'<p><a href="https://www.ponylang.io{route}?h=lambda#lambdas">Lambdas</a></p>'
    assert created[1]['content_html'] == '<p><a href="https://www.ponylang.io/learn/getting-help/">Help</a></p>'


if __name__ == '__main__':
    with TemporaryDirectory() as directory:
        check_inputs(Path(directory))
        check_feeds(Path(directory))
        check_markdown()
        check_source_links()
    print('Checked draft, history, feed cutoff, date boundary, cycle, cross-tree links, queries and code examples')
