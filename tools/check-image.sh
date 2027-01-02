#!/bin/sh
# Usage: sh tools/check-image.sh <image>
# Starts the image, waits until it is healthy and checks that it offers exactly the example songs.
# Checks also that it does not start without a data folder.
set -eu

if refusal=$(docker run --rm "$1" 2>&1); then
  echo "$1 starts without a data folder"
  exit 1
fi
case "$refusal" in
  *install.sh*) echo "$1 refuses to start without a data folder" ;;
  *) echo "$1 does not say what to do without a data folder: $refusal"; exit 1 ;;
esac

unused=$(docker run --rm "$1" sh -c '
  cd node_modules
  ls -d vite vitest esbuild sass jsdom 2> /dev/null
  find . -name "*.node"
  true
')
[ -z "$unused" ] || { echo "$1 contains libraries that the server does not use: $unused"; exit 1; }

container=$(docker run --detach --health-interval 2s --env DATA_DIR=/data "$1")
trap 'docker rm --force "$container" > /dev/null' EXIT

fail() {
  echo "$1"
  docker logs "$container"
  exit 1
}

seconds=0
until [ "$(docker inspect --format '{{.State.Health.Status}}' "$container")" = healthy ]; do
  [ "$(docker inspect --format '{{.State.Running}}' "$container")" = true ] || fail "$1 stopped"
  [ "$seconds" -lt 60 ] || fail "$1 is not healthy after a minute"
  seconds=$((seconds + 2))
  sleep 2
done

expected=$(ls songs/*.abc | sed 's|.*/||; s|\.abc$||' | sort)
offered=$(docker exec "$container" node -e '
  fetch("http://127.0.0.1:8080/songs.json")
    .then((response) => response.json())
    .then((songs) => console.log(songs.map(({ id }) => id).join("\n")))
' | sort)
[ "$offered" = "$expected" ] || fail "$1 offers other songs than the repository: $offered"
echo "$1 is healthy and offers the example songs"
