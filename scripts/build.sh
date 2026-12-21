#!/bin/sh
set -eu

if [ "$#" -ne 1 ] || [ -z "$1" ]; then
  echo 'Usage: sh scripts/build.sh OUTPUT_DIRECTORY | --preview' >&2
  exit 1
fi

if [ "$1" != --preview ]; then
  mkdir -p -- "$1"
  entries=$(ls -Aq -- "$1")
  if [ -n "$entries" ]; then
    echo 'Use an empty directory to avoid stale output files.' >&2
    exit 1
  fi
fi

tmp=$(mktemp -d)
image=
cleanup() {
  rm -f "$tmp/posts.log"
  rmdir "$tmp"
  if [ -n "$image" ]; then docker image rm "$image"; fi
}
trap cleanup EXIT
sh scripts/post-history.sh > "$tmp/posts.log"
if [ "$1" = --preview ]; then
  tag="ponylang-website-preview:${tmp##*/}"
  docker build --progress=plain --build-context "history=$tmp" \
    --target build --load --tag "$tag" .
  image=$tag
  docker run --init --rm -p 127.0.0.1:4321:4321 "$image" \
    node scripts/preview.js dist --docker
else
  docker build --progress=plain --build-context "history=$tmp" \
    --output "type=local,dest=$1" .
fi
