#!/bin/sh
# Installs the published songbook on this computer with deploy/install.sh. Only for the throwaway computers of CI.
set -eu
[ "${GITHUB_ACTIONS:-}" = true ] || { echo 'This changes the system, so it only runs in CI.'; exit 1; }

port=8098
parent=$(mktemp -d)
folder="$parent/new/songbook & more"
python3 -m http.server "$port" --bind 127.0.0.1 --directory deploy > /dev/null 2>&1 &
web_server=$!
trap 'kill "$web_server"' EXIT
url="http://127.0.0.1:$port/install.sh"
curl --silent --fail --retry 20 --retry-connrefused --retry-delay 1 --output /dev/null "$url"

fail() {
  echo "FAILED: $1"
  sudo journalctl --unit liederfunke-update --no-pager --lines 30
  exit 1
}
songs() { curl --silent --fail http://127.0.0.1:"$1"/songs.json | grep -o '"id":"[^"]*"' || true; }

export LIEDERFUNKE_SOURCE="http://127.0.0.1:$port"
timer_is_active() { systemctl is-active --quiet liederfunke-update.timer; }
# Runs the command in a folder, as someone at a terminal who types the given lines.
install_at_terminal() {
  (cd "$1" && printf '%s\n' "$2" | script --quiet --return --command "$3 '$url' | sudo --preserve-env=LIEDERFUNKE_SOURCE sh" /dev/null)
}

install_at_terminal "$parent" 'new/songbook & more
' 'curl -fsSL'
cp songs/stille-nacht.abc "$folder/songs"
[ "$(songs 7464)" = '"id":"stille-nacht"' ] || fail 'the songs of the folder are not offered'
[ "$(stat --format %U "$parent/new" "$folder" "$folder/songs" "$folder/.env" | sort -u)" = "$(id -un)" ] || fail 'new folders belong to someone else'
if timer_is_active; then fail 'automatic updates are on without an answer'; fi
echo 'ok: installed in a new folder, automatic updates are off by default'

(cd "$folder" && curl -fsSL "$url" | sudo --preserve-env=LIEDERFUNKE_SOURCE sh)
if timer_is_active; then fail 'automatic updates are on without a question'; fi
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

sudo sed -i 's/^LIEDERFUNKE_VERSION=.*/LIEDERFUNKE_VERSION=0.0.0-missing/' "$folder/.env"
if sudo systemctl start liederfunke-update.service; then fail 'an update to a missing version succeeds'; fi
systemctl is-failed --quiet liederfunke-update.service || fail 'the failed update is not visible'
[ "$(songs 8097)" = '"id":"stille-nacht"' ] || fail 'the server does not survive a failed update'
echo 'ok: failed update is visible, and the songbook still runs'
