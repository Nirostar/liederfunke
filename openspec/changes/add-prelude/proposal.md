# Proposal

## Why

Playback starts with the first note of the song. Singers have no time to find the pitch and the tempo, so the first line is usually lost. A short prelude gives both.

## What Changes

- Play the last line of the song as a prelude before the first verse.
- Let a song choose its prelude in its file with `% prelude:`: the last line, the last bars, its own notes, or none.
- Make `% key: value` comments the one place for everything about a song that ABC has no standard field for.
- Let people turn the prelude off, and remember that.
- Correct two example songs whose last bar and pickup do not add up to a whole bar, so that verses follow each other in time.

Out of scope: interludes between verses, showing the notes of the prelude, and counting in with clicks.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `song-library`: Song files can carry additional metadata in comments.
- `song-player`: A prelude can precede the first verse, and verses follow each other in time.

## Impact

Song parsing, player, player bar, the "Adjust song" sheet, translations, the description of song files in the README, and the files of "Ihr Kinderlein kommet" and "O Tannenbaum".
