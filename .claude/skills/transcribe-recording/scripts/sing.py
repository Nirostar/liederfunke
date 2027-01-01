"""Let a synthetic voice sing the written notes in the rhythm of the recording: sing.py <work folder>
Writes check.mp3 with the recording on the left and the written notes on the right."""
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import librosa
import numpy as np
import soundfile
from scipy.ndimage import gaussian_filter1d

from common import RATE, read_json

# Centre, width and strength of the resonances of a sung "ah"
FORMANTS = ((600, 130, 1), (1040, 150, 0.55), (2250, 220, 0.16), (2750, 250, 0.12))
# Detuning in semitones, vibrato in hertz and phase of each singer
SINGERS = ((0, 5.1, 0), (0.06, 4.7, 2), (-0.06, 5.4, 4))
LOUDNESS = 0.13
OTHER_EAR = 0.1


def sing(pitch, singer):
    detuned, vibrato, phase = singer
    time = np.arange(len(pitch)) / RATE
    wobble = 0.18 * np.sin(2 * np.pi * vibrato * time + phase)
    hertz = 440 * 2 ** ((pitch + detuned + wobble - 69) / 12)
    angle = np.mod(2 * np.pi * np.cumsum(hertz) / RATE, 2 * np.pi).astype(np.float32)
    hertz = hertz.astype(np.float32)
    voice = np.zeros(len(pitch), np.float32)
    for k in range(1, 40):
        tone = hertz * k
        strength = 0.12 / k + sum(a * np.exp(-0.5 * ((tone - c) / w) ** 2) for c, w, a in FORMANTS)
        voice += strength * k**-0.35 * np.sin(angle * k + np.float32(k * phase % (2 * np.pi))) * (tone < 9000)
    return voice


def main(work):
    recording, _ = librosa.load(work / "recording.wav", sr=RATE)
    pitch, volume = np.full(len(recording), np.nan), np.zeros(len(recording))
    for note in read_json(work / "aligned.json"):
        first, after = int(note["start"] * RATE), min(len(recording), int(note["end"] * RATE))
        pitch[first:after], volume[first:after] = note["sounding"], 1
        # a short dip, so that repeated notes can be counted
        volume[max(first, after - int(0.035 * RATE)) : after] = 0.25
    sung = np.flatnonzero(~np.isnan(pitch))
    nearest = np.clip(np.searchsorted(sung, np.arange(len(pitch))), 0, len(sung) - 1)
    pitch = gaussian_filter1d(pitch[sung[nearest]], 0.018 * RATE)
    volume = gaussian_filter1d(volume, 0.012 * RATE)
    with ThreadPoolExecutor(len(SINGERS)) as pool:
        voice = sum(pool.map(lambda singer: sing(pitch, singer), SINGERS)) * volume
    voice *= LOUDNESS / np.sqrt(np.mean(voice[volume > 0.5] ** 2))
    recording *= LOUDNESS / np.sqrt(np.mean(recording**2))
    both = np.stack([recording + OTHER_EAR * voice, voice + OTHER_EAR * recording], 1)
    both *= 0.9 / np.abs(both).max()
    mixed = work / "check.wav"
    soundfile.write(mixed, both, RATE)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mixed, "-b:a", "192k", work / "check.mp3"], check=True)
    mixed.unlink()
    print(f"Wrote {work / 'check.mp3'}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
