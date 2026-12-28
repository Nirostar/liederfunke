## ADDED Requirements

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
