"""Find out when each written note is really sung: align.py <song.abc> <work folder> [<verse>]"""
import json
import sys
from pathlib import Path

import numpy as np

from common import Timing, measured_pitch, octave_free, written_notes

FRAMES = 4
WINDOW = 0.75
WRONG_PITCH = 2.5
NO_PITCH = 1.1


def find_starts(notes, timing, time, pitch, loudness):
    """Viterbi search for the starts that fit the pitch, the dips in loudness and the written lengths."""
    size = len(time) // FRAMES
    grid = time[: size * FRAMES : FRAMES]
    step = grid[1] - grid[0]
    frames = pitch[: size * FRAMES].reshape(size, FRAMES)
    level = np.log(loudness[: size * FRAMES].reshape(size, FRAMES).mean(1) + 1e-4)
    dips = np.zeros(size)
    for k in range(6, size - 6):
        around = min(level[k - 6 : k].max(), level[k : k + 6].max())
        dips[k] = np.clip(around - level[k - 2 : k + 2].min(), 0, 1)

    def misfit(midi):
        distance = np.minimum(np.abs(octave_free(frames - midi)), WRONG_PITCH)
        return np.where(np.isnan(distance), NO_PITCH, distance).mean(1)

    expected, _ = timing.expected(notes)
    misfits = {midi: np.r_[0, np.cumsum(misfit(midi))] for midi in {n["pitch"] for n in notes}}
    previous, paths = None, []
    for k, note in enumerate(notes):
        around = timing.exact.get(k, expected[k])
        reach = step if k in timing.exact else WINDOW
        low, high = np.searchsorted(grid, [around - reach, around + reach])
        high = max(high, low + 1)
        spots = np.arange(low, min(high, size))
        if not len(spots):
            raise SystemExit(f"Note {note['id']} would start after the end of the recording.")
        cost = 0.5 * np.abs(grid[spots] - around) / 0.3 - 1.2 * dips[spots]
        origin = np.zeros(len(spots), int)
        if previous is not None:
            before, total = previous
            sums = misfits[notes[k - 1]["pitch"]]
            length = (spots[:, None] - before[None, :]) * step
            usual = max(expected[k] - expected[k - 1], 0.1)
            change = (
                total[None, :]
                + np.minimum(sums[spots][:, None] - sums[before][None, :], 60)
                + 0.6 * np.abs(np.log(np.maximum(length, step) / usual))
            )
            change[length < 2.5 * step] = np.inf
            origin = change.argmin(1)
            cost = cost + change.min(1)
            if not np.isfinite(cost).any():
                raise SystemExit(f"There is no room for note {note['id']}. Check timing.json.")
        previous = (spots, cost)
        paths.append((spots, origin))

    choice = int(previous[1].argmin())
    starts = []
    for spots, origin in reversed(paths):
        starts.append(grid[spots[choice]])
        choice = origin[choice]
    starts = np.array(starts[::-1])
    for k, exact in timing.exact.items():
        starts[k] = exact
    late = np.flatnonzero(np.diff(starts) <= 0)
    if len(late):
        raise SystemExit(f"Note {notes[late[0] + 1]['id']} starts before the one in front of it.")
    return starts


def main(song, work, verse=1):
    work = Path(work)
    notes = written_notes(song, verse)
    timing = Timing(work, notes)
    time, pitch, loudness = measured_pitch(work)
    starts = find_starts(notes, timing, time, pitch, loudness)
    expected, pace = timing.expected(notes)

    written = np.array([note["pitch"] for note in notes])
    heard = np.full(len(notes), np.nan)
    for k, note in enumerate(notes):
        following = starts[k + 1] if k + 1 < len(notes) else starts[k] + note["length"] * pace[k]
        end = timing.ends.get(k, following)
        inside = (time >= starts[k]) & (time < end) & ~np.isnan(pitch)
        if inside.any():
            heard[k] = np.median(pitch[inside])
            fits = np.abs(octave_free(pitch[inside] - note["pitch"])) < 0.8
            note["fit"] = round(float(fits.mean()), 2)
        else:
            note["fit"] = None
        note["start"], note["end"] = round(float(starts[k]), 2), round(float(end), 2)
        note["expected"], note["pace"] = round(float(expected[k]), 2), round(float(pace[k]), 4)

    octaves = int(12 * np.round(np.nanmedian(heard - written) / 12))
    for note in notes:
        note["sounding"] = note["pitch"] + octaves
    (work / "aligned.json").write_text(json.dumps(notes, ensure_ascii=False), encoding="utf-8")

    fits = np.array([note["fit"] for note in notes if note["fit"] is not None])
    print(f"{len(notes)} notes, sung {octaves:+d} semitones from the written octave")
    print(f"On pitch: {fits.mean():.0%} of the time, {np.sum(fits < 0.5)} notes less than half of it")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 1)
