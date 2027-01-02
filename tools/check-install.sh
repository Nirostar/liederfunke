#!/bin/sh
# Usage: sh tools/check-install.sh <image>
# Installs the image on this computer with deploy/install.sh. Only for the throwaway computers of CI.
set -eu
[ "${GITHUB_ACTIONS:-}" = true ] || { echo 'This changes the system, so it only runs in CI.'; exit 1; }

port=8098
registry_port=5556
parent=$(mktemp -d)
# The installation loads its image from a registry, so this one offers the image that was just built.
published="localhost:$registry_port/liederfunke"
docker run --detach --publish "127.0.0.1:$registry_port:5000" registry:3 > /dev/null
curl --fail --silent --retry 20 --retry-all-errors --retry-delay 1 "http://127.0.0.1:$registry_port/v2/" > /dev/null
docker tag "$1" "$published:latest"
docker push --quiet "$published:latest" > /dev/null
offered=$(mktemp -d)
cp -r deploy/. "$offered"
sed -i "s|^LIEDERFUNKE_IMAGE=.*|LIEDERFUNKE_IMAGE=$published|" "$offered/.env.example"

folder="$parent/new/songbook & more"
python3 -m http.server "$port" --bind 127.0.0.1 --directory "$offered" > /dev/null 2>&1 &
web_server=$!
trap 'kill "$web_server"' EXIT
url="http://127.0.0.1:$port/install.sh"
curl --silent --fail --retry 20 --retry-connrefused --retry-delay 1 --output /dev/null "$url"

