# Design

## Context

The server reads every `.abc` file below one folder on each request for the songs, and skips hidden folders such as `.git`. A git checkout therefore works as a song folder without further code.

## Decisions

**One folder, not a list of folders.** `SONGS_DIR` replaces the example songs. A private collection contains its own copy of the public songs it needs, so there are no questions about which version wins. Several folders can follow when somebody needs them.

**No git in the server yet.** Reading needs only files. The operator runs `git pull` or edits the files, and the songs appear after reloading the app.

**A check, not a filter.** The server offers songs with problems too, because an imperfect song is better than a missing one at the campfire. The check is a command for the person who adds songs. It exits with an error, so it can also run in a git hook or a pipeline.

**Repeats with other words are written out.** The app plays the tune once per verse and shows every `w:` line as one verse. If the second pass of a repeat has other words, ABC lists them as a further `w:` line, which would become a verse of its own.

## Later: writing

- Give the server a separate setting that allows writing. Without it, nothing changes and a read-only mount keeps working.
- Write to a temporary file in the same folder and rename it, so that a reader never sees half a song.
- Commit each saved song with the `git` program, which would then be part of the container. Commit only the changed file, so that manual work in the folder is not swept up.
- Synchronise with `pull --rebase` and `push`. On a conflict keep the local commit and tell the person, never force.
- Writing needs a login first, because everybody who reaches the server can use it.

## Risks

- Everybody who reaches the server can read the private songs. The README says so.
