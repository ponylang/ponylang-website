import json
import subprocess
import sys
from pathlib import Path


def post_dates():
    def git(*args):
        return subprocess.check_output(['git', *args], text=True)

    if git('rev-parse', '--is-shallow-repository').strip() != 'false':
        raise SystemExit('The updated feeds need full history. Run git fetch --unshallow.')
    log = git('log', '--no-renames', '--format=:%at', '--name-only', '--', 'docs/blog/posts/')
    dates = {}
    for line in log.splitlines():
        if line.startswith(':'):
            timestamp = int(line[1:])
        elif line.endswith('.md') and Path(line).is_file():
            dates.setdefault(line, timestamp)
    return dates


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Usage: python3 scripts/build.py OUTPUT_DIRECTORY')
    dest = Path(sys.argv[1])
    if dest.exists() and any(dest.iterdir()):
        raise SystemExit('Use an empty directory to avoid stale output files.')
    result = subprocess.run([
        'docker', 'build', '--progress=plain', '--build-arg',
        'POST_DATES=' + json.dumps(post_dates(), separators=(',', ':')),
        '--output', 'type=local,dest=' + str(dest), '.',
    ])
    sys.exit(result.returncode)
