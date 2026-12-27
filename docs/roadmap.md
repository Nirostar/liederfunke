# Roadmap

Each step becomes its own OpenSpec change. The order is a suggestion.

## Known gaps in the viewer and player

- Syllables stand close together in dense bars, for example in "Jingle Bells" on a narrow phone.
- Repeats: the lyrics view shows a repeated line once, and the player follows the repeats of the notation.
- Not tested on real phones yet: sound on iPhones, screen wake lock, installation, loudness of guitar and piano.

## Private song collections

Songs live in their own git repository, which is mounted as a volume. The server only reads files. Copyright-protected songs stay out of this repository and off public servers.

## Setlists

Choose songs and an order for an evening, swipe to the next song, and later let all phones follow one leader.

## Better accompaniment as MP3

- Build an MP3 on the first request, not in advance.
- Keep MP3s in a cache with a fixed maximum size, and drop the least recently used ones.
- The key covers the ABC text, the playback settings and the version of the renderer.
- Render with FluidSynth and a General MIDI sound font. An earlier trial worked well with piano for the melody, guitar and bass, soft strings for quiet songs, and bells where the song is about bells. A synthetic clarinet was disliked.
- A short prelude of a few bars helps singers to find the start.

## Import with local models

Turn a photo or scan into ABC, with a person correcting the result next to the original. Candidates from research in 2026:

| Tool      | Notes                                             |
| --------- | ------------------------------------------------- |
| LEGATO    | Image to ABC, but no lyrics                       |
| Audiveris | Established, MusicXML output, prefers clean scans |
| homr      | For photos taken with a phone                     |

Lyrics and chords probably need a separate text recognition step. Run the recognition in its own container, because it needs Python and maybe a GPU. Check the result automatically: bar lengths, syllable count against notes, abcjs warnings.

## Editing

Edit ABC in the app with a live preview. Saving commits to the song repository, so every change can be undone. This needs a login, which the read-only server does not have.
