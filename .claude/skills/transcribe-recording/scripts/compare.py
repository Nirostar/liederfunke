"""
Compare the written with the sung rhythm.
Places that deserve a look:      compare.py <work folder>
All notes of some lines:         compare.py <work folder> <line> [<line> ...]
The sections the user marked:    compare.py <work folder> marks
"""
import sys
from pathlib import Path

import librosa

from common import RATE, read_json
from syllables import changes, clear_changes

LONG_PAUSE = 4
ODD_BEATS = 0.3
MISSED_BEATS = 0.5


def sung_beats(note):
    return (note["end"] - note["start"]) / (note["length"] * note["pace"]) * note["beats"]


def show(notes):
    for note in notes:
        fit = "no pitch" if note["fit"] is None else f"{note['fit']:.0%} on pitch"
        print(
            f"  {note['id']:>6} {note['word']:<12} {note['start']:7.2f}  "
            f"written {note['beats']:<5.3g} sung {sung_beats(note):<5.2f} beats  {fit}"
        )


def show_marks(work, notes):
    for mark in read_json(work / "marks.json", []):
        comment = f": {mark['note']}" if mark["note"] else ""
        print(f"{mark['kind']}, {mark['start']:.2f}-{mark['end']:.2f}{comment}")
        inside = [
            k for k, note in enumerate(notes) if note["end"] > mark["start"] + 0.05 and note["start"] < mark["end"] - 0.05
        ]
        if inside:
            show(notes[max(0, inside[0] - 1) : inside[-1] + 2])


def show_odd_places(work, notes):
    sound, _ = librosa.load(work / "vocals.wav", sr=RATE)
    strength = changes(sound, RATE)
    uneven, repeated = [], []
    for before, note, after in zip(notes, notes[1:], notes[2:]):
        if after["start"] - before["start"] > LONG_PAUSE or before["end"] < note["start"]:
            continue
        beat = note["length"] * note["pace"] / note["beats"]
        share = before["length"] / (before["length"] + note["length"])
        even = before["start"] + (after["start"] - before["start"]) * share
        place = f"  {note['id']:>6} {note['word']:<12} starts {note['start']:.2f}"
        if abs(note["start"] - even) > ODD_BEATS * beat:
            uneven.append(f"{place}, evenly {even:.2f}")
        found = clear_changes(strength, before["start"] + 0.12, after["start"] - 0.1, 1)
        if before["pitch"] == note["pitch"] and found:
            (change, _), *_ = found
            if abs(change - note["start"]) > MISSED_BEATS * beat:
                repeated.append(f"{place}, clearest change {change:.2f}")
    print("Far from where the neighbours place it. Singers are not machines, so most are fine:")
    print(*uneven, sep="\n")
    print("Same pitch as the note before, but the voice changes more clearly at another time:")
    print(*repeated, sep="\n")
    print("Less than half of the time on pitch:")
    show([note for note in notes if (note["fit"] or 0) < 0.5])


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    aligned = read_json(folder / "aligned.json")
    if len(sys.argv) == 2:
        show_odd_places(folder, aligned)
    elif sys.argv[2] == "marks":
        show_marks(folder, aligned)
    else:
        lines = {int(line) for line in sys.argv[2:]}
        show([note for note in aligned if note["line"] in lines])
