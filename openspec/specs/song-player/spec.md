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

#### Scenario: Reading ahead
- **WHEN** a line is played whose next line is hidden, and both fit on the screen
- **THEN** the page scrolls so that both are visible with all their words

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
The app SHALL let the person turn the prelude off for the open song. Like key and tempo, this SHALL last until the song is closed.

#### Scenario: Prelude turned off
- **WHEN** the prelude is turned off and a person plays a song
- **THEN** the first verse starts immediately

#### Scenario: Opening a song again
- **WHEN** a person turned the prelude off, closed the song and opens a song again
- **THEN** the prelude is on

### Requirement: Verses in time
The example songs SHALL have a whole number of bars from the beginning to the end of a verse, including pickup and last bar.

#### Scenario: Song with a pickup
- **WHEN** a verse of a song with a pickup ends
- **THEN** the pickup of the next verse completes the last bar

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

### Requirement: Player at the top
The app SHALL show the player at the top of the song. It SHALL hide the player when the person scrolls on in the song, and SHALL show it again when they scroll back.

#### Scenario: Reading on
- **WHEN** a person scrolls on in the song
- **THEN** the player disappears and leaves its space to the song

#### Scenario: Scrolling back a little
- **WHEN** a person scrolls back anywhere in the song
- **THEN** the player appears again

#### Scenario: Scrolling along with the music
- **WHEN** the app scrolls to the line that is being played
- **THEN** the player stays as it was

### Requirement: Settings of the open song
The player SHALL have a button for the settings of the open song, such as key and tempo. People who follow a leader SHALL not have it, because the leader decides about them.

#### Scenario: Changing the key
- **WHEN** a person opens the settings in the player and raises the key
- **THEN** the notes, the chords and the sound follow

### Requirement: Return to the segno
The app SHALL play a song from the segno to "Fine" after the last whole verse if its notation says "D.S. al Fine". Verses that have words only from the segno on SHALL start there and count as verses. Without such verses, the refrain SHALL be played once and named as the refrain.

#### Scenario: Verse without words before the segno
- **WHEN** a song has three whole verses and two verses with words only from the segno on
- **THEN** the fourth and the fifth verse start at the segno, and are shown as verse 4 and 5 of 5

#### Scenario: All verses are whole
- **WHEN** the last verse of a song with "D.S. al Fine" ends and every verse has words before the segno
- **THEN** the refrain is played once more and named in place of the verse

### Requirement: Highlighting of repeats
The app SHALL highlight every pass of a repeat in the order in which it sounds.

#### Scenario: Three passes
- **WHEN** a section with the endings "1,2" and "3" is played
- **THEN** the highlighting returns to its start twice and reaches the third ending in the third pass