fail() {
  echo "FAILED: $1"
  sudo journalctl --unit liederfunke-update --no-pager --lines 30
  exit 1
}
cookies=$(mktemp)
. tools/check-account.sh
songbook_logs() { (cd "$folder" && sudo docker compose logs); }
songs() { curl --silent --fail http://127.0.0.1:"$1"/songs.json | grep -o '"id":"[^"]*"' || true; }

export LIEDERFUNKE_SOURCE="http://127.0.0.1:$port"
timer_is_active() { systemctl is-active --quiet liederfunke-update.timer; }
# Runs the command in a folder, as someone at a terminal who types the given lines.
install_at_terminal() {
  (cd "$1" && printf '%s\n' "$2" | script --quiet --return --command "$3 '$url' | sudo --preserve-env=LIEDERFUNKE_SOURCE sh" /dev/null)
}

install_at_terminal "$parent" 'new/songbook & more
http://localhost:7464
' 'curl -fsSL'
cp songs/stille-nacht.abc "$folder/songs"
[ "$(songs 7464)" = '"id":"stille-nacht"' ] || fail 'the songs of the folder are not offered'
[ "$(stat --format %U "$parent/new" "$folder" "$folder/songs" "$folder/.env" | sort -u)" = "$(id -un)" ] || fail 'new folders belong to someone else'
if timer_is_active; then fail 'automatic updates are on without an answer'; fi
echo 'ok: installed in a new folder, automatic updates are off by default'

[ "$(stat --format '%u %a' "$folder/data")" = '1000 700' ] || fail 'the data folder is open to others'
if [ "$(id -u)" != 1000 ] && ls "$folder/data" > /dev/null 2>&1; then fail 'others can read the data folder'; fi
songbook=http://localhost:7464
songbook_logs | create_first_account "$songbook" "$cookies" || fail 'the first account cannot be created with the link from the log'
is_signed_in "$songbook" "$cookies" || fail 'the first account is not signed in'
echo 'ok: first account with the link from the log'

(cd "$folder" && curl -fsSL "$url" | sudo --preserve-env=LIEDERFUNKE_SOURCE sh)
if timer_is_active; then fail 'automatic updates are on without a question'; fi
grep -q '^PUBLIC_URL=http://localhost:7464$' "$folder/.env" || fail 'installing again changes the address'
is_signed_in "$songbook" "$cookies" || fail 'installing again loses the accounts'
echo 'ok: installed again without a terminal, automatic updates are off'

install_at_terminal "$folder" y 'curl -fsSL'
timer_is_active || fail 'automatic updates are off after the answer "y"'
echo 'ok: automatic updates are on after the answer "y"'

container=$(sudo docker ps --quiet --filter name=liederfunke)
sudo systemctl start liederfunke-update.service || fail 'the update without a new version fails'
[ "$container" = "$(sudo docker ps --quiet --filter name=liederfunke)" ] || fail 'the update without a new version restarts the server'
echo 'ok: nothing to update'

faster=/etc/systemd/system/liederfunke-update.timer.d
sudo mkdir "$faster"
printf '[Timer]\nOnCalendar=\nOnCalendar=*:*:0/2\nAccuracySec=1s\n' | sudo tee "$faster/check.conf" > /dev/null
started=$(date '+%Y-%m-%d %H:%M:%S')
sudo systemctl daemon-reload
sudo systemctl restart liederfunke-update.timer
sleep 10
sudo journalctl --unit liederfunke-update --since "$started" | grep -q 'is up to date' || fail 'the timer does not start the update'
sudo rm -r "$faster"
sudo systemctl daemon-reload
sudo systemctl restart liederfunke-update.timer
echo 'ok: the timer starts the update'

sudo sed -i 's/^LIEDERFUNKE_PORT=.*/LIEDERFUNKE_PORT=8097/' "$folder/.env"
sudo mv "$(command -v curl)" /tmp/curl-away
install_at_terminal "$folder" '' 'wget -qO-'
sudo mv /tmp/curl-away /usr/bin/curl
[ "$(songs 8097)" = '"id":"stille-nacht"' ] || fail 'installing again loses the settings or the songs'
timer_is_active || fail 'installing again turns automatic updates off'
echo 'ok: installed again with wget, updates, settings and songs kept'

expect_refusal() {
  if (cd "$1" && sudo --preserve-env=LIEDERFUNKE_SOURCE sh "$OLDPWD/deploy/install.sh"); then fail "installs $2"; fi
}
other=$(mktemp -d)
expect_refusal "$other" 'a second time in another folder'
[ -z "$(ls -A "$other")" ] || fail 'a refused installation leaves files'
echo 'services: {}' > "$other/compose.yaml"
expect_refusal "$other" 'over the compose.yaml of something else'
[ "$(cat "$other/compose.yaml")" = 'services: {}' ] || fail 'the compose.yaml of something else is changed'
echo 'ok: refuses wrong folders'

# An update by the timer would replace the containers that the following checks wait for.
sudo systemctl disable --now liederfunke-update.timer
sudo systemctl stop liederfunke-update.service

sudo sed -i 's/^LIEDERFUNKE_VERSION=.*/LIEDERFUNKE_VERSION=0.0.0-missing/' "$folder/.env"
if sudo systemctl start liederfunke-update.service; then fail 'an update to a missing version succeeds'; fi
systemctl is-failed --quiet liederfunke-update.service || fail 'the failed update is not visible'
[ "$(songs 8097)" = '"id":"stille-nacht"' ] || fail 'the server does not survive a failed update'
echo 'ok: failed update is visible, and the songbook still runs'

# A server from before there were accounts: no data folder, no address, and the previous compose.yaml.
(cd "$folder" && sudo docker compose down)
sudo sed -i "s|^LIEDERFUNKE_VERSION=.*|LIEDERFUNKE_VERSION=0.4.0|; s|^LIEDERFUNKE_IMAGE=.*|LIEDERFUNKE_IMAGE=ghcr.io/nirostar/liederfunke|; /^PUBLIC_URL=/d; /^TRUSTED_PROXIES=/d" "$folder/.env"
sudo sed -i '/DATA_DIR/d; /TRUSTED_PROXIES/d; /:\/data$/d' "$folder/compose.yaml"
sudo rm -r "$folder/data"
sudo docker pull --quiet ghcr.io/nirostar/liederfunke:0.4.0
sudo docker tag ghcr.io/nirostar/liederfunke:0.4.0 "$published:latest"
sudo sed -i "s|^LIEDERFUNKE_VERSION=.*|LIEDERFUNKE_VERSION=latest|; s|^LIEDERFUNKE_IMAGE=.*|LIEDERFUNKE_IMAGE=$published|" "$folder/.env"
(cd "$folder" && sudo docker compose up --detach --wait --pull never)
for attempt in first second; do
  if sudo systemctl start liederfunke-update.service; then fail "the $attempt update without a data folder succeeds"; fi
  [ "$(songs 8097)" = '"id":"stille-nacht"' ] || fail "the older server does not survive the $attempt update"
done
[ -f "$folder/failed-image" ] || fail 'the update does not remember the version that did not start'
(cd "$folder" && curl -fsSL "$url" | sudo --preserve-env=LIEDERFUNKE_SOURCE sh)
[ ! -f "$folder/failed-image" ] || fail 'install.sh does not forget the failed update'
grep -q "^PUBLIC_URL=http://$(uname -n):8097\$" "$folder/.env" || fail 'the address of the computer is not the default'
sudo sed -i 's|^PUBLIC_URL=.*|PUBLIC_URL=http://localhost:8097|' "$folder/.env"
(cd "$folder" && sudo docker compose up --detach --wait)
songbook=http://localhost:8097
songbook_logs | create_first_account "$songbook" "$cookies" || fail 'install.sh does not prepare an older server for accounts'
is_signed_in "$songbook" "$cookies" || fail 'the first account of an older server is not signed in'
echo 'ok: an older server gets its data folder and address after a failed update'
