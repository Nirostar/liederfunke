"""Draw the sound of the voices with the measured pitch, and the written notes once they are aligned:
plot.py <work folder> <from second> <to second> <picture.png>"""
import sys
from pathlib import Path

import librosa
import matplotlib
import numpy as np

from common import HOP, RATE, measured_pitch, name, read_json

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402

work, start, end, picture = Path(sys.argv[1]), float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
time, pitch, _ = measured_pitch(work)
low = int(np.nanpercentile(pitch, 1)) - 3
high = int(np.nanpercentile(pitch, 99)) + 4
sound, _ = librosa.load(work / "vocals.wav", sr=RATE, offset=start, duration=end - start)
tones = librosa.amplitude_to_db(
    np.abs(
        librosa.cqt(
            sound,
            sr=RATE,
            hop_length=HOP,
            fmin=librosa.midi_to_hz(low),
            n_bins=3 * (high - low),
            bins_per_octave=36,
        )
    ),
    ref=np.max,
)
figure, axes = plt.subplots(figsize=(20, 10))
extent = [start, end, low - 1 / 6, high - 1 / 6]
axes.imshow(tones, origin="lower", aspect="auto", extent=extent, cmap="magma", vmin=-45)
shown = (time >= start) & (time < end)
axes.plot(time[shown], pitch[shown], "c.", ms=3)
for note in read_json(work / "aligned.json", []):
    if start <= note["start"] < end:
        axes.hlines(note["sounding"], note["start"], note["end"], colors="lime", lw=2)
        axes.text(note["start"], note["sounding"] + 0.4, f"{note['id']} {note['word']}", color="white")
axes.set_yticks(range(low, high), [name(step) for step in range(low, high)])
axes.set_xticks(np.arange(np.ceil(start), end))
axes.set_xlim(start, end)
axes.set_ylim(low - 0.2, high - 0.2)
axes.grid(alpha=0.35)
plt.tight_layout()
plt.savefig(picture, dpi=75)
