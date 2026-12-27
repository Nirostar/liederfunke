# Spec Delta

## ADDED Requirements

### Requirement: Prelude
The app SHALL play a prelude before the first verse when a song is played from its beginning. The prelude SHALL be the last line of the song, unless the song file chooses another one. It SHALL use the key, tempo and sound settings of the song.

#### Scenario: Song without its own prelude
- **WHEN** a person plays a song from its beginning
- **THEN** the last line of the song is heard first, and the first verse follows in time without a gap

#### Scenario: Song with its own prelude
- **WHEN** a song file contains the notes of a prelude
- **THEN** that prelude is heard in place of the last line, and neither view shows it as part of the song

#### Scenario: Last bars as prelude

- **WHEN** a song file asks for its last four bars
- **THEN** melody and chords of the last four bars are heard, and an incomplete last bar counts as one of them

#### Scenario: Song without a prelude
- **WHEN** a song file asks for no prelude
- **THEN** the first verse starts immediately

#### Scenario: Prelude that cannot be read
- **WHEN** a song file asks for a prelude that is neither a known value nor valid notes
- **THEN** the last line is heard as prelude

#### Scenario: Further verses
- **WHEN** the first verse ends
- **THEN** the second verse follows without a prelude

#### Scenario: Starting within the song
- **WHEN** a person plays from a later position or a later verse
- **THEN** no prelude is heard

### Requirement: Prelude is recognisable
The app SHALL say that the prelude is being played, and SHALL keep the beginning of the song visible without highlighting notes or words.

#### Scenario: Waiting for the first word
- **WHEN** the prelude is being played
- **THEN** the player shows "Prelude" in place of the verse, and the highlight starts with the first verse

#### Scenario: Pausing during the prelude
- **WHEN** a person pauses during the prelude and plays again
- **THEN** the prelude starts from its beginning

#### Scenario: Skipping the prelude
- **WHEN** a person moves the position or chooses a verse during the prelude
- **THEN** the prelude ends and playback continues at the chosen place

### Requirement: Prelude can be turned off
The app SHALL let the person turn the prelude off and SHALL remember this for all songs. It is on at first.

#### Scenario: Prelude turned off
- **WHEN** the prelude is turned off and a person plays a song
- **THEN** the first verse starts immediately

### Requirement: Verses in time
The example songs SHALL have a whole number of bars from the beginning to the end of a verse, including pickup and last bar.

#### Scenario: Song with a pickup
- **WHEN** a verse of a song with a pickup ends
- **THEN** the pickup of the next verse completes the last bar
