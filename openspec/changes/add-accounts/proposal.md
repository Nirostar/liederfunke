# Proposal

## Why

Everybody who can reach the server can read all songs. A server with protected songs therefore has to stay in a private network. Later features, such as setlists with owners and editing songs, also need to know who somebody is.

## What Changes

- Add accounts that the songbook manages itself, with a user name and a password. No other service and no e-mail is needed.
- Let administrators invite people with a link or QR code. There is no open registration.
- With accounts, show all songs only to people who are signed in. Everybody else sees the songs marked with `% visibility: PUBLIC`.
- Let guests take part in a session without an account. They see the song that is being sung, also if it is not public, but not the rest of the collection.
- Optionally offer signing in through a provider for OpenID Connect, such as a Gitea that is already there. Accounts with a password keep working next to it.
- Keep accounts in a data folder that survives updates.

Accounts are off until the operator turns them on. Without them, everything works as before.

Out of scope: setlists, editing songs, different rights for single songs, passkeys, and sending e-mails.

## Capabilities

### New Capabilities

- `accounts`: Who somebody is, how people get an account, and which songs they may see.

### Modified Capabilities

- `song-library`: The menu and the search offer the songs that the person may see.
- `sessions`: Guests get the song of the leader, and only signed-in leaders can share songs that are not public.
- `offline-use`: The phone keeps the songs that the person may see, and forgets the others after signing out.
- `self-hosting`: A data folder, new settings, and a check of the visibility.

## Impact

- Server: a database file, new addresses below `/api/`, the song list depends on the person, and the session protocol also carries a song.
- App: a new slice `accounts`, pages for signing in, invitations and administration, and an entry in the side menu.
- Dependencies: Better Auth becomes the second runtime dependency of the server, next to `ws`.
- Operators: new settings and a volume in `deploy/compose.yaml`. Only those who turn accounts on have to act.
- Song files: a new comment `% visibility:`.
