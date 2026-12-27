# Spec Delta

## ADDED Requirements

### Requirement: Choice of instruments
The app SHALL let the person choose the instrument of the melody and the instrument of the chords separately, and SHALL remember the choice for all songs.

#### Scenario: First use
- **WHEN** a person has not chosen any instrument
- **THEN** the melody is played by the piano and the chords by the guitar

#### Scenario: Changing an instrument during playback
- **WHEN** a person chooses another instrument for the melody during playback
- **THEN** playback continues from the same position with the new instrument, and the chords sound as before

#### Scenario: Without a network
- **WHEN** the app is complete offline and a person chooses an instrument that was never used
- **THEN** it plays without a network

### Requirement: Volume of melody and chords
The app SHALL let the person adjust the volume of the melody and of the chords separately. Every instrument SHALL have a standard volume at which melody and chords are balanced.

#### Scenario: Louder chords
- **WHEN** a person raises the volume of the chords
- **THEN** the chords and their bass notes become louder and the melody stays as it was

### Requirement: Chord pattern
The app SHALL let the person choose whether chords are played with bass and chord in turn, strummed on every beat, or plucked note by note.

#### Scenario: Plucked chords
- **WHEN** a person chooses plucked chords for a song in 6/8 time
- **THEN** each half of the bar starts with a bass note, followed by single notes of the chord

#### Scenario: Meter without a pattern
- **WHEN** a song has a meter for which the chosen pattern is not defined
- **THEN** the song is played with bass and chord in turn

### Requirement: Return to the standard sound
The app SHALL offer one action that restores the standard instruments, volumes and chord pattern.

#### Scenario: After trying out sounds
- **WHEN** a person restores the standard sound
- **THEN** the song sounds as it did on the first use
