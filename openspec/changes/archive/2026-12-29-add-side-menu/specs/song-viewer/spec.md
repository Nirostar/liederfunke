# song-viewer Specification

## MODIFIED Requirements

### Requirement: Adjustable size
The app SHALL let the reader enlarge and reduce the song with two buttons at the top of the page, also while following a leader, and SHALL remember the size.

#### Scenario: Enlarged lyrics
- **WHEN** a person enlarges the lyrics
- **THEN** long lines wrap and each chord stays above its syllable

#### Scenario: Enlarged sheet music
- **WHEN** a person enlarges the sheet music and a phrase no longer fits the width of the screen
- **THEN** the phrase continues on a new line after a bar line, and every phrase still starts on a new line
