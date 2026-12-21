import json
import os
import subprocess

from build import post_dates
from content import build
from mermaid import install_mermaid


if __name__ == '__main__':
    if subprocess.check_output(['git', 'rev-parse', '--is-shallow-repository'], text=True).strip() == 'true':
        subprocess.run(['git', 'fetch', '--unshallow', 'origin'], check=True)
    os.environ['POST_DATES'] = json.dumps(post_dates())
    install_mermaid()
    build()
