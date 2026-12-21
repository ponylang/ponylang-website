import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit('Usage: python3 scripts/build.py OUTPUT_DIRECTORY')
    dest = Path(sys.argv[1])
    if dest.exists() and any(dest.iterdir()):
        raise SystemExit('Use an empty directory to avoid stale output files.')
    with TemporaryDirectory() as directory:
        with Path(directory, 'posts.log').open('wb') as log:
            subprocess.run(['sh', 'scripts/post-history.sh'], stdout=log, check=True)
        result = subprocess.run([
            'docker', 'build', '--progress=plain', '--build-context', 'history=' + directory,
            '--output', 'type=local,dest=' + str(dest), '.',
        ])
        sys.exit(result.returncode)
