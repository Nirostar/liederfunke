#!/bin/sh
# Updates the songbook in this folder. Returns to the previous version if the new one does not become healthy.
set -eu
cd "$(dirname "$0")"

image=$(docker compose config --images)
previous_image="${image%:*}:previous"
failed_image_file=failed-image

image_id() {
  docker image inspect --format '{{.Id}}' "$1"
}

start() {
  docker compose up --detach --pull never --wait --wait-timeout 120
}

return_to_previous_image() {
  docker tag "$previous_image" "$image"
}

fail() {
  echo "$1" >&2
  exit 1
}

container=$(docker compose ps --quiet)
[ -n "$container" ] || fail 'The songbook is not running. Start it with: docker compose up --detach'

outdated_id=$(image_id "$previous_image" 2> /dev/null || true)
docker tag "$(docker inspect --format '{{.Image}}' "$container")" "$previous_image"
running_id=$(image_id "$previous_image")
if [ -n "$outdated_id" ] && [ "$outdated_id" != "$running_id" ]; then
  docker image rm "$outdated_id" > /dev/null 2>&1 || true
fi

docker compose pull --quiet || fail "$image could not be loaded. The current version keeps running."
new_id=$(image_id "$image")

if [ "$new_id" = "$running_id" ]; then
  echo "$image is up to date."
  exit 0
fi

if [ -f "$failed_image_file" ] && [ "$new_id" = "$(cat "$failed_image_file")" ]; then
  return_to_previous_image
  fail "$image is still the version that did not start before. The previous version keeps running."
fi

if start; then
  rm -f "$failed_image_file"
  echo "$image was updated."
  exit 0
fi

docker compose logs --tail 50 || true
echo "$new_id" > "$failed_image_file"
return_to_previous_image
start || fail "$image did not start, and neither did the previous version."
fail "$image did not start. The previous version is running again."
