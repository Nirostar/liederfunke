## ADDED Requirements

### Requirement: Return to the refrain
The app SHALL play a song from its beginning to "Fine" once more after the last verse if its notation says "D.C. al Fine", and show that this is the refrain. A prelude that repeats the end of the song SHALL then repeat the end of that refrain.

#### Scenario: End of the last verse
- **WHEN** the last verse of such a song ends
- **THEN** the refrain follows in time, is named in place of the verse, and the music ends at "Fine"

#### Scenario: Between verses
- **WHEN** an earlier verse of such a song ends
- **THEN** the next verse follows, which begins with the refrain, so the refrain is heard once

#### Scenario: Following a leader
- **WHEN** the leader of a session reaches the last refrain
- **THEN** the followers see it at the same place
