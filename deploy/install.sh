#!/bin/sh
# Installs the songbook in a folder of your choice, and with automatic updates if you want them.
# Run it again there to renew the files and to install the newest version. Your settings in .env and your songs are kept.
# LIEDERFUNKE_FOLDER=<folder>, LIEDERFUNKE_PUBLIC_URL=<address> and LIEDERFUNKE_AUTO_UPDATE=yes or =no
# answer the questions beforehand.
set -eu

source=${LIEDERFUNKE_SOURCE:-https://raw.githubusercontent.com/Nirostar/liederfunke/main/deploy}
service=/etc/systemd/system/liederfunke-update.service
timer=/etc/systemd/system/liederfunke-update.timer
# The user "node" in the image.
container_user=1000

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

setting() {
  sed -n "s/^$1=//p" "$folder/.env" 2> /dev/null | tail -n 1
}

# Signing in only works at this address. An address that is already in .env stays.
choose_public_url() {
  public_url=$(setting PUBLIC_URL)
  [ -z "$public_url" ] || return 0
  port=$(setting LIEDERFUNKE_PORT)
  public_url=${LIEDERFUNKE_PUBLIC_URL:-}
  if [ -z "$public_url" ]; then
    default_url="http://$(uname -n):${port:-7464}"
    ask "Address that people open, with https:// if you have a reverse proxy [$default_url]"
    public_url=${answer:-$default_url}
  fi
  case "$public_url" in
    http://?* | https://?*) ;;
    *) fail "The address must begin with http:// or https://, but it is $public_url" ;;
  esac
}

save_public_url() {
  [ -z "$(setting PUBLIC_URL)" ] || return 0
  if grep -q '^PUBLIC_URL=' .env; then
    escaped_url=$(printf '%s' "$public_url" | sed 's/[&|\\]/\\&/g')
    sed -i "s|^PUBLIC_URL=.*|PUBLIC_URL=$escaped_url|" .env
  else
    printf '\nPUBLIC_URL=%s\n' "$public_url" >> .env
  fi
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

  choose_public_url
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
  fi
  save_public_url
  chown --reference=. .env
  install -d -o "$container_user" -g "$container_user" -m 700 data
  escaped_folder=$(printf '%s' "$folder" | sed 's/[&|\\]/\\&/g')
  sed "s|^WorkingDirectory=.*|WorkingDirectory=$escaped_folder|" "$downloads/liederfunke-update.service" > "$service"
  install -m 644 "$downloads/liederfunke-update.timer" "$timer"

  # A version that did not start before may only have missed the renewed files.
  rm -f failed-image
  is_newest=yes
  if [ -n "$(docker compose ps --quiet)" ]; then
    sh ./update.sh < /dev/null || is_newest=no
  else
    docker compose pull || is_newest=no
  fi
  docker compose up --detach --wait || fail "The songbook did not start. See: cd '$folder' && docker compose logs"
  systemctl daemon-reload
  case "$automatic_updates" in
    on*) systemctl enable --now liederfunke-update.timer ;;
  esac

  echo "The songbook runs on port $(docker compose port liederfunke 8080 | head -n 1 | sed 's/.*://'). People open it at $public_url"
  echo "Songs: $folder/songs, accounts: $folder/data, settings: $folder/.env"
  echo "As long as there is no account, this shows the link for the first one: cd '$folder' && sudo docker compose logs | grep 'link#'"
  echo "Automatic updates: $automatic_updates"
  [ "$is_newest" = yes ] || fail 'The newest version could not be installed, see above. The songbook runs with the previous one.'
}

# The call is the last line, so an interrupted download runs nothing.
install_songbook
