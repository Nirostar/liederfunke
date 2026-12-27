# Design

## Decisions

**Passes come from the notation.** Repeat signs divide a tune into sections. Each note knows its section and the passes in which it is played: a note before the endings in all, a note in ending 2 only in the second. The player counts how often a note has sounded and looks up the pass.

**Which verse and pass a `w:` line belongs to**, within a repeated line of notes:

1. With a comment `% pass: 2` before a line, that line is the second pass of the verse before it, or of the verse whose number it carries. The other lines are the verses. A comment on its own line keeps the file valid for other ABC tools.
2. With verse numbers, a number starts a verse and the following lines without a number are its next passes. `1-4.` counts for each of these verses.
3. Without numbers, a single line belongs to everything. As many lines as verses means one line per verse. Otherwise the lines are the passes, verse by verse.
4. If a verse has fewer lines than passes, its last line is sung again.

Outside of repeats nothing changes: the lines are the verses in order.

The third rule can guess wrong when a song has several verses. The check then asks for numbers or the comment.

**Not covered:** a verse that skips a pass, as in "Rudolph", and jumps such as `D.C. al Fine`. The notation does not say them in a way that abcjs plays, so these are written out.

**The check uses the same code as the app.** Node runs the TypeScript file directly, which works as long as the file imports only types.
