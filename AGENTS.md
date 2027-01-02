# Liederfunke: instructions for coding agents

Liederfunke is a self-hosted, mobile-first songbook: sheet music, lyrics with chords, and accompaniment. The main situation is a phone in one hand, in the dark, without reception.

If `AGENTS.local.md` exists, read it too. It holds private notes about this computer and is not in git.

## Where things are

| Path                                   | Content                                                                                                                                                                                                         |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `openspec/`                            | Specs and changes. The source of truth for what the app should do                                                                                                                                               |
| `docs/roadmap.md`                      | Ideas after the current change, with what is already known about them                                                                                                                                           |
| `songs/`                               | Example songs, one ABC file each                                                                                                                                                                                |
| `server/`                              | Node server with `ws` and Better Auth as the only runtime dependencies (`src/`) and its tests (`test/`). `src/songs.mjs` turns the song folder into `songs.json`, `src/accounts.mjs` decides who sees all of it |
| `web/src/app/pages/`                   | The pages. They combine the slices and hold what belongs to more than one of them, such as the open song and the settings sheets                                                                                |
| `web/src/app/song-library/`            | Search, folders and recent songs                                                                                                                                                                                |
| `web/src/app/song-viewer/`             | Sheet music and lyrics (`ui/`), verses with chords (`lead-sheet.ts`), view, size and appearance                                                                                                                 |
| `web/src/app/song-player/`             | Playback and sound (`player.ts`), positions (`moment.ts`), prelude, last refrain, player bar                                                                                                                    |
| `web/src/app/sessions/`                | Sessions with a leader: connection, clock, role, address, invitation. Server side in `server/src/sessions.mjs`                                                                                                  |
| `web/src/app/accounts/`                | Signing in and out, links for accounts and passwords, administration. Server side in `server/src/account*.mjs`                                                                                                  |
| `web/src/app/song-wishes/`             | The shared list of missing songs, and wishes that wait for reception. Server side in `server/src/song-wishes.mjs`                                                                                               |
| `web/src/app/localization/`            | Languages of the interface                                                                                                                                                                                      |
| `web/src/app/app-version/`             | Version of the app and hint at a newer one. Server side in `server/src/newer-release.mjs`                                                                                                                       |
| `web/src/app/common/`                  | Shared by several slices: songs and their parsing (`songs/`), which words belong to which verse and pass (`music/sung-words.ts`), stored settings, reusable components (`ui/`)                                  |
| `web/public/i18n/`                     | Translations                                                                                                                                                                                                    |
| `web/public/soundfont/`                | Instrument samples, created by `tools/soundfont_samples.py`                                                                                                                                                     |
| `web/e2e/`                             | Playwright tests on phone-sized screens                                                                                                                                                                         |
| `tools/`                               | Checks for songs, translations, structure, commits, image and installation, and `docker.cmd`                                                                                                                    |
| `.claude/skills/transcribe-song/`      | How to turn a scan or other sheet music into a song file in any song folder. Read its `SKILL.md` before you transcribe or correct a song                                                                        |
| `.claude/skills/transcribe-recording/` | The same from a recording: scripts that split voices and instruments and align notes with the singing, and a page to mark odd places                                                                            |
| `deploy/`                              | Installation and update of a server                                                                                                                                                                             |

`web/` and `server/` are npm workspaces with dependencies of their own. The root holds the version, the lock file and the tools for the whole project. Run the commands below in the root. For single phone tests, run `npx playwright test <file>` in `web/`.

## Structure of the app

The app is cut into vertical slices, one folder per spec in `openspec/specs/`. ESLint checks the imports, and `tools/architecture.test.mjs` the names:

- A slice imports only itself and `common/`. Whatever needs two slices belongs into `pages/`, whatever two slices need belongs into `common/`.
- Components in a `ui/` folder are dumb: inputs, outputs and content, but no services. They may translate and link. Components directly in a slice or page are smart: they inject services and pass values on.
- A dumb component moves from the `ui/` of its slice to `common/ui/` when a second slice or page needs it.
- Settings belong to the slice that they change, not to a common settings service.

## Working with OpenSpec

- Start with `npx openspec list` and continue the open change: read its `proposal.md`, `design.md`, `specs/` and `tasks.md`.
- A new feature starts with a change proposal. Small fixes that restore specified behaviour do not need one.
- Tick a task only when the verification named in it has passed.
- Update the design when a decision changes. Archive a change when all its tasks are done.
- Set `OPENSPEC_TELEMETRY=0`.

## Commands

