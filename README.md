# Liederfunke

A songbook for singing together, on the phone in your hand. Sheet music, lyrics with chords, and accompaniment, also without reception.

- Sheet music and lyrics with chords, in any key and size
- Plays piano and guitar, follows along in the song, and can leave the melody to you
- Sing together: all phones follow the song and place of one leader
- Works offline after the first visit
- Accounts by invitation: everybody else sees only the songs that you mark as public
- A shared wish list for songs that are missing, also filled without reception
- Songs are plain [ABC](https://abcnotation.com/) text files in a folder
- English and German, light and dark

Status: early development. The [roadmap](docs/roadmap.md) shows what comes next.

## Run it

```sh
docker compose up --build
```

Then open <http://localhost:8080>. The log shows a link for the first account. On Windows, `.\tools\docker.cmd compose up --build` uses Docker or Rancher Desktop, whichever is running.

### On a server

For a Linux server with systemd, Docker and its compose plugin. This installs the published version and starts it on port 7464 ("SING" on the keypad of a phone). It asks for the folder, by default the current one, for the address that people open, and whether the songbook should update itself:

```sh
curl -fsSL https://raw.githubusercontent.com/Nirostar/liederfunke/main/deploy/install.sh | sudo sh
```

Without curl, use `wget -qO- <address> | sudo sh`. To see first what it does, read [install.sh](deploy/install.sh).

Put your songs into the folder `songs` in it. The settings are in `.env`, and `sudo docker compose up --detach` applies them.

- **Versions:** `LIEDERFUNKE_VERSION=latest` installs every new version. The [releases](https://github.com/Nirostar/liederfunke/releases) say when a version needs a manual step. From `1.0.0` on, use `1` instead: it gets features and fixes, but no version that needs a manual step.
- **Automatic updates** are off unless you answer `y`. The server then looks for a new version every 5 minutes and installs it at once, which interrupts the app and running sessions for a moment. If a new version does not start, the previous one runs again, and the failed one is not tried again. Turn them on or off later with `sudo systemctl enable --now liederfunke-update.timer` or `disable --now`, and change the interval with `sudo systemctl edit liederfunke-update.timer`.
- **Failed updates** appear in `systemctl --failed`, and `journalctl -u liederfunke-update` tells why. `sudo systemctl start liederfunke-update` updates once by hand.
- **The files in that folder** are not part of the automatic update. Run the installation command there again to renew them. It also installs the newest version, and keeps your songs and `.env`. Put changes to `compose.yaml` into a `compose.override.yaml`, so that they are kept too.
- **Another registry:** set `LIEDERFUNKE_IMAGE`, for example to a Harbor that fetches the image from GitHub.
- **Accounts** are in the folder `data`, see [Accounts](#accounts).

### Accounts

Whoever is signed in sees all songs. Everybody else sees only the songs with `% visibility: PUBLIC`. To have an open songbook, mark all songs as public. Nobody then needs an account.

**First account:** as long as there is none, the server writes a link to its log at every start. Open it and choose a name and a password. This account is an administrator.

```sh
sudo docker compose logs | grep 'link#'
```

**Other people:** administrators find "People" in the menu. They invite somebody with a QR code or a link, which works once and for 7 days. They also block accounts, appoint other administrators, and make a link for a new password, which works for a day. There are no e-mails.

**Wish list:** everybody who is signed in can write down missing songs in the menu, and sees who added which. People remove their own wishes, and administrators remove all.

**Guests** need no account to join a session. They see the song that the leader has open, also if it is not public, but only while they are in the session. Only leaders who are signed in can share such songs.

- **Address:** signing in only works at the address in `PUBLIC_URL`. At every other address, the app shows the public songs and names the right one.
- **HTTPS:** use it, for example through a reverse proxy. Otherwise others in the same network can read the passwords. The server permits `http://` for trials and home networks.
- **Reverse proxy:** ten attempts to sign in per minute are permitted for each address. Behind a proxy, all people seem to have the same address, unless you set `TRUSTED_PROXIES` to the address of the proxy, or to a range such as `172.16.0.0/12`. The log names the address. Only enter a proxy that sets `X-Forwarded-For` itself, and that nobody can go around.
- **Backup:** stop the songbook, copy the folder `data`, and start it again. Keep the copy private, because it contains the secret for the sign-ins. Without the folder, all accounts are gone, but no songs, and the log shows a link for the first account again.
- **Locked out:** if no administrator can sign in any more, this shows a link for a new password. Add the name of the account if there are several administrators:

```sh
sudo docker compose exec liederfunke node server/src/new-password.mjs
```

**Update from 0.4.0 or older:** these versions had no accounts and showed all songs to everybody. An automatic update does not change that: the new version refuses to start without a data folder, and the old one keeps running.

1. Add `% visibility: PUBLIC` to the songs that everybody may see. The old version ignores it.
2. Run the installation command again in the folder of the songbook. It creates the folder `data`, asks for the address and installs the new version.
3. Create the first account with the link from the log.

Phones that have stored the old app open the start page when they follow such a link or an invitation for the first time. Open the link again then. It still works.

To go back, set `LIEDERFUNKE_VERSION=0.4.0`. All songs are then open to everybody again.

### Your own songs

Put one `.abc` file per song into a folder and mount it at `/songs` in [compose.yaml](compose.yaml). New files appear after reloading the app. A git repository is a good place for the folder, because it keeps the history of every song.

```abc
X:1
T:Title
C:Composer, 1818
% words: Lyricist, 1816
% language: de
% category: Weihnachtslieder, Kirchenlieder
% visibility: PUBLIC
% prelude: LAST_LINE
M:3/4
L:1/8
Q:1/4=90
K:G
"G"G2 A2 B2 | "D"A6 |
w:1.~First verse here now
w:2.~Sec-ond verse here
W:3. Verses can also stand below the notes.
```

End each line of notes where a phrase ends. The app keeps these line breaks. The last bar and the pickup of the next verse should make a whole bar, so that the verses follow each other in time.

Where a repeat has other words, write them below the words of the first pass. A number starts a verse, and lines without a number continue it. `1-4.` stands for several verses.

```abc
|: "G"G2 A2 B2 :|
w:1.~First verse here
w:and its re-peat
w:2.~Sec-ond verse here
w:and its re-peat
```

Write a `~` of its own for a note without words, such as the second ending on the first pass. Do not use `*` before a rest, because abcjs counts the rest.

Without numbers, the comment `% pass: 2` before a `w:` line says that the line is sung on the second pass and is not another verse. If only some verses have words for a pass, write the repeat out.

If a song begins with a refrain that also ends it, write `!fine!` before the last note or rest of the refrain and `!D.C.alfine!` before the last note or rest of the song. After the last verse, the app plays from the beginning to "Fine". Between verses it does not, because the next verse begins with the refrain. Other jumps, such as "Coda", are not played, so write them out.

If a song ends with a refrain from its middle, write `!segno!` before the first note of the refrain, `!fine!` before its last note or rest, and `!D.S.alfine!` before the last note or rest of the song. After the last verse, the app plays the refrain once more. Verses that have words only from the segno on start there, and the app plays the refrain once for each of them. Here the third verse is sung to the refrain:

```abc
"G"G2 A2 B2 | "D"A6 |
w:1.~First verse here now
w:2.~Sec-ond verse here
!segno!"C"c2 B2 A2 | "G"G4 !fine!z !D.S.alfine!z |]
w:1\-2.~Sing the song now
w:3.~On-ly this part
```

This needs at least two verses with words before the segno, because a single line of words belongs to all verses. Start a new line of notes at the segno, and do not change key, metre, note length or tempo before it.

To change the tempo within a song, write `[Q:1/4=80]` at the beginning of a bar. For music that gradually becomes faster or slower, change the tempo a little in every bar. Every verse starts again with the tempo of the header. If a repeat is played at another tempo, write it out. `%%printtempo 0` on a line of its own hides the tempo marks after it, and `"^faster"` before a note shows your own words instead.

Everything that ABC has no standard field for stands in a comment `% key: value`.

`% category:` puts the song into one or more categories, separated by commas. The side menu has a folder for every category that a song names, exactly as you write it. Write `NONE` for a song without a category.

`% visibility:` is `PUBLIC` for songs that everybody may see, and `PRIVATE` for songs that need an account. A song without it is private.

`% prelude:` chooses what is played before the first verse:

| Value                           | Prelude                                            |
| ------------------------------- | -------------------------------------------------- |
| `LAST_LINE`, or no `% prelude:` | The last line                                      |
| `LAST_4_BARS`                   | The last four bars, or any other number            |
| `"G"G2 A2 B2 \| "D"A6 \|`       | These notes. Several `% prelude:` lines are joined |
| `NONE`                          | None                                               |

#### Private songs

Keep songs that are protected by copyright in a private git repository of their own, next to this one. The server only reads the files, so you edit, commit and pull as usual. To use such a folder without Docker:

```sh
npm run build
SONGS_DIR=../my-songs npm run serve
```

This is for trying out songs on your own computer, because it creates a [user with a known password](#develop). Use the installation above for a real server.

In PowerShell, set the folder with `$env:SONGS_DIR = '..\my-songs'` first. `SONGS_DIR` replaces the example songs, so copy those you want to keep.

Check a folder after adding a song. The command names missing metadata, verses that do not fit the notes, incomplete bars, and chords or notes without a sound:

```sh
npm run check-songs -- ../my-songs
```

### Sing together

Start a session with the button at the top, and let the others scan the QR code. Everybody sees the song, key and place of the leader, and only the phone of the leader plays. "Hand over the lead" shows a second link, which makes whoever opens it the new leader.

- All phones must reach the server. Without internet, a small server with its own Wi-Fi is enough.
- The invitation contains the address in `PUBLIC_URL`, for example `PUBLIC_URL=http://192.168.1.5:8080`. Without it, it contains the address in the browser of the leader.
- Whoever knows the link can join and also take over the lead. Guests need no account.
- A reverse proxy must pass on WebSockets at `/session` and keep the `Host` header. Caddy does so by itself. For nginx:

```nginx
location /session {
  proxy_pass http://liederfunke:8080;
  proxy_http_version 1.1;
  proxy_set_header Host $http_host;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
}
```

### Good to know

- The menu shows the version, and whether there is a newer one. For that, the server asks GitHub at most once an hour, and only while people use the menu. The environment variable `UPDATE_CHECK=off` turns this off.
- Phones store the app. When it is opened after an update of the server, it changes to the new version on its own, or offers it in the menu and on the home page if somebody is already using it.
- Offline use and installation need HTTPS, for example through a reverse proxy.
- iPhones play no sound while the ring switch is on silent.
- Whoever can see a song can also copy it. Accounts only decide who gets to see it.

## Develop

Needs Node.js 24 or newer.

```sh
npm install
npm start
```

Sessions and accounts need the server as well: run `npm run build` once and keep `npm run serve` running next to `npm start`, with the environment variable `PUBLIC_URL=http://localhost:4200`. It keeps its accounts in the folder `data`. `npm start` itself always shows all example songs. Open <http://localhost:8080> with `PUBLIC_URL` unset to see only those that a person may see.

**Users for development:** `npm run serve` creates the administrator `admin` with the password `admin`. Set `DEV_USERS` for others, for example `DEV_USERS=admin:admin,ben:secret`. The first one is an administrator. Passwords cannot contain a comma. At the next start without a user in the list, the server deletes this user again. Accounts that people have created stay as they are. Never use this in production: the log and the app warn about it. `node server/src/server.mjs` starts without such users.

`npm test` runs the fast tests. `npm run build` followed by `npm run test:e2e` tests the app on phone-sized screens.

The project is specified with [OpenSpec](https://github.com/Fission-AI/OpenSpec) in `openspec/`. [AGENTS.md](AGENTS.md) describes the structure and the rules.

**Add a language:** copy `web/public/i18n/en.json`, translate it, and add the language in `web/src/app/localization/languages.ts`.

**Add an example song:** only if melody, words and arrangement are in the public domain.

## Licence

[MIT](LICENSE). The instrument samples come from FluidR3 GM by Frank Wen, also under the [MIT licence](web/public/soundfont/LICENSE.txt). The songs in `songs/` are in the public domain.
