import gzip
import json
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import format_datetime
from html import escape
from urllib.parse import urljoin

import markdown
from bs4 import BeautifulSoup
from links import resolve


ORIGIN = 'https://www.ponylang.io'
ATOM = 'http://www.w3.org/2005/Atom'
DC = 'http://purl.org/dc/elements/1.1/'
ET.register_namespace('atom', ATOM)
ET.register_namespace('dc', DC)


def entry(post, dates, routes, source_routes):
    url = ORIGIN + post['route']
    published = datetime.fromisoformat(post['published'])
    timestamp = dates.get(post['source'], published.timestamp())
    updated = datetime.fromtimestamp(timestamp, timezone.utc)
    if post.get('description'):
        text = escape(post['description'], quote=False)
    else:
        lead, marker, _ = post['raw'].partition('<!-- more -->')
        if not marker:
            raise ValueError(f"Missing post excerpt in {post['source']}")
        text = markdown.markdown(lead, output_format='html5')
        fragment = BeautifulSoup(text, 'html.parser')
        for tag in fragment.select('[href], [src]'):
            key = 'href' if tag.has_attr('href') else 'src'
            target = urljoin(url, resolve(tag[key], post['base'], routes,
                                          source=post['source'], source_routes=source_routes))
            if target != tag[key]:
                tag[key] = target
                text = str(fragment)
    return dict(id=url, url=url, title=post['title'], content_html=text,
                date_published=published.isoformat(), date_modified=updated.isoformat(),
                authors=[dict(name=a) for a in post['authors']], tags=post['categories'])


def write_feeds(output, posts, dates, routes, source_routes):
    items = [entry(p, dates, routes, source_routes) for p in posts]
    built = format_datetime(datetime.now(timezone.utc))
    for variant, key in [('created', 'date_published'), ('updated', 'date_modified')]:
        def when(item):
            return datetime.fromisoformat(item[key])

        latest = sorted(items, key=when, reverse=True)[:20]
        rss = f'feed_rss_{variant}.xml'
        name = f'feed_json_{variant}.json'
        feed = dict(version='https://jsonfeed.org/version/1.1', title='Pony',
                    home_page_url=ORIGIN + '/', feed_url=ORIGIN + '/' + name,
                    authors=[], language='en', items=latest)
        (output / name).write_text(json.dumps(feed, ensure_ascii=False) + '\n')
        root = ET.Element('rss', version='2.0')
        channel = ET.SubElement(root, 'channel')
        ET.SubElement(channel, 'title').text = 'Pony'
        ET.SubElement(channel, 'link').text = ORIGIN + '/'
        ET.SubElement(channel, 'description').text = 'Pony blog'
        ET.SubElement(channel, 'language').text = 'en'
        ET.SubElement(channel, 'ttl').text = '1440'
        ET.SubElement(channel, 'pubDate').text = built
        ET.SubElement(channel, 'lastBuildDate').text = built
        ET.SubElement(channel, f'{{{ATOM}}}link', href=ORIGIN + '/' + rss, rel='self',
                      type='application/rss+xml')
        for item in latest:
            node = ET.SubElement(channel, 'item')
            ET.SubElement(node, 'title').text = item['title']
            ET.SubElement(node, 'link').text = item['url']
            ET.SubElement(node, 'guid', isPermaLink='true').text = item['id']
            ET.SubElement(node, 'pubDate').text = format_datetime(when(item))
            ET.SubElement(node, 'description').text = item['content_html'].replace('\n', ' ')
            ET.SubElement(node, 'source', url=ORIGIN + '/' + rss).text = 'Pony'
            for author in item['authors']:
                ET.SubElement(node, f'{{{DC}}}creator').text = author['name']
            for category in item['tags']:
                ET.SubElement(node, 'category').text = category
        ET.ElementTree(root).write(output / rss, encoding='utf-8', xml_declaration=True)


def write_sitemap(output, routes):
    root = ET.Element('urlset', xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for route in sorted(routes):
        ET.SubElement(ET.SubElement(root, 'url'), 'loc').text = ORIGIN + route
    data = ET.tostring(root, encoding='utf-8', xml_declaration=True)
    (output / 'sitemap.xml').write_bytes(data)
    (output / 'sitemap.xml.gz').write_bytes(gzip.compress(data, mtime=0))
