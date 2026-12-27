# song-player Specification

## Purpose

Accompany singers and show them where they are in the song.

## Requirements

### Requirement: Playback
The app SHALL play the melody with an accompaniment derived from the chord symbols, and SHALL offer play, pause and seeking.

#### Scenario: Pausing and resuming
- **WHEN** a person pauses and then plays again
- **THEN** playback resumes at the same position

#### Scenario: Leaving the song
- **WHEN** a person leaves the song
- **THEN** playback stops

#### Scenario: Sound cannot be loaded
- **WHEN** the instrument samples cannot be loaded
- **THEN** the app says so and the song stays readable

### Requirement: Playing all verses
The app SHALL repeat the tune once for each verse aligned to the notes and show which verse is being played.

#### Scenario: Song with three verses
- **WHEN** the first verse ends
- **THEN** the second verse starts and is shown as verse 2 of 3

### Requirement: Following along
The app SHALL highlight what is being played in both views and keep it visible.

#### Scenario: Song longer than the screen
- **WHEN** playback reaches a line outside the visible area
- **THEN** the page scrolls so that the line is visible

#### Scenario: Several verses below the notes
- **WHEN** a verse is played in the sheet music view
- **THEN** only the words of that verse are highlighted

### Requirement: Tempo
The app SHALL play a song between 50 and 150 percent of its tempo without changing its pitch.

#### Scenario: Slowing down
- **WHEN** a person lowers the tempo during playback
- **THEN** playback continues from the same position at the new tempo

### Requirement: Accompaniment only
The app SHALL let the person mute the melody.

#### Scenario: Singing the melody themselves
- **WHEN** the melody is turned off
- **THEN** only the chord accompaniment is heard and the highlight keeps moving
