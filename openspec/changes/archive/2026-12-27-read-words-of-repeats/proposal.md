# Read the words of repeats

## Why

Many songs repeat a tune with other words. ABC writes them as further `w:` lines, which the app takes for further verses. Such songs had to be written out, although the notation already says everything.

## What Changes

- The app assigns each `w:` line of a repeated section to a verse and a pass
- A comment `% pass: 2` before a `w:` line says that it is sung on the second pass, where verses and passes are hard to tell apart
- The lyrics view shows a repeated section once per pass if the words differ, and both views highlight the words of the current pass
- A number may stand for several verses, such as `1-4.`
- The song check accepts such repeats. It still asks to write out a repeat if the verses have different numbers of passes with words

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `song-viewer`: words of repeats
- `self-hosting`: the check of repeats

## Impact

- `src/app/songs/sung-words.ts`, both views and the player, `server/check-songs.mjs`, README
