#!/bin/sh
# Installs the songbook in a folder of your choice, and with automatic updates if you want them.
# Run it again there to renew the files. Your settings in .env and your songs are kept.
# LIEDERFUNKE_FOLDER=<folder> and LIEDERFUNKE_AUTO_UPDATE=yes or =no answer the questions beforehand.
set -eu

source=${LIEDERFUNKE_SOURCE:-https://raw.githubusercontent.com/Nirostar/liederfunke/main/deploy}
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

# Sets "answer". The standard input can be this script itself, so the answer comes from the terminal.
# Never call this in $(...) or (...): sudo-rs, the sudo of newer Ubuntu versions, then waits forever.
ask() {
  answer=''
  if (: < /dev/tty) 2> /dev/null; then
    printf '%s ' "$1" > /dev/tty
    read -r answer < /dev/tty || true
  fi
}

is_songbook() {
  grep -q '^name: liederfunke$' "$1/compose.yaml" 2> /dev/null
}

choose_folder() {
  chosen=${LIEDERFUNKE_FOLDER:-}
  if [ -z "$chosen" ] && ! is_songbook .; then
    ask 'Folder for the songbook [./]'
    chosen=$answer
  fi
  case "$chosen" in
    \~ | \~/*) chosen="$(getent passwd "${SUDO_USER:-root}" | cut -d : -f 6)${chosen#?}" ;;
  esac
  folder=$(realpath -m -- "${chosen:-.}")
}

make_folder() {
  [ -d "$1" ] || {
    make_folder "$(dirname "$1")"
    mkdir "$1"
    chown --reference="$(dirname "$1")" "$1"
  }
}

wants_automatic_updates() {
  answer=${LIEDERFUNKE_AUTO_UPDATE:-}
  [ -n "$answer" ] || ask 'Install new versions automatically? This checks every 5 minutes and restarts the app at once. [y/N]'
  case "$answer" in
    [Yy] | [Yy][Ee][Ss]) return 0 ;;
    *) return 1 ;;
  esac
}

install_songbook() {
  [ "$(id -u)" = 0 ] || fail 'Please run this as root, for example with sudo.'
  command -v systemctl > /dev/null || fail 'This needs a Linux with systemd.'
  docker compose version > /dev/null 2>&1 || fail 'This needs Docker with the compose plugin: https://docs.docker.com/engine/install/'

  choose_folder
  if [ -e "$folder/compose.yaml" ] && ! is_songbook "$folder"; then
    fail "$folder contains the compose.yaml of something else. Please use a folder of its own."
  fi
  installed=$(sed -n 's/^WorkingDirectory=//p' "$service" 2> /dev/null || true)
  if [ -n "$installed" ] && [ "$(realpath -m -- "$installed")" != "$folder" ] && [ -f "$installed/compose.yaml" ]; then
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

  make_folder "$folder"
  cd "$folder"
  install -m 644 "$downloads/compose.yaml" "$downloads/.env.example" "$downloads/update.sh" .
  make_folder "$folder/songs"
  if [ ! -f .env ]; then
    cp .env.example .env
    chown --reference=. .env
  fi
  escaped_folder=$(printf '%s' "$folder" | sed 's/[&|\\]/\\&/g')
  sed "s|^WorkingDirectory=.*|WorkingDirectory=$escaped_folder|" "$downloads/liederfunke-update.service" > "$service"
  install -m 644 "$downloads/liederfunke-update.timer" "$timer"

  docker compose up --detach --wait || fail "The songbook did not start. See: cd '$folder' && docker compose logs"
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