| Command                                           | Purpose                                                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `npm start`                                       | Development server on port 4200                                                                         |
| `npm run build`                                   | Production build                                                                                        |
| `npm run serve`                                   | Serve the build on port 8080, with songs from `SONGS_DIR`. Sign in as `admin` with the password `admin` |
| `npm test`                                        | Server, tool and unit tests                                                                             |
| `npm run test:e2e`                                | Phone tests. They need a fresh `npm run build`. `PLAYWRIGHT_CHANNEL=msedge` uses an installed browser   |
| `npm run check-songs -- <folder>`                 | Check the songs of a folder, for example a private collection                                           |
| `npm run show-song -- <song.abc> [<picture.png>]` | List the bars, notes and syllables of a song as the app reads them, and draw it                         |
| `npm run lint`                                    | Lint the code, including the borders between the slices                                                 |
| `npm run specs`                                   | Validate the specs                                                                                      |
| `npm run format`                                  | Format the code. A hook lints and formats the changed files on every commit                             |

On Windows, use `.\tools\docker.cmd` instead of `docker`. It passes the arguments to `docker` if its daemon is running, and otherwise to `nerdctl` of Rancher Desktop.

## Releases

- On every push to `main`, `.github/workflows/release.yml` updates a release pull request with the next version and `CHANGELOG.md`. Merging it creates the tag, the GitHub release and the image `ghcr.io/nirostar/liederfunke`. Never change the version or the changelog by hand.
- The secret `RELEASE_PLEASE_TOKEN` belongs to the owner. It is limited to this repository and may write contents, pull requests and issues. If the release workflow fails at its first step, it has probably expired.
- `tools/check-image.sh <image>` starts an image and checks it, as CI does.

## Rules

- Code, specs and commit messages are in English. Commit messages follow Conventional Commits, because the changelog is made from them: `feat: Filter the song list by category`. The text after the colon is imperative, starts with a capital letter and says what people notice. Use `feat` and `fix` only for changes that users or operators notice, and `docs`, `test`, `refactor`, `build`, `ci` or `chore` for the rest. Proposals and specs are `docs`. Mark a change with `!` if operators have to act after the update, for example a renamed setting or song files that must be changed.
- Work on a short topic branch from `main` and bring it back by rebase, without merge commits. There is no `development` branch. `main` always works; unfinished work stays on its branch.
- Prefer clear names to comments. Comment only what the code cannot say, such as an external constraint.
- Every interface text goes into all files in `web/public/i18n/`. A test compares the keys.
- Mobile first: check 320 pixels width, touch targets of at least 44 pixels, light and dark.
- The app never contacts third parties. Only the server asks GitHub for new versions, and operators can turn that off. Everything must work offline after the first visit.
- Only songs in the public domain may be committed. That covers melody, words and arrangement. Never invent notes, chords or lyrics.

## Things that are easy to get wrong

- **ABC is the only source.** `Song.music` is the ABC without title, authors and extra verses. Display and playback must use the same text, because highlighting connects them by character position.
- **Song conventions:** `C:` composer, `% words:` lyricist, `% language:` two-letter code, `% category:` names separated by commas or `NONE`, `% visibility:` `PUBLIC` or `PRIVATE`. Anything else that ABC has no standard field for also goes into a comment `% key: value`. When you write a song file, state every value, even where the app has a default, for example `% prelude: LAST_LINE`. A line break in the ABC ends a phrase, so do not reflow by bars. `W:` holds verses that are not aligned to notes. In a repeat, `w:` lines without a number continue the verse with the next pass; `% pass: 2` before a `w:` line says so explicitly.
- **Last refrain:** the ABC text up to `!fine!` is played as a tune of its own (`refrain.ts`), so its character positions match the song. Its part is the index after the last verse.
- **Verse numbers** are part of the first syllable (`1.~Stil-le`) and are shown as written, so the order may be 1, 6, 2. A line with one unnumbered `w:` belongs to all verses.
- **Sounds:** abcjs plays bass notes down to E1. One missing sample stops the whole song. `tools/content.test.mjs` checks every song in every key.
- **Phones** only start sound within a tap, so the audio context must resume before the first long wait in `Player.play()`.
- **Sessions:** positions always refer to the time of the server. The address is only read when the page is loaded; after that `Session` decides and `SessionNavigation` keeps the address in step.
- **Visibility:** a song that is not `PUBLIC` must never reach a phone that is not signed in, except through the session that it is open in. Such a song is only in memory there, never in `localStorage`, the recent songs or a cache.
- **Accounts:** the routes of Better Auth are not reachable. What the app needs has a route of its own in `account-requests.mjs`. Changes to the database may only add to it, because the previous version must still start after a failed update.
- **Service worker:** it must leave `/api/` alone. On localhost, Angular holds back requests until all sounds are cached. The phone tests block it, except the offline test. Real hosts cache when idle.
- **`<label>` with `<output>` and `<input>`:** the label attaches to the output. Use `for`.
- `abcjs.synth` types are incomplete. Read `node_modules/abcjs/src/synth` when in doubt.
