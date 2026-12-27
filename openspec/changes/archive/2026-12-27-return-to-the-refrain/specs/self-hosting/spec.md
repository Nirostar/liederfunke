## ADDED Requirements

### Requirement: Check of jumps
The song check SHALL name marks for jumps that the app does not play.

#### Scenario: Jump without a destination
- **WHEN** a song contains "D.C. al Fine" without "Fine", or the other way round
- **THEN** the command says which mark is missing, and fails

#### Scenario: Other jumps
- **WHEN** a song contains another jump, such as "D.S. al Coda"
- **THEN** the command asks to write the song out, and fails
