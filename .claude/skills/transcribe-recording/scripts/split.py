"""Separate the voices from the instruments: split.py <recording> <work folder>"""
import subprocess
import sys
from pathlib import Path

recording, work = Path(sys.argv[1]), Path(sys.argv[2])
work.mkdir(parents=True, exist_ok=True)


def ffmpeg(*arguments):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, arguments)], check=True)


source = work / "recording.wav"
ffmpeg("-i", recording, "-ar", 44100, "-ac", 2, source)
subprocess.run(
    [sys.executable, "-m", "demucs", "--two-stems", "vocals", "-o", str(work / "demucs"), str(source)],
    check=True,
)
stems = work / "demucs" / "htdemucs" / "recording"
(stems / "vocals.wav").replace(work / "vocals.wav")
(stems / "no_vocals.wav").replace(work / "accompaniment.wav")
for folder in (stems, stems.parent, stems.parent.parent):
    folder.rmdir()
for part in ("recording", "vocals", "accompaniment"):
    ffmpeg("-i", work / f"{part}.wav", "-b:a", "192k", work / f"{part}.mp3")
print(f"Listen to vocals.mp3 and accompaniment.mp3 in {work}")
