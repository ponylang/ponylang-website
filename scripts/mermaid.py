import hashlib
import io
import tarfile
from pathlib import Path
from urllib.request import urlopen


URL = 'https://registry.npmjs.org/mermaid/-/mermaid-13.0.0.tgz'
SHA256 = 'b53f1c4cf2da9c6c17fc1f09c47e5468a53df95b946bf971de53fcd675e0400f'


def install_mermaid():
    with urlopen(URL, timeout=60) as response:
        data = response.read()
    if hashlib.sha256(data).hexdigest() != SHA256:
        raise ValueError('Mermaid archive checksum mismatch')
    with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as archive:
        for name in ('dist/mermaid.min.js', 'LICENSE'):
            target = Path('public/mermaid', name)
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(archive.extractfile('package/' + name).read())


if __name__ == '__main__':
    install_mermaid()
