# song-library Specification

## ADDED Requirements

### Requirement: Side menu
The list of songs SHALL have a side menu with all songs and every category, and SHALL mark what is listed now.

#### Scenario: Choosing a category in the menu
- **WHEN** a person opens the menu and taps a category
- **THEN** the menu closes, the search is empty, and the songs of the category are listed from the top

#### Scenario: Closing the menu
- **WHEN** a person swipes the menu away, taps beside it, presses Escape or uses the button to close it
- **THEN** the menu closes, and the list is as before

#### Scenario: Songs without categories
- **WHEN** no song names a category
- **THEN** the menu offers only all songs

#### Scenario: Following a leader
- **WHEN** a person follows a session and waits for the leader to choose a song
- **THEN** there is no menu, because the leader chooses the songs
