---
name: transcribe-song
description: Turns sheet music from a scan, photo, PDF, MIDI or LilyPond file into an ABC song file for Liederfunke, with chords and all verses, and checks it note by note against the source. Use when asked to transcribe, copy, add or import a song, or to correct a song after its sheet.
---

# Transcribe a song

The result is one `.abc` file that says what the source says. Reading music from a picture goes wrong in small places, so the work is not done when the file looks plausible, but when a second reading of the picture agrees with it.

The README describes the song format (header, repeats, `% pass:`, `% prelude:`). Read its section on songs first, and one file in `songs/` as an example.

## 1. Settle source and folder

- Notes, chords and words come from a source: the user's sheet, or a free edition such as Mutopia. Never fill a gap from memory. If there is no source, ask for a scan.
- Only songs whose melody, words **and** arrangement are in the public domain may go into `songs/`. Check the years of death of the authors, and look for a copyright line on the sheet: a new edition of an old song can be protected, also if it says "free for non-commercial use". Every other song goes into a private folder that the user names, and never into this repository, a pull request or a test.
- The file name is the title in lower case with hyphens, `ue` for `ü` and `ss` for `ß`: `suesser-die-glocken.abc`.
- Search the target folder for the title first. If the song exists, say what differs instead of replacing it.

## 2. Make the source readable

Work on copies in a temporary folder. Look at the whole page once to find the staves. For reading, a whole page is too small to read: notes end up a line or space off. Cut it into pieces of **one staff with its chords and words**, each at least 1600 pixels wide, and look at every piece on its own. The numbers below are an example; measure them on your page.

```sh
# PDF to pictures, then one staff: width x height + left + top
python -I -c "import pymupdf,sys; [p.get_pixmap(dpi=300).save(f'page{i}.png') for i,p in enumerate(pymupdf.open(sys.argv[1]))]" scan.pdf
magick page0.png -crop 2300x420+60+500 +repage -resize 1800x staff1.png
```

Cut out small or doubtful places again, larger: handwriting, accidentals, dots, the words of later verses. MIDI and LilyPond sources are read as text instead, but rhythm in a played MIDI is not exact.

## 3. Read before writing

Note these for the whole song first:

- Clef, key signature (count the sharps or flats) and metre
- A printed intro ("Vorspiel", "Einspiel")
- Pickup, repeats, first and second endings, "D.C.", "Fine", ties across bar lines
- How many verses there are, and whether some stand below the music
- Handwriting. It is how the user sings the song, so it wins over the print. Report it

Then write down every staff, bar by bar: pitch, length, chord, syllables. Get a pitch from its line or space, and check it with the step from the note before.

## 4. Write the ABC

**Header:** every field that `songs/` files have, even where the app has a default. `Q:` and `% category:` are often not on the sheet: use the categories that the folder already has, or those in `songs/` if it is empty, and mark a tempo of your own as an estimate in your report. For "Trad." and for unknown authors, use the word that the other songs in the folder use, or `traditional` in an empty folder, for `C:` and `% words:` alike. If you look up an author, name the place where you found it in your report.

**Prelude:** a printed intro becomes `% prelude:` with its notes. If it has only chords or a strumming rhythm, write the chords over rests and invent no melody: `% prelude: "D"z3 "G"z3 | "A7"z3 "D"z3 |`. Without a printed intro, write `LAST_LINE`. `show-song` does not show the prelude.

**Lines:** one line per phrase, not per bar or per staff of the sheet. As a rule, this is one line of the poem, mostly two to four bars. If both two and four are possible, take two, because phones are narrow. Its pickup starts the next line, even if that splits a bar. Write notes that share a beam without spaces: `F>FF FEF`. No word may continue on the next line.

**Chords:** in English, over the note where they change. German sheets write `H` for `B`, `B` for `Bb` and small letters for minor: `h` is `Bm`. Keep chords in brackets, such as `"(E7)"`, if the sheet has them.

**Words:** under the notes for all verses, `w:1.~Stil-le`, also if the sheet prints later verses as a block. Only verses that are clearly too many go to `W:`.

| Write | For |
| --- | --- |
| `-` | The next syllable of a word |
| `_` | The syllable is held for one more note: slurs, ties, and a printed line after the syllable |
| `klin-_gen` | A syllable held inside a word. The hyphen comes first: `klin_-gen` moves the words |
| `~` between words | Two words on one note |
| `~` on its own | A note without words. Not `*`, because abcjs counts rests for it |

- A tied note counts as a note of its own. Without `_`, all later syllables of the line move. At the end of a line it changes nothing, so write it where the sheet prints a line.
- Sheets often hold a syllable without drawing a slur, or for one verse only. Count notes and syllables in every bar for every verse. If there are fewer syllables, look which note each of them stands below: the one before the gap is held.
- Keep spelling and dialect of the source. Split words where the sheet does.

**Repeats:** a sheet with one verse below the notes often ends with a repeat sign that only means "next verse". Leave it out, because the app plays all verses by itself.

## 5. Check it

Do all of it, every time. On Windows, set `PLAYWRIGHT_CHANNEL=msedge` to use an installed browser.

```sh
npm run show-song -- <song.abc> <picture.png>
npm run check-songs -- <folder with the song>
```

1. **Bars.** `show-song` lists every bar with its length. Only pickups, and the bars that a pickup or line break divides, may be marked as not full. The two parts must add up.
2. **Second reading.** Look at each piece of the scan again and name its notes, chords and syllables without looking at your ABC. If you can start a subagent, give it only the pieces and let it name them, because you remember what you wrote. Then compare them with the list from `show-song`. This finds the mistakes that the other checks cannot: a full bar with a wrong pitch is still a full bar.
3. **Picture.** Put the drawing next to the scan. Compare the shape of the melody, the chords above the right notes, and every syllable of every verse below its note.
4. **Song check.** `check-songs` must report nothing for the song. Fix the cause and never the check.
5. **Music.** A pitch outside the key without an accidental, a leap that a similar phrase does not have, or a chord without any note of the melody is a reason to look at the scan again. It is not a reason to change the note: if the scan says so, it stays, and you report it.

If you changed anything, run both commands again and repeat the second reading and the picture for the changed lines.

## 6. Report

Say briefly, naming bar or verse:

- What is not from the source: tempo, category, added chords, authors you looked up
- Where the source was hard to read, and what you chose
- Handwriting you adopted, and where the source differs from a version that the user has
- The copyright line of the sheet, if there is one
- That nobody has listened to it yet. Ask the user to play it once in the app

Do not write such a list into a repository. Commit only if asked, for songs in `songs/` as `feat: Add "<title>"`.
