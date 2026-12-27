## MODIFIED Requirements

### Requirement: Check of a song folder
The project SHALL offer a command that checks all songs of a folder without changing them, and names every problem that would make a song look or sound wrong in the app.

#### Scenario: Songs without problems
- **WHEN** the operator checks a folder in which all songs are complete
- **THEN** the command reports the number of songs and succeeds

#### Scenario: Verse with a missing syllable
- **WHEN** a verse has fewer syllables than the other verses of the same line
- **THEN** the command names the song and the line, and fails

#### Scenario: Incomplete metadata
- **WHEN** a song lacks its composer, lyricist, language or prelude
- **THEN** the command names the missing field, and fails

#### Scenario: German chord name
- **WHEN** a song contains the chord `H7`
- **THEN** the command says that the chord cannot be played, and fails

#### Scenario: Voice that joins later
- **WHEN** a second voice has fewer bars than the first, because it lacks the rests before it joins
- **THEN** the command says that the voices differ in length, and fails

#### Scenario: Other words on a repeat
- **WHEN** a repeated line has words for both passes in every verse
- **THEN** the command reports no problem

#### Scenario: Verse without words for a pass
- **WHEN** one verse has words for two passes of a repeat and another verse only for one
- **THEN** the command asks to write out the repeat, and fails

#### Scenario: Verses and passes cannot be told apart
- **WHEN** a song has several verses and the words of a repeat have neither numbers nor a comment that make clear what they are
- **THEN** the command asks for numbers or the comment `% pass: 2`, and fails
