# shellcheck shell=sh
# Creates an account on a running songbook and finds out whether it still exists. Read by other checks.

# Usage: <log of the server> | create_first_account <address> <file for the cookies>
create_first_account() {
  secret=$(sed -n 's/.*link#\([A-Za-z0-9_-]*\).*/\1/p' | tail -n 1)
  curl --fail --silent --output /dev/null --cookie-jar "$2" --header "Origin: $1" \
    --json "{\"secret\":\"$secret\",\"name\":\"Ada\",\"password\":\"only for this check\"}" "$1/api/link/use"
}

# Usage: is_signed_in <address> <file with the cookies>
is_signed_in() {
  curl --fail --silent --retry 5 --retry-all-errors --cookie "$2" "$1/api/me" | grep -q '"name":"Ada"'
}
