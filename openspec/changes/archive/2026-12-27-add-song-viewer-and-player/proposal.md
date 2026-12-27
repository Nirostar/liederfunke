# Proposal

## Why

Groups who sing together keep their songs on paper or in PDFs, which are hard to read on a phone and cannot be transposed or played. This first change delivers the part that is useful on its own: read a song and sing along to it, on a phone, without reception.

## What Changes

- Browse and search a library of songs stored as ABC files.
- Read a song as sheet music with chords, or as large lyrics with chords.
- Transpose a song and change its size.
- Play an accompaniment with a moving highlight, adjustable tempo and optional melody.
- Use the interface in English or German, with further languages added as one translation file.
- Install the app and use it offline.
- Run it as a Docker image that reads songs from a mounted folder.

Out of scope: importing scans, editing songs, user accounts, set lists, live sharing and recorded MP3s.

## Capabilities

### New Capabilities

- `song-library`: Which songs exist, and how people find them.
- `song-viewer`: How a song is displayed and adapted to the reader.
- `song-player`: How a song is played as accompaniment.
- `localization`: Languages of the interface.
- `offline-use`: Installation and use without a network.
- `self-hosting`: How an operator runs the app and supplies songs.

### Modified Capabilities

None.

## Impact

New Angular application, a small Node server without runtime dependencies, a Docker image, five example songs and a set of instrument samples.
