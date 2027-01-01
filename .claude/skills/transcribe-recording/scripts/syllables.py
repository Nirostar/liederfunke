"""Consonants and changes of vowel, for places where the pitch does not tell where a syllable starts:
syllables.py <work folder> <from second> <to second>"""
import sys
from pathlib import Path

import librosa
import numpy as np

from common import measured_pitch, name

STEP = 0.01
BANDS = {"hum": (80, 400), "vowel": (400, 1200), "bright": (1200, 3500), "hiss": (3500, 10000)}
CLEAR_CHANGE = 22


def changes(sound, rate):
    """How much the colour of the voice changes at every hundredth of a second."""
    hop = round(rate * STEP)
    mel = librosa.feature.melspectrogram(y=sound, sr=rate, n_fft=1024, hop_length=hop, n_mels=40, fmax=10000)
    colour = librosa.feature.mfcc(S=librosa.power_to_db(mel + 1e-4), n_mfcc=13)[1:]
    sums = np.cumsum(np.pad(colour, ((0, 0), (1, 0))), axis=1)
    means = (sums[:, 6:] - sums[:, :-6]) / 6
    result = np.zeros(colour.shape[1])
    result[6:-5] = np.linalg.norm(means[:, 6:] - means[:, :-6], axis=0)
    return result


def clear_changes(strength, start, end, count=4):
    """The strongest changes between two times, as (time, strength)."""
    spots = range(max(5, round(start / STEP)), min(len(strength) - 6, round(end / STEP)))
    peaks = [k for k in spots if strength[k] > CLEAR_CHANGE and strength[k] == strength[k - 5 : k + 6].max()]
    return [(k * STEP, strength[k]) for k in sorted(peaks, key=lambda k: -strength[k])[:count]]


def main(work, start, end):
    work = Path(work)
    sound, rate = librosa.load(work / "vocals.wav", sr=44100, offset=start, duration=end - start)
    hop = round(rate * STEP)
    spectrum = np.abs(librosa.stft(sound, n_fft=1024, hop_length=hop))
    hertz = librosa.fft_frequencies(sr=rate, n_fft=1024)
    bands = [
        20 * np.log10(spectrum[(hertz >= low) & (hertz < high)].mean(0) + 1e-5)
        for low, high in BANDS.values()
    ]
    found = clear_changes(changes(sound, rate), 0, end - start, 99)
    time, pitch, _ = measured_pitch(work)
    print("  time  pitch" + "".join(f"{band:>8}" for band in BANDS))
    for k in range(0, len(bands[0]) - 3, 4):
        now = start + k * STEP
        inside = pitch[(time >= now) & (time < now + 4 * STEP)]
        clear = inside[~np.isnan(inside)]
        tone = name(np.median(clear)) if len(clear) else "-"
        remark = "".join(f"  <- change at {start + at:.2f}" for at, _ in found if now <= start + at < now + 4 * STEP)
        print(f"{now:6.2f} {tone:>6}" + "".join(f"{band[k:k + 4].mean():8.0f}" for band in bands) + remark)


if __name__ == "__main__":
    main(sys.argv[1], float(sys.argv[2]), float(sys.argv[3]))
