#!/bin/sh
set -eu
if [ "$(git rev-parse --is-shallow-repository)" != false ]; then
  echo 'The updated feeds need full history. Run git fetch --unshallow.' >&2
  exit 1
fi
exec git log --no-renames --format=:%at --name-only -- docs/blog/posts/
