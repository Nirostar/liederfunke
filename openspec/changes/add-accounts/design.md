# Design

## Context

- The server has no login, stores nothing, and sends all songs to every phone in one file, `songs.json`. The service worker keeps it for use without reception.
- A session carries only the address of the song. Every phone takes the song itself from its own collection.
- Whoever has the leader link can lead, also without being known to the server.
- Servers update themselves within minutes and return to the previous version if the new one does not start.
- The owner wants no dependency on another service. OpenID Connect may be added later.

## Goals / Non-Goals

**Goals:**
- Songs that are not public never reach a phone that may not have them, not even hidden.
- Joining a session stays as easy as scanning a QR code.
- An operator needs one link to get started.
- Signing in once lasts from one Christmas to the next.

**Non-Goals:**
- Protection against people who may see a song and pass it on.
- Groups, or rights for single songs. There are only "public" and "signed in".

## Decisions

**Better Auth inside the server.** It is a library under the MIT licence that handles passwords, sign-in sessions, protection against foreign pages and limits on attempts, and later OpenID Connect and passkeys. Alternatives:
- *A provider in its own container*, such as Pocket ID or Authelia: a second service to run, back up and update, and the songbook would not work without it.
- *Our own code on top of Node*: fewer dependencies, but mistakes in this area are easy to make and hard to notice.

A trial outside the repository with version 1.7.32 and the SQLite of Node confirmed: creating an account on the server, refusing open registration, signing in with a user name, reset links without e-mail, the end of old sign-ins after a reset, and refusing requests from foreign pages. It added 21 packages with 20 MB, none of which have to be compiled (the image leaves out its optional companions, such as Vite), and contacted nobody on its own. Its usage statistics are off by default and are also turned off explicitly.

**Better Auth is not reachable from outside.** Its own addresses offer far more than the songbook needs, such as changing the e-mail address or the name. The server therefore answers only a few addresses of its own below `/api/` and calls the library from there. Every change must come from a page of the songbook: the server compares the `Origin` with `PUBLIC_URL`.

**The SQLite of Node.** `node:sqlite` needs no further package and nothing that depends on the platform. Node calls it a release candidate, so its interface can still change slightly. The alternative `better-sqlite3` is stable, but contains compiled code for each platform.

**Accounts are always on.** This is the decision of the owner. A setting would mean two kinds of servers to build and test, and turning it off would open protected songs to everybody. Whoever wants an open songbook marks all songs as `PUBLIC`, and nobody ever has to sign in.

**A server without a data folder does not start.** Automatic updates change only the image, not `compose.yaml`. An existing server would therefore start without the data folder, hide most songs, and lose its accounts with the next update. Instead, `DATA_DIR` is set in the new `compose.yaml` and not in the image. Without it, the server uses the folder `data` below its working directory, which suits development but cannot be written to in the image, so the server stops and says that `install.sh` has to be run again. The update script then returns to the previous version, as it does today, and the songbook goes on unchanged until the operator acts.

**One fixed address.** Sign-in cookies and invitations depend on `PUBLIC_URL`. `install.sh` asks for it if it is empty, with the name of the computer and the port as default. Without it, the server assumes `http://localhost` with its port and says so in the log. Under any other address the app shows the public songs and names the address for signing in. Without HTTPS, passwords can be read in the network, so the server warns about an `http://` address, but permits it for trials and home networks.

**Links instead of e-mails.** One mechanism serves three cases:

| Link             | Made by                                    | Valid for       | Effect                                 |
| ---------------- | ------------------------------------------ | --------------- | -------------------------------------- |
| First account    | The server, in its log, while none exists  | Until it is used | Creates an administrator              |
| Invitation       | An administrator                           | 7 days, once    | The person chooses name and password   |
| New password     | An administrator                           | 1 day, once     | Replaces the password, ends all sign-ins |

A link is shown as text and as a QR code, with the component that sessions already use. Its secret stands behind `#`, so it does not appear in the logs of a reverse proxy. The database only contains a hash of it. A command in the container makes a link for a new password if the last administrator is locked out.

Better Auth insists on an e-mail address for each account. The server fills it with a made-up one below `.invalid`, which is never shown and can never receive anything.

**Two roles.** Administrators invite and block people, make links for new passwords, and appoint other administrators. All other people only sign in. The last administrator cannot be removed or blocked.

**No page for the own account yet.** Whoever wants another password asks an administrator for a link. The owner considers this enough for the beginning.

