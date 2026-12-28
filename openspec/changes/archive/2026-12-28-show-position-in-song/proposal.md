# Show the position in the whole song

## Why

The bar at the bottom starts again with every verse. Nobody can see from it how much of the song is left, or move to a place in another verse.

## What Changes

- The player shows a second bar for the whole song, above the one for the current verse
- Moving it goes to that place, also in another verse or in the refrain after the last verse
- A song with only one part keeps a single bar

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `song-player`: position in the whole song

## Impact

- `src/app/player/moment.ts`, `player.ts`, `src/app/song/player-bar.ts`, translations
