# Design

## Decisions

**The last refrain is a tune of its own, cut from the ABC text at `!fine!`.** All character positions stay the same, so both views highlight it without further work, and the sound ends exactly at "Fine". Stopping the sound of the whole song instead would let the first note of the verse be heard. The price is a little more memory.

**Its place is the part after the last verse.** In a song with three verses it is part 3, counted from 0. The session protocol already allows this number, and the buttons for the next and previous verse reach it.

**The refrain is sung with the words of the last verse.** A refrain normally has one line of words, which belongs to all verses.

**The jump happens only after the last verse.** Before that, the next verse begins with the refrain anyway.

**Fine includes the note or rest that carries the mark.** A rest can be divided so that the refrain and the pickup of the verse make whole bars, which matters for the prelude. The song check looks at that.