**Signed in for 400 days after the last use.** Browsers do not keep cookies longer. A shorter time would sign people out between two Christmases, possibly just when they have no reception. An administrator can block an account at any time, and a new password ends all sign-ins. Links that an administrator has made stop working when that person is blocked or loses the role.

**`songs.json` depends on the person.** The address stays, and the server leaves out what the person may not see. The response is marked as `private`, so that no proxy keeps it for others. A song without the comment is not public, because a forgotten comment must not publish a protected song.

**`% visibility: PUBLIC` or `PRIVATE`.** The words are written like `LAST_LINE` and `NONE`. The song check demands one of them, so that nobody wonders why a song is missing. The example songs are all `PUBLIC`.

**The server sends the song to the guests of a session.** When the leader opens a song that is not public, the server sends its text through the connection of the session, before the state. It goes only to phones that are not signed in, is kept only in memory there, and disappears when the person leaves the session. A separate address for songs of a session was the alternative, but the service worker or a proxy could keep its answers.

**Only signed-in leaders can share songs that are not public.** Otherwise a guest could start a session and name songs until the server hands them out. The server knows from the cookie of the connection who leads. A guest who takes over the lead can go on playing the song that is already open and choose public songs. For any other song, the server ignores the change and tells the leader. It answers the same for a song that does not exist, so that nobody can find out which songs there are. After a restart of the server, only a signed-in leader can bring back a song that is not public.

**No library for accounts in the app.** The few requests go through `fetch`. The service worker must leave addresses below `/api/` alone, because it must never answer them from its cache.

**One folder for data.** The image has `/data`, which belongs to the user of the container, On a server, `deploy/compose.yaml` puts the folder `./data` there, next to `.env` and `songs`. Everything that belongs to the songbook is then in one place, and a backup is a copy of that folder while the songbook is stopped. It survives updates, restarts and `docker compose down`, also with `--volumes`. The container does not run as root, so `install.sh` creates the folder for user 1000, the user of the container, and closes it to others, because it holds the hashes of the passwords and the secret for the cookies. If somebody starts `compose.yaml` without `install.sh`, Docker creates the folder for root. The server then stops and names the folder and the command that corrects its owner. The `compose.yaml` for development has no such step before it and keeps a named volume. The Dockerfile has no `VOLUME` line: that would give every container started without a volume a nameless one, and the accounts would seem to be lost with the next container. The folder holds the database and the secret for the cookies, which the server creates at the first start. Before a new version changes the database, the server copies the file. Changes only add to the database, so that the previous version still starts after a failed update.

**Where things go in the app.** A slice `accounts` holds signing in, invitations and the state "who am I". The pages combine it with the songs: after signing in or out, they have the song collection loaded again. The song of a session comes from `sessions` and is passed on by the page as well.

## Risks / Trade-offs

- [The phone still has songs after an account was blocked] → It loses them at the next contact with the server. Without reception that cannot be prevented.
- [Slow reception right after signing out] → The service worker could answer with the old songs, so signing out deletes the saved copy first.
- [A sign-in ends while the app is used] → The app says so and offers to sign in, instead of silently showing fewer songs.
- [Somebody tries many passwords] → Better Auth limits attempts for each address. Behind a reverse proxy it needs the real address of the person, which is only trusted if the operator names the proxy in `TRUSTED_PROXIES`. The server notices a proxy that is not named and writes its address to the log. A test covers both cases.
- [Mistakes in Better Auth] → Dependabot reports new versions. The version is pinned by the lock file.
- [The data folder is lost] → All accounts are gone, but no songs. The README describes a backup and the way back to a first account.
- [Guests can copy the song of a session] → Accepted. They also see it on the screen.

## Migration Plan

1. An automatic update fails visibly and returns to the previous version. Nothing changes for the people who sing.
2. The operator marks the public songs with `% visibility: PUBLIC`. The previous version ignores the comment.
3. The operator runs `install.sh` again, which creates the data folder, asks for the address and installs the new version, also if an automatic update has failed with it before.
4. The operator opens the link from the log, creates the first account and invites the others. A phone with the stored old app shows the start page at first, because that app does not know the address, so the link has to be opened again. The README and the invitation say so.

To go back, the operator sets `LIEDERFUNKE_VERSION` to the last version without accounts. All songs are then open again.

The release is marked as breaking. It happens only when signing in, administration and sessions for guests are complete, because the steps before would leave a server without a way to see its songs.
