# Private song collections

## Why

Many songs that a family or scout group sings are protected by copyright and cannot be part of this repository. They need a home with a history, and whoever adds a song by hand needs to know whether it will look and sound right.

## What Changes

- Private songs live in a git repository of their own. The server reads its working folder through `SONGS_DIR`, as it already does for any folder.
- A command checks all songs of a folder and names each problem: missing metadata, syllables that do not fit, incomplete bars, words that change on a repeat, voices of different length, chords and notes without a sound.
- The example songs are tested with the same checks.
- Editing in the app, committing and synchronising with a remote are not part of this change. The design describes how they can follow.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `self-hosting`: adds the check of a song folder

## Impact

- `server/check-songs.mjs` with the script `npm run check-songs`. It needs the development dependencies and is not part of the container
- README and roadmap
