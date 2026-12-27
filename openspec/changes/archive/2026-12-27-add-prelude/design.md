# Design

## Context

The player prepares one sound for the tune and starts it again for each verse. A prelude as a normal line of the tune would be repeated with every verse and would appear in both views.

The last line was cut out of the five example songs and given to abcjs as a tune of its own. It parses without warnings and has melody and chords in every song.

| Song                       | Last line  | Last four bars |
| -------------------------- | ---------- | -------------- |
| Es ist ein Ros entsprungen | 5 seconds  | 7 seconds      |
| Ihr Kinderlein kommet      | 6 seconds  | 6 seconds      |
| Jingle Bells               | 7 seconds  | 6 seconds      |
| O Tannenbaum               | 5 seconds  | 9 seconds      |
| Stille Nacht               | 7 seconds  | 13 seconds     |

## Goals / Non-Goals

**Goals:**
- A useful prelude for every song without any work on its file.
- One readable source file per song, which other ABC tools still understand.

**Non-Goals:**
- Arranging preludes automatically.

## Decisions

**The last line is the default, not a number of bars.** Lines are phrases in our songs. Four bars would start within a phrase in "Es ist ein Ros entsprungen" and last 13 seconds in "Stille Nacht". A song file can still ask for them. The last line also leads back to the key note, while the first line sounds as if the song had already begun.

**What ABC has no standard field for is a comment, `% key: value`.** Standard fields come first: `T:`, `C:`, `Q:`. `% words:` and `% language:` already follow this rule, and later metadata will too. Comments are left out of display and playback, so the character positions that connect both do not change. The price is that other ABC tools ignore them.

**`% prelude:` accepts a keyword or notes.**

| Value                     | Prelude                                                          |
| ------------------------- | ---------------------------------------------------------------- |
| not given, or `LAST_LINE` | The last line with melody and chords                             |
| `LAST_4_BARS`             | The last four bars with melody and chords                        |
| `"A"E>F E C3\|"E"B2 B G3` | These notes. Several `% prelude:` lines are joined               |
| `NONE`                    | None                                                             |

The default is only for files from elsewhere. Files that we or the app write always state the value, so a later change of the default does not change them.

The number of bars can be chosen. Bars are counted back from the end between bar lines. An incomplete last bar counts as one, because the pickup of the first verse completes it. Upper and lower case do not matter, and spaces can replace underscores, so `last 4 bars` works too. Keywords are compared before the value is read as notes, because ABC would also find notes in a word such as "last".

A part marked with `P:` was rejected: other tools would play it, but the app would have to cut it out of the tune in every place that reads the music.

**The prelude is a small tune of its own.** It consists of the header fields `M:`, `L:`, `Q:` and `K:` and the chosen notes. The player prepares it together with the song, so there is no pause for loading between them. The end of the prelude starts the first verse in the same way as the end of a verse starts the next.

**Repeat signs and endings are removed from the last line and the last bars.** They have no counterpart within the prelude, and `:|` would play it twice.

**The melody setting also applies to the prelude.** Whoever turns the melody off expects not to hear it.

**The prelude does not count as a position.** The slider stays at the start, because it shows the position in the verse.

## Risks / Trade-offs

- [Key, meter or tempo change within a song] → The prelude takes them from the parsed last line where abcjs provides them, not only from the header.
- [Songs of other people do not end with a whole bar] → The first verse then enters a little early or late, as further verses do today. The README explains the rule.
- [A song's own prelude contains a mistake] → The content test parses preludes. In the app, a prelude that cannot be read is replaced by the last line.
- [Twice the preparation on a slow phone] → The samples are shared. Measured with a processor slowed down four times, the prelude added less than 0.1 seconds.
