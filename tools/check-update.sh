#!/bin/sh
# Usage: sh tools/check-update.sh <image>
# Runs deploy/update.sh with a registry on this computer and versions that work, stop or never become healthy.
set -eu

port=8099
registry_port=5555
registry=liederfunke-check-registry
server=$(mktemp -d)
cleanup() {
  (cd "$server" && docker compose down --timeout 1) > /dev/null 2>&1 || true
  docker rm --force "$registry" > /dev/null 2>&1 || true
  rm -r "$server"
}
trap cleanup EXIT

cp deploy/compose.yaml deploy/update.sh "$server"
mkdir "$server/songs"
cp songs/stille-nacht.abc "$server/songs"
cat > "$server/.env" << END
COMPOSE_PROJECT_NAME=liederfunke-check
LIEDERFUNKE_IMAGE=localhost:$registry_port/liederfunke
LIEDERFUNKE_PORT=$port
END

# The other name of this computer keeps the image that the server knows as "latest" unchanged until it pulls.
publish() {
  published="127.0.0.1:$registry_port/liederfunke:latest"
  printf 'FROM %s\nLABEL check=%s\n%s\n' "$base" "$1" "$2" | docker build --quiet --tag "$published" - > /dev/null
  docker push --quiet "$published" > /dev/null
}

container() {
  (cd "$server" && docker compose ps --quiet)
}

fail() {
  echo "FAILED: $1"
  cat "$server/update.log"
  exit 1
}

update() {
  before=$(container)
  if sh "$server/update.sh" > "$server/update.log" 2>&1; then result=success; else result=error; fi
}

expect() {
  description=$1 expected_result=$2 expected_version=$3 expected_restart=$4
  [ "$result" = "$expected_result" ] || fail "$description: the update ended with $result"
  version=$(docker inspect --format '{{.Config.Labels.check}}' "$(container)")
  [ "$version" = "$expected_version" ] || fail "$description: the server runs version $version"
  if [ "$before" = "$(container)" ]; then restart=no; else restart=yes; fi
  [ "$restart" = "$expected_restart" ] || fail "$description: restarted: $restart"
  songs=$(curl --fail --silent --retry 5 --retry-all-errors "http://127.0.0.1:$port/songs.json" | grep -o '"id":"[^"]*"')
  [ "$songs" = '"id":"stille-nacht"' ] || fail "$description: the server offers $songs"
  echo "ok: $description"
}

base=$1
healthy='HEALTHCHECK --interval=1s CMD wget -q --spider http://127.0.0.1:8080/songs.json || exit 1'
docker run --detach --name "$registry" --publish "127.0.0.1:$registry_port:5000" registry:3 > /dev/null
curl --fail --silent --retry 20 --retry-all-errors --retry-delay 1 "http://127.0.0.1:$registry_port/v2/" > /dev/null

publish 1 "$healthy"
(cd "$server" && docker compose up --detach --wait --quiet-pull)

update
expect 'nothing new' success 1 no

publish 2 "$healthy"
update
expect 'new version' success 2 yes

publish 3 'CMD ["node", "-e", "process.exit(1)"]'
update
expect 'version that stops' error 2 yes
update
expect 'the run after it' error 2 no

publish 4 'HEALTHCHECK --interval=1s --retries=2 CMD false'
update
expect 'version that never becomes healthy' error 2 yes

docker stop --timeout 1 "$registry" > /dev/null
update
expect 'registry not reachable' error 2 no
docker start "$registry" > /dev/null
curl --fail --silent --retry 20 --retry-all-errors --retry-delay 1 "http://127.0.0.1:$registry_port/v2/" > /dev/null

publish 5 "$healthy"
update
expect 'repaired version' success 5 yes
update
expect 'nothing new after the repair' success 5 no
