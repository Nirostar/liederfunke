# Liederfunke

A songbook for singing together, on the phone in your hand. Sheet music, lyrics with chords, and accompaniment, also without reception.

- Sheet music and lyrics with chords, in any key and size
- Plays piano and guitar, follows along in the song, and can leave the melody to you
- Works offline after the first visit
- Songs are plain [ABC](https://abcnotation.com/) text files in a folder
- English and German, light and dark

Status: early development. The [roadmap](docs/roadmap.md) shows what comes next.

## Run it

```sh
docker compose up --build
```

Then open <http://localhost:8080>. On Windows with Rancher Desktop, use `.\docker.cmd compose up --build`.

### Your own songs

Put one `.abc` file per song into a folder and mount it at `/songs` in [compose.yaml](compose.yaml). New files appear after reloading the app. A git repository is a good place for the folder, because it keeps the history of every song.

```abc
X:1
T:Title
C:Composer, 1818
% words: Lyricist, 1816
% language: de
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

Everything that ABC has no standard field for stands in a comment `% key: value`. `% prelude:` chooses what is played before the first verse:

| Value                           | Prelude                                            |
| ------------------------------- | -------------------------------------------------- |
| `LAST_LINE`, or no `% prelude:` | The last line                                      |
| `LAST_4_BARS`                   | The last four bars, or any other number            |
| `"G"G2 A2 B2 \| "D"A6 \|`       | These notes. Several `% prelude:` lines are joined |
| `NONE`                          | None                                               |

### Good to know

- Offline use and installation need HTTPS, for example through a reverse proxy.
- iPhones play no sound while the ring switch is on silent.
- The server has no login. Everybody who can reach it can read the songs, so keep protected songs on a private network.

## Develop

Needs Node.js 24.

```sh
npm install
npm start
```

`npm test` runs the fast tests. `npm run build` followed by `npm run test:e2e` tests the app on phone-sized screens.

The project is specified with [OpenSpec](https://github.com/Fission-AI/OpenSpec) in `openspec/`. [AGENTS.md](AGENTS.md) describes the structure and the rules.

**Add a language:** copy `public/i18n/en.json`, translate it, and add the language in `src/app/i18n/languages.ts`.

**Add an example song:** only if melody, words and arrangement are in the public domain.

## Licence

[MIT](LICENSE). The instrument samples come from FluidR3 GM by Frank Wen, also under the [MIT licence](public/soundfont/LICENSE.txt). The songs in `songs/` are in the public domain.
