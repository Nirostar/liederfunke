#!/bin/sh
# Installs the songbook in the current folder, and with automatic updates if you want them.
# Run it again there to renew the files. Your settings in .env and your songs are kept.
# LIEDERFUNKE_AUTO_UPDATE=yes or =no answers the question about updates beforehand.
set -eu

source=${LIEDERFUNKE_SOURCE:-https://raw.githubusercontent.com/Nirostar/liederfunke/main/deploy}
folder=$(pwd)
service=/etc/systemd/system/liederfunke-update.service
timer=/etc/systemd/system/liederfunke-update.timer

fail() {
  echo "$1" >&2
  exit 1
}

download() {
  if command -v curl > /dev/null; then
    curl --fail --silent --show-error --location --output "$2/$1" "$source/$1"
  else
    wget --quiet --output-document "$2/$1" "$source/$1"
  fi || fail "$source/$1 could not be downloaded."
}

# The standard input can be this script itself, so the answer comes from the terminal.
wants_automatic_updates() {
  answer=${LIEDERFUNKE_AUTO_UPDATE:-}
  if [ -z "$answer" ] && (: < /dev/tty) 2> /dev/null; then
    printf 'Install new versions automatically? This checks every 5 minutes and restarts the app at once. [y/N] ' > /dev/tty
    read -r answer < /dev/tty || true
  fi
  case "$answer" in
    [Yy] | [Yy][Ee][Ss]) return 0 ;;
    *) return 1 ;;
  esac
}

install_songbook() {
  [ "$(id -u)" = 0 ] || fail 'Please run this as root, for example with sudo.'
  command -v systemctl > /dev/null || fail 'This needs a Linux with systemd.'
  docker compose version > /dev/null 2>&1 || fail 'This needs Docker with the compose plugin: https://docs.docker.com/engine/install/'

  if [ -f compose.yaml ] && ! grep -q '^name: liederfunke$' compose.yaml; then
    fail "$folder contains the compose.yaml of something else. Please use a folder of its own."
  fi
  installed=$(sed -n 's/^WorkingDirectory=//p' "$service" 2> /dev/null || true)
  if [ -n "$installed" ] && [ "$installed" != "$folder" ] && [ -f "$installed/compose.yaml" ]; then
    fail "The songbook is already installed in $installed. Run this there to renew it."
  fi

  if systemctl is-enabled --quiet liederfunke-update.timer 2> /dev/null; then
    automatic_updates='on, as before'
  elif wants_automatic_updates; then
    automatic_updates=on
  else
    automatic_updates='off. Turn them on with: sudo systemctl enable --now liederfunke-update.timer'
  fi

  downloads=$(mktemp -d)
  trap 'rm -r "$downloads"' EXIT
  for file in compose.yaml .env.example update.sh liederfunke-update.service liederfunke-update.timer; do
    download "$file" "$downloads"
  done

  install -m 644 "$downloads/compose.yaml" "$downloads/.env.example" "$downloads/update.sh" .
  if [ ! -d songs ]; then
    mkdir songs
    chown --reference=. songs
  fi
  if [ ! -f .env ]; then
    cp .env.example .env
    chown --reference=. .env
  fi
  escaped_folder=$(printf '%s' "$folder" | sed 's/[&|\\]/\\&/g')
  sed "s|^WorkingDirectory=.*|WorkingDirectory=$escaped_folder|" "$downloads/liederfunke-update.service" > "$service"
  install -m 644 "$downloads/liederfunke-update.timer" "$timer"

  docker compose up --detach --wait || fail "The songbook did not start. See: docker compose logs"
  systemctl daemon-reload
  case "$automatic_updates" in
    on*) systemctl enable --now liederfunke-update.timer ;;
  esac

  echo "The songbook runs at http://localhost:$(docker compose port liederfunke 8080 | head -n 1 | sed 's/.*://')"
  echo "Songs: $folder/songs, settings: $folder/.env"
  echo "Automatic updates: $automatic_updates"
}

# The call is the last line, so an interrupted download runs nothing.
install_songbook
