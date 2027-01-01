---
name: transcribe-recording
description: Turns a recording of a song (MP3, WAV and the like) into an ABC song file. Splits voices and instruments, measures the sung pitch, aligns the written notes with the singing, and lets the user mark odd places on a local page while listening. Use when asked to transcribe a song from audio, to split a recording into vocals and accompaniment, or to check a song file against a recording.
---

# Transcribe a recording

The result is one `.abc` file that says what is sung. Measuring gets most pitches right and many rhythms nearly right, so the work is done when **the user has listened** and has nothing left to mark. Plan for several rounds, and make each of them quick.

Read the skill [transcribe-song](../transcribe-song/SKILL.md) first. Its rules for the song folder, rights, ABC, words and commits apply here too. If the user also has a sheet, the sheet is a second opinion: where it contradicts the recording, measure.

**Rights:** recordings and most lyrics are protected. The recording, its parts, the words and the ABC stay in the user's own folders and never enter this project, its tests or its issues. Take the words from the user or from a text in the public domain, not from a website or from memory. Without words, deliver the notes and say how many syllables each line has.

## 1. Set up

Work in a folder that git ignores, such as `local/<song>/`, called `<work>` below. `<scripts>` is the `scripts/` folder of this skill. Node finds its packages after `npm ci` in this project, and `ffmpeg` must be installed. The Python packages take about 2 GB, so keep the environment for the next song:

```sh
uv venv --python 3.12 local/transcribe-venv
uv pip install --python local/transcribe-venv -r <scripts>/requirements.txt
```

`python` below is the one of this environment.

```sh
python <scripts>/split.py <recording> <work>   # vocals.mp3, accompaniment.mp3 and the recording itself
python <scripts>/pitch.py <work>               # pitch.npz, the sung pitch over time
```

Splitting takes a few minutes, and the first time it downloads a model. Run it in the background. Give the user `vocals.mp3` and `accompaniment.mp3` right away: hearing them is fun, and they tell you about choirs, second voices and long breaks.

## 2. Read the song

```sh
python <scripts>/pitch.py <work> 27 51             # list of the sung notes between two times
python <scripts>/plot.py <work> 27 51 <picture.png>   # the same as a picture, about 20 seconds each
```

Settle these for the whole song before you write notes:

- **Form:** which lines share a melody, where the metre or tempo changes, where the instruments play alone. Parallel lines are your best check: a difference between them is either real or your mistake.
- **Key:** from the notes used and from the last one. Men sing an octave below the usual notation, so write them an octave higher.
- **Metre and tempo:** from the distance of stressed syllables over several lines, not from single notes. Prefer **one metre throughout**. If line ends are held longer than a bar of 4/4, try 2/4 before you mix in 6/4. Ask the user if you are unsure, and say what each choice costs.

Then write the song file. Write the simplest rhythm that explains the singing: a singer who is a little early or late is not a new rhythm. Leave out slides and ornaments. If the recording has several verses with the same tune, align the clearest one and use the others for doubtful places.

## 3. Align the notes with the singing

Singers push and pull, so an even beat drifts away from them, and everything then sounds wrong to the user. Tell the scripts roughly where lines start, in `<work>/timing.json`:

```json
{
  "about": { "1": 28.1, "3": 38.7, "5": 50.2 },
  "exact": { "4.1": 43.83 },
  "ends": { "16": 123.6 }
}
```

`about` is the first note of a line, right to about half a second, for every second line or so, for the first and the last line, and after every break or change of tempo. `ends` closes a line before a break, and the last line. `exact` overrides single notes as `line.note`, where notes joined by ties count once.

```sh
python <scripts>/align.py <song.abc> <work>    # aligned.json, needed by everything below
python <scripts>/compare.py <work>             # places that deserve a look
python <scripts>/compare.py <work> 3 4         # written and sung length of all notes of these lines
python <scripts>/chords.py <work> C Dm Em F G Am   # which chord of the key fits
```

If whole lines are off pitch, an entry in `about` is wrong or the lines are. Add entries before you change notes. Run `align.py` again after every change to the song or to `timing.json`. Chords are estimates: prefer those that contain the melody note and that parallel lines agree on.

**Know what the pitch cannot tell.** It shows the start of a syllable only if the tone changes. Look at the sound itself in these cases:

- two syllables on the same note
- a syllable that starts too low and slides up: the vowel starts before the pitch is right
- a closing consonant that is hummed (`m`, `n`, `l`) on the next note, which still belongs to the first syllable
- choirs, where the measured pitch jumps to another voice or octave

```sh
python <scripts>/syllables.py <work> 168.6 170.5
```

`p`, `t` and `k` are a short drop in all columns. `s`, `sh` and `z` are loud in `hiss` while the others drop. `m` and `n` keep the `hum` but lose `vowel`. A `change` without any consonant is often just another vowel. Enter the start of the vowel as `exact`.

## 4. Let the user listen

```sh
python <scripts>/sing.py <work>                           # check.mp3: recording left, your notes right
node <scripts>/review.mjs <song.abc> <work> [<port>]      # the marking page, keep it running
```

Before you hand it over, run both checks of `transcribe-song` (`npm run check-songs`, `npm run show-song`) and open the page yourself once. Then tell the user the address and how it works: press play, press **M** or click a note when something sounds odd, Shift-click for a longer section, then press Pitch, Rhythm, Words, Chord or Other. Headphones help. Name the places you are least sure of. Chords can only be heard in the app: serve the song folder with `SONGS_DIR=<folder> npm run serve` after a build.

Marks are saved in `<work>/marks.json`. The user removes them when a place sounds right, so do not clear them.

## 5. Work on the marks

```sh
python <scripts>/compare.py <work> marks
```

For every mark, find out **which of the two is wrong**, and say so:

| Finding | What to do |
| --- | --- |
| The note is written well, but `check.mp3` starts it at the wrong time | Add `exact`, leave the song alone |
| The singing differs by half a beat or more, or parallel lines show the same difference | Correct the rhythm |
| The singers are a little early or late, or slow down freely | Leave it, and explain it. A slower tempo is possible: `[Q:1/4=75]` at the start of a bar |
| The sound is unclear | Say that, and choose what the parallel line has |

- The user's ear is usually right that something is off, and not always about what. Measure before you answer, also when they only ask.
- When you find one mistake, look for the same one in the parallel lines and with `compare.py`, and correct them together.
- If the user prefers a simpler version than the recording, write it, and keep it in mind for similar places.

After each round, in this order: song file, `align.py`, `compare.py`, `sing.py`, `check-songs`, `show-song`. The page shows the new state after a reload, and marks keep their place in the recording.

## 6. Report

Add to the report of `transcribe-song`, briefly:

- What was wrong, the notes or the check audio, for each mark
- What is estimated: chords, tempo, unclear places in the choir
- What is simplified: slides, free pauses, shortened breaks
- That nobody has heard the newest version yet, until the user says so
