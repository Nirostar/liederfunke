# song-viewer Specification

## Purpose

Show a song so that it can be read and sung from a phone, in daylight and in the dark.

## Requirements

### Requirement: Sheet music view
The app SHALL show melody, chord symbols and syllable-aligned lyrics as sheet music that fits the width of the screen.

#### Scenario: Phone in portrait orientation
- **WHEN** a song is opened on a screen 320 CSS pixels wide
- **THEN** the page does not scroll sideways and no notation is cut off

### Requirement: Lyrics view
The app SHALL offer a view of the lyrics by verse with each chord above the syllable it is played on. The app SHALL remember the chosen view.

#### Scenario: Line without its own words for each verse
- **WHEN** a line has only one line of lyrics but the song has several verses
- **THEN** that line appears in every verse

#### Scenario: Verses printed below the notes
- **WHEN** a song has further verses that are not aligned to the notes
- **THEN** both views show them after the aligned verses

### Requirement: Transposition
The app SHALL transpose notes and chord symbols together by up to six semitones in either direction and show the resulting key.

#### Scenario: Transposing up
- **WHEN** a person raises a song in A major by one semitone
- **THEN** the notation and chords are shown in B flat major and playback matches

### Requirement: Adjustable size
The app SHALL let the reader enlarge and reduce the song with two buttons at the top of the page, also while following a leader, and SHALL remember the size.

#### Scenario: Enlarged lyrics
- **WHEN** a person enlarges the lyrics
- **THEN** long lines wrap and each chord stays above its syllable

#### Scenario: Enlarged sheet music
- **WHEN** a person enlarges the sheet music and a phrase no longer fits the width of the screen
- **THEN** the phrase continues on a new line after a bar line, and every phrase still starts on a new line

### Requirement: Light and dark appearance
The app SHALL follow the appearance of the device and allow a fixed light or dark appearance.

#### Scenario: Reading in the dark
- **WHEN** the dark appearance is active
- **THEN** sheet music is drawn light on dark

### Requirement: Screen stays on
The app SHALL keep the screen on while a song is open, where the device supports it, and SHALL let the person turn this off.

#### Scenario: Singing without touching the phone
- **WHEN** a song is open and the setting is on
- **THEN** the screen does not turn off by itself

### Requirement: Words of repeats
Where a repeat has its own words for each pass, the app SHALL assign them to the pass instead of counting them as verses.

#### Scenario: Two passes with different words
- **WHEN** a repeated section has the lines `1.`, a line without a number, `2.` and another line without a number
- **THEN** the song has two verses, and the lyrics view shows the section twice in each verse with the words of the first and the second pass

#### Scenario: Comment names the pass
- **WHEN** a repeated section has two lines of words without numbers and `% pass: 2` stands before the second one
- **THEN** the second line is sung on the second pass of every verse, whatever the number of verses

#### Scenario: Same words in both passes
- **WHEN** a repeated section has one line of words per verse
- **THEN** the lyrics view shows the section once

#### Scenario: Highlighting the second pass
- **WHEN** the second pass of a repeat is played
- **THEN** both views highlight the words of the second pass

#### Scenario: One line for several verses
- **WHEN** a line of words begins with `1-4.`
- **THEN** it belongs to the verses 1 to 4

### Requirement: Refrain after the last verse
The lyrics view SHALL show the refrain again after the last verse if the song returns to it. The sheet music SHALL show the marks "Fine" and "D.C. al Fine".

#### Scenario: Reading to the end
- **WHEN** a person reads a song with "D.C. al Fine" in the lyrics view
- **THEN** the refrain up to "Fine" stands after the last verse, with its chords

### Requirement: Verses that start at the segno
The lyrics view SHALL show a verse that starts at the segno without the part before it.

#### Scenario: Reading such a verse
- **WHEN** a person reads a song with "D.S. al Fine" whose last verse has words only from the segno on
- **THEN** that verse shows its words and chords from the segno to "Fine", and nothing before
