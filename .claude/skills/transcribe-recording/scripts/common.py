"""Shared by the scripts: the folder of one recording, its measured pitch, and the written notes."""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

RATE = 22050
HOP = 256
# Windows consoles cannot print every letter of a song otherwise
sys.stdout.reconfigure(encoding="utf-8")

NAMES = "C Db D Eb E F Gb G Ab A Bb B".split()


def name(midi):
    return f"{NAMES[round(midi) % 12]}{round(midi) // 12 - 1}"


def octave_free(difference):
    """Semitones between two pitches, whatever their octaves."""
    return (difference + 6) % 12 - 6


def read_json(path, default=None):
    path = Path(path)
    if not path.exists() and default is not None:
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def measured_pitch(work):
    """Times, MIDI pitches (NaN without a clear pitch) and loudness of the voice."""
    with np.load(Path(work) / "pitch.npz") as data:
        return data["time"], data["pitch"], data["loudness"]


def written_notes(song, verse=1):
    script = Path(__file__).with_name("notes.mjs")
    result = subprocess.run(
        ["node", str(script), str(song), str(verse)], capture_output=True, encoding="utf-8"
    )
    if result.returncode:
        raise SystemExit(result.stderr)
    return json.loads(result.stdout)


class Timing:
    """
    What timing.json says about the recording, in seconds. Keys are `line` or `line.note`:
    `about` guides the search, `exact` is taken as it is, `ends` closes a line before a pause.
    """

    def __init__(self, work, notes):
        data = read_json(Path(work) / "timing.json")
        index = {note["id"]: k for k, note in enumerate(notes)}
        last = {note["line"]: k for k, note in enumerate(notes)}

        def find(key):
            full = key if "." in key else f"{key}.1"
            if full not in index:
                raise SystemExit(f"timing.json names {key}, which the song does not have.")
            return index[full]

        self.exact = {find(key): time for key, time in data.get("exact", {}).items()}
        self.about = {find(key): time for key, time in data.get("about", {}).items()} | self.exact
        self.ends = {last[int(line)]: time for line, time in data.get("ends", {}).items()}
        if len(self.about) < 2:
            raise SystemExit("timing.json needs the start of at least two lines.")

    def expected(self, notes):
        """Start of every note if the singers kept an even beat between the known places,
        and the seconds that one unit of written time takes there."""
        known = sorted(self.about)
        at = np.array([note["at"] for note in notes])
        starts, pace = np.zeros(len(notes)), np.zeros(len(notes))
        for k, first in enumerate(known):
            following = known[k + 1] if k + 1 < len(known) else None
            if following is not None:
                pause = following - 1 if following - 1 in self.ends else None
                until = self.ends[pause] if pause is not None else self.about[following]
                if pause is not None:
                    length = at[pause] + notes[pause]["length"] - at[first]
                else:
                    length = at[following] - at[first]
                speed = (until - self.about[first]) / length
                if speed <= 0:
                    raise SystemExit(
                        f"timing.json goes back in time after note {notes[first]['id']}."
                    )
            begin = 0 if k == 0 else first
            part = slice(begin, following)
            starts[part] = self.about[first] + (at[part] - at[first]) * speed
            pace[part] = speed
        return starts, pace
