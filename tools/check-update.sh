#!/bin/sh
# Usage: sh tools/check-update.sh <image>
# Runs deploy/update.sh with a registry on this computer and versions that work, stop or never become healthy.
# Checks also that accounts survive all of this, and that a server from before there were accounts keeps running.
set -eu

base=$1
port=8099
registry_port=5555
registry=liederfunke-check-registry
server=$(mktemp -d)
version_without_accounts=ghcr.io/nirostar/liederfunke:0.4.0
songbook="http://localhost:$port"
cookies="$server/cookies"
. tools/check-account.sh
cleanup() {
  (cd "$server" && docker compose down --timeout 1) > /dev/null 2>&1 || true
  docker rm --force "$registry" > /dev/null 2>&1 || true
  as_root rm -rf /server/data
  rm -r "$server"
}
# The data folder belongs to the user of the container, not to the one who runs this check.
as_root() {
  docker run --rm --user root --volume "$server:/server" "$base" "$@"
}
trap cleanup EXIT

cp deploy/compose.yaml deploy/update.sh "$server"
mkdir "$server/songs"
cp songs/stille-nacht.abc "$server/songs"
cat > "$server/.env" << END
COMPOSE_PROJECT_NAME=liederfunke-check
LIEDERFUNKE_IMAGE=localhost:$registry_port/liederfunke
LIEDERFUNKE_PORT=$port
PUBLIC_URL=$songbook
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

songbook_logs() {
  (cd "$server" && docker compose logs)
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
  [ "${5:-}" = 'without accounts' ] || is_signed_in "$songbook" "$cookies" || fail "$description: the account is lost"
  echo "ok: $description"
}

healthy='HEALTHCHECK --interval=1s CMD wget -q --spider http://127.0.0.1:8080/songs.json || exit 1'
docker run --detach --name "$registry" --publish "127.0.0.1:$registry_port:5000" registry:3 > /dev/null
curl --fail --silent --retry 20 --retry-all-errors --retry-delay 1 "http://127.0.0.1:$registry_port/v2/" > /dev/null

base=$version_without_accounts
publish 0.4.0 "$healthy"
sed -i '/DATA_DIR/d; /:\/data$/d' "$server/compose.yaml"
(cd "$server" && docker compose up --detach --wait --quiet-pull)
base=$1
publish 1 "$healthy"
update
expect 'server without a data folder' error 0.4.0 yes 'without accounts'
grep -q 'install.sh' "$server/update.log" || fail 'the log does not say that install.sh has to be run again'

cp deploy/compose.yaml "$server"
mkdir "$server/data"
as_root chown root:root /server/data
if (cd "$server" && docker compose pull --quiet && docker compose up --detach --wait --wait-timeout 20) > "$server/update.log" 2>&1; then
  fail 'the server starts with a data folder that belongs to root'
fi
songbook_logs | grep -q 'sudo chown 1000:1000 data' || fail 'the log does not name the command for the wrong owner'
echo 'ok: data folder with the wrong owner'

as_root sh -c 'chown 1000:1000 /server/data && chmod 700 /server/data'
(cd "$server" && docker compose down && docker compose up --detach --wait)
songbook_logs | create_first_account "$songbook" "$cookies"
is_signed_in "$songbook" "$cookies" || fail 'the first account cannot be created'
readable=$(as_root find /server/data -type f -perm /077)
[ -z "$readable" ] || fail "others can read $readable"
echo 'ok: first account'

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

(cd "$server" && docker compose down --volumes && docker compose up --detach --wait)
is_signed_in "$songbook" "$cookies" || fail 'the account is lost after "docker compose down"'
echo 'ok: the account survives "docker compose down --volumes"'
