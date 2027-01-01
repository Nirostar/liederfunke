# Design

## Decisions

**The refrain is a tune of its own, as for "D.C. al Fine".** Lines before the segno become comments and notes before it in the same line become spaces. All character positions stay the same, so the views highlight it without further work.

**Verses without words before the segno start there.** The song file needs no new mark for the number of returns. A song without such verses plays the refrain once, with the words of the last verse.

**These verses are parts after the whole verses.** They have the length of the refrain and the numbers that the session protocol already allows.

**Key, metre, note length and tempo may not change before the segno.** The refrain starts with the header of the song, so an earlier change would be lost. The song check names it.

**The last verse and the refrain are separate recordings.** The rest at the end of the verse is heard in full before the refrain starts. Where the verse leads into its own pickup, this rest can be longer than a whole bar needs.

**The player repeats the drawn elements for each pass before abcjs calculates the times.** abcjs expands repeats fully for the sound, but at most once for the highlighting.
