## ADDED Requirements

### Requirement: Position in the song
The app SHALL show the position within the current verse and within the whole song, and SHALL let the person move both. The whole song SHALL include the refrain after the last verse. A song with a single part SHALL show only one position.

#### Scenario: Middle of a song
- **WHEN** the second of three verses is half over
- **THEN** the position in the verse and the position in the song are both at the middle

#### Scenario: Moving to another verse
- **WHEN** a person moves the position in the song into another verse during playback
- **THEN** that verse is played from there

#### Scenario: Song with one verse
- **WHEN** a song has one verse and no refrain after it
- **THEN** only one position is shown
