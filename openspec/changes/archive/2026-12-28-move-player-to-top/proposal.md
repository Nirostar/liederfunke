# Move the player to the top

## Why

The player at the very bottom of the screen is easy to overlook, and it always covers a part of the song. With two bars it became even taller.

## What Changes

- The player moves to the top, below the bar with the way back and the choice of view
- It disappears while a person scrolls on in the song, and comes back when they scroll back, like the toolbar of a phone browser
- Scrolling along with the music neither hides nor shows it

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `song-player`: place of the player

## Impact

- `src/app/song/player-bar.ts`, song page, global styles
