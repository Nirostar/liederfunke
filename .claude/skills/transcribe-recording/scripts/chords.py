"""Estimate which chord fits every two beats: chords.py <work folder> <chord> <chord> ...
Name the chords that the key offers, for example: C Dm Em F G Am"""
import sys
from pathlib import Path

import librosa

from common import NAMES, RATE, read_json

CHORD_HOP = 1024
SHARPS = {"C#": "Db", "D#": "Eb", "F#": "Gb", "G#": "Ab", "A#": "Bb", "Cb": "B", "Fb": "E", "E#": "F", "B#": "C"}
BASS_WEIGHT = 0.7


def tones(chord):
    minor = chord.endswith("m")
    root = chord[:-1] if minor else chord
    root = NAMES.index(SHARPS.get(root, root))
    return [root, (root + (3 if minor else 4)) % 12, (root + 7) % 12]


def sections(notes):
    """Groups of notes of at least two beats, none of them longer than its line."""
    group = []
    for note, following in zip(notes, [*notes[1:], None]):
        group.append(note)
        is_last = following is None or following["line"] != note["line"]
        if is_last or sum(member["beats"] for member in group) >= 2:
            yield group
            group = []


def main(work, chords):
    sound, _ = librosa.load(work / "recording.wav", sr=RATE)
    common = {"y": sound, "sr": RATE, "hop_length": CHORD_HOP}
    whole = librosa.feature.chroma_cqt(**common, fmin=librosa.note_to_hz("C2"), n_octaves=5)
    bass = librosa.feature.chroma_cqt(**common, fmin=librosa.note_to_hz("C1"), n_octaves=2)
    line = None
    for group in sections(read_json(work / "aligned.json")):
        part = slice(*(int(time * RATE / CHORD_HOP) for time in (group[0]["start"], group[-1]["end"])))
        if part.stop <= part.start:
            continue
        full, low = whole[:, part].mean(1), bass[:, part].mean(1)
        full, low = full / full.sum(), low / low.sum()
        fits = {chord: full[tones(chord)].sum() + BASS_WEIGHT * low[tones(chord)[0]] for chord in chords}
        best, second = sorted(fits, key=fits.get, reverse=True)[:2]
        if group[0]["line"] != line:
            line = group[0]["line"]
            print(f"Line {line}")
        words = " ".join(note["word"] for note in group)
        print(f"  {group[0]['id']:>6} {words:<28} {best:<4} ahead of {second} by {fits[best] - fits[second]:.2f}")


if __name__ == "__main__":
    if len(sys.argv) < 4:
        raise SystemExit("Name at least two chords.")
    main(Path(sys.argv[1]), sys.argv[2:])
