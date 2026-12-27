# Return to the refrain

## Why

Songs with a refrain before each verse usually end with the refrain. ABC says so with `!fine!` and `!D.C.alfine!`, but abcjs only draws these marks, so the last refrain is missing.

## What Changes

- After the last verse, the app plays from the beginning to `!fine!` once more if the song contains `!D.C.alfine!`
- The player says "Refrain" during that time, and the lyrics view shows the refrain again after the last verse
- `% prelude: LAST_LINE` and `LAST_4_BARS` count back from "Fine", where such a song ends
- The song check names jumps that the app would not play

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `song-player`: return to the refrain
- `song-viewer`: refrain after the last verse
- `self-hosting`: check of jumps

## Impact

- Player, both views, player bars, prelude, `server/check-songs.mjs`, README
- Other jumps, such as "D.S." and "Coda", and a free playing order stay out. The latter is on the roadmap
