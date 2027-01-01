# Return to the segno

## Why

Some songs begin with a verse and end with their refrain, sometimes more than once or with other words. ABC says so with `!segno!`, `!fine!` and `!D.S.alfine!`, but the app only draws these marks, so such songs must be written out.

## What Changes

- After the last verse, the app plays from `!segno!` to `!fine!` once more if the song contains `!D.S.alfine!`
- Verses that have words only from the segno on start there. They are counted, named and reached like other verses
- The lyrics view shows these verses without the part before the segno
- The song check accepts the marks and names a missing one
- A section can have more than two passes, and a second ending can start on a new line. Until now the highlighting was wrong in both cases, although the sound was right

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `song-player`: return to the segno, highlighting of every pass
- `song-viewer`: verses that start at the segno
- `self-hosting`: check of jumps

## Impact

- Player, position, both views, `tools/check-songs.mjs`, README
- "Coda" and a free playing order with `P:` stay out
