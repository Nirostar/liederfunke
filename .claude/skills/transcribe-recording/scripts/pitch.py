"""
Measure the sung pitch: pitch.py <work folder>
List what was measured:  pitch.py <work folder> <from second> <to second>
"""
import os
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import librosa
import numpy as np
from scipy.ndimage import median_filter

from common import HOP, RATE, measured_pitch, name

CHUNK = 30
MARGIN = 1
SHORTEST_NOTE = 0.09
PAUSE = 0.3


def measure(job):
    file, start, end = job
    offset = max(0, start - MARGIN)
    sound, _ = librosa.load(file, sr=RATE, offset=offset, duration=end + MARGIN - offset)
    hertz, _, _ = librosa.pyin(
        sound, fmin=55, fmax=1000, sr=RATE, frame_length=2048, hop_length=HOP, resolution=0.2
    )
    loudness = librosa.feature.rms(y=sound, hop_length=HOP)[0][: len(hertz)]
    time = offset + np.arange(len(hertz)) * HOP / RATE
    inside = (time >= start) & (time < end)
    return time[inside], librosa.hz_to_midi(hertz[inside]), loudness[inside]


def measure_all(work):
    file = work / "vocals.wav"
    length = librosa.get_duration(path=file)
    jobs = [(file, s, min(s + CHUNK, length)) for s in np.arange(0, length, CHUNK)]
    with ProcessPoolExecutor(max(1, min(8, (os.cpu_count() or 2) // 2))) as pool:
        time, pitch, loudness = map(np.concatenate, zip(*pool.map(measure, jobs)))
    np.savez(work / "pitch.npz", time=time, pitch=pitch, loudness=loudness)
    print(f"{length:.0f} seconds, clear pitch in {np.mean(~np.isnan(pitch)):.0%}")


def list_notes(work, start, end):
    time, pitch, loudness = measured_pitch(work)
    quiet = np.isnan(pitch) | (loudness < 0.1 * np.percentile(loudness, 90))
    steps = np.round(median_filter(np.where(quiet, 0, pitch), 9)).astype(int)
    borders = np.r_[0, np.flatnonzero(np.diff(steps)) + 1, len(steps)]
    line = ""
    for first, after in zip(borders, borders[1:]):
        begins, lasts = time[first], (after - first) * HOP / RATE
        if not start <= begins < end or lasts < SHORTEST_NOTE:
            continue
        if steps[first]:
            line += f"  {begins:.2f} {name(steps[first])} ({lasts:.2f})"
        elif lasts > PAUSE and line:
            print(line)
            line = ""
    print(line)


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    if len(sys.argv) == 2:
        measure_all(folder)
    else:
        list_notes(folder, float(sys.argv[2]), float(sys.argv[3]))
