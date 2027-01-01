## MODIFIED Requirements

### Requirement: Check of jumps
The song check SHALL name marks for jumps that the app does not play.

#### Scenario: Jump without a destination
- **WHEN** a song contains "D.C. al Fine" without "Fine", or "D.S. al Fine" without "Fine" or the segno, or the other way round
- **THEN** the command says which mark is missing, and fails

#### Scenario: Change before the segno
- **WHEN** key, metre, note length or tempo change before the segno
- **THEN** the command says that they must not, and fails

#### Scenario: Other jumps
- **WHEN** a song contains another jump, such as "D.S. al Coda"
- **THEN** the command asks to write the song out, and fails
