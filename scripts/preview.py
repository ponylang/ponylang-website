import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import parse_qsl, urlencode, urlsplit


MAIN = 'www.ponylang.io'
HOSTS = (MAIN, 'tutorial.ponylang.io', 'patterns.ponylang.io')


class Redirects:
    def __init__(self, root):
        self.paths = {}
        self.prefixes = []
        for line in (root / '_redirects').read_text().splitlines():
            source, target, status = line.split()
            url = urlsplit(source)
            host = url.hostname or MAIN
            code = int(status.rstrip('!'))
            if url.path.endswith('*'):
                self.prefixes.append((host, url.path[:-1], target, code))
            else:
                self.paths[host, url.path.rstrip('/')] = target, code

    def match(self, host, path):
        exact = self.paths.get((host, path.rstrip('/')))
        if exact:
            return exact
        for domain, prefix, target, status in self.prefixes:
            if host == domain and path.startswith(prefix):
                return target.replace(':splat', path[len(prefix):]), status


class Preview(SimpleHTTPRequestHandler):
    def send_head(self):
        url = urlsplit(self.path)
        rule = self.server.redirects.match(self.server.domain, url.path)
        if rule:
            target, code = rule
            dest = urlsplit(target)
            if dest.hostname in HOSTS:
                number = self.server.main_port + HOSTS.index(dest.hostname)
                dest = dest._replace(scheme='http', netloc=f'127.0.0.1:{number}')
            if url.query:
                query = dict(parse_qsl(url.query, keep_blank_values=True))
                query.update(parse_qsl(dest.query, keep_blank_values=True))
                dest = dest._replace(query=urlencode(query))
            self.send_response(code)
            self.send_header('Location', dest.geturl())
            self.send_header('Content-Length', '0')
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            return None
        if self.server.domain != MAIN:
            self.send_error(404)
            return None
        return super().send_head()

    def send_error(self, code, message=None, explain=None):
        if code != 404:
            return super().send_error(code, message, explain)
        body = (Path(self.directory) / '404.html').read_bytes()
        self.send_response(404)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        if self.command != 'HEAD':
            self.wfile.write(body)


def serve(root, port, legacy):
    redirects = Redirects(root)
    handler = partial(Preview, directory=str(root))
    servers = []
    for offset, host in enumerate(HOSTS if legacy else HOSTS[:1]):
        server = ThreadingHTTPServer(('127.0.0.1', port + offset), handler)
        server.domain = host
        server.main_port = port
        server.redirects = redirects
        servers.append(server)
        print(f'{host} at http://127.0.0.1:{port + offset}/', flush=True)
    for server in servers[1:]:
        Thread(target=server.serve_forever, daemon=True).start()
    servers[0].serve_forever()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('root', type=Path)
    parser.add_argument('--port', type=int, default=4321)
    parser.add_argument('--legacy', action='store_true')
    args = parser.parse_args()
    serve(args.root, args.port, args.legacy)
