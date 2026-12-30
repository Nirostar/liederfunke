"""Create the piano and guitar samples in web/public/soundfont from a General MIDI sound font.

  python tools/soundfont_samples.py midi build/
  fluidsynth -ni -g 0.8 -r 44100 -F build/<instrument>.wav FluidR3_GM.sf2 build/<instrument>.mid
  python tools/soundfont_samples.py split build/ web/public/soundfont/
"""
import struct
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

NOTE_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]
INSTRUMENTS = {
    "acoustic_grand_piano": (0, range(36, 97)),
    "acoustic_guitar_nylon": (24, range(21, 82)),
}
SLOT_SECONDS = 5
SAMPLE_SECONDS = 3.5
TICKS_PER_SECOND = 960  # 480 ticks per beat at 120 bpm


def variable_length(value):
    encoded = [value & 0x7F]
    while value := value >> 7:
        encoded.insert(0, value & 0x7F | 0x80)
    return bytes(encoded)


def write_midi(path, program, pitches):
    held = int(SAMPLE_SECONDS * TICKS_PER_SECOND)
    pause = SLOT_SECONDS * TICKS_PER_SECOND - held
    track = bytes([0, 0xC0, program])
    delay = 0
    for pitch in pitches:
        track += variable_length(delay) + bytes([0x90, pitch, 100])
        track += variable_length(held) + bytes([0x80, pitch, 0])
        delay = pause
    track += variable_length(pause) + b"\xff\x2f\x00"
    path.write_bytes(b"MThd" + struct.pack(">IHHH", 6, 0, 1, 480) + b"MTrk" + struct.pack(">I", len(track)) + track)


def cut_sample(wav, target, start):
    fade = f"afade=t=out:st={SAMPLE_SECONDS - 0.5}:d=0.5"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-t", str(SAMPLE_SECONDS), "-i", wav,
         "-ac", "1", "-af", fade, "-b:a", "56k", target], check=True)


def main(command, source, target=None):
    source = Path(source)
    source.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor() as pool:
        for name, (program, pitches) in INSTRUMENTS.items():
            if command == "midi":
                write_midi(source / f"{name}.mid", program, pitches)
                continue
            folder = Path(target) / f"{name}-mp3"
            folder.mkdir(parents=True, exist_ok=True)
            for slot, pitch in enumerate(pitches):
                note = f"{NOTE_NAMES[pitch % 12]}{pitch // 12 - 1}"
                pool.submit(cut_sample, source / f"{name}.wav", folder / f"{note}.mp3", slot * SLOT_SECONDS)


if __name__ == "__main__":
    main(*sys.argv[1:])
