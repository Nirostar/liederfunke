# Design

- **Length of the song:** all verses take the same time, because they use the same notes. Only the refrain after the last verse differs, so its length relative to a verse is all the bar needs. It does not depend on key or tempo.
- **Prelude:** it is not part of the bar. Both bars wait at the beginning, as the bar of the verse already does.
- **Calculation:** two pure functions in `moment.ts` convert between a place and a position in the song, so sessions are not affected. Moving the bar of the song leads to an ordinary place, which followers already understand.
- **Followers:** they have no bars, because they cannot move the song.
