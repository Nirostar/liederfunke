# Design

## Context

abcjs builds the sound from the ABC text and the samples in `web/public/soundfont`. The options of `CreateSynth.init` were tried with "Stille Nacht":

- `program`, `chordprog` and `bassprog` choose the instruments.
- `chordvol` and `bassvol` set the volume of chords and bass. There is no such option for the melody. `sequenceCallback` can change the volume of its notes before they are rendered; this was only read in the source, not tried.
- `gchord` replaces the pattern. Each character is an eighth note: `f` is the bass, `c` the chord, `g`, `h`, `i` its single notes, `z` a pause. `fghigh` plucks a 6/8 bar as expected. All notes of a chord start together, so a strum in which the strings sound one after the other needs `sequenceCallback` too.

## Goals / Non-Goals

**Goals:**
- A sound that is good without any setting.
- Few choices that are understood without musical knowledge.

**Non-Goals:**
- A mixer.
- Sounds that need another synthesizer than abcjs.

## Decisions

**Few instruments.** Piano, guitar, soft strings and bells. An earlier trial with recorded MP3s showed that these fit the songs, and that a synthetic clarinet is disliked. Each instrument costs about 1.7 MB on the first visit, because all of them must be available offline.

**The bass follows the instrument of the chords.** A third choice would add little on a phone speaker.

**Settings belong to the person, not to the song.** Key and tempo stay settings of the open song. A song file can already ask for sounds with `%%MIDI`. Those wishes win over these options in abcjs, and no example song uses them.

**Patterns are a table of meter and pattern.** The meters of the songs are covered. Other meters use the pattern that abcjs has built in.

## Risks / Trade-offs

- [Higher or lower instruments lack samples in some keys, and one missing sample stops the song] → The content test covers every combination of instrument, pattern and key.
- [Strings and bells sound longer than their note] → Listen to them on a real phone before the set is final.
- [More settings hide key, tempo and size] → Sounds get their own section below them.

## Open Questions

- Is about 3.4 MB more on the first visit acceptable, or should strings and bells be loaded only after someone chooses them, and then be missing offline until that happened?
