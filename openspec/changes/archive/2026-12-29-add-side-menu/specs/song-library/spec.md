# song-library Specification

## ADDED Requirements

### Requirement: Side menu
The app SHALL have a side menu with all songs in folders, one for each category, followed by the songs without a category. It SHALL mark the open song.

#### Scenario: Opening a song from a folder
- **WHEN** a person unfolds a category in the menu and chooses a song
- **THEN** the song opens

#### Scenario: Opening another folder
- **WHEN** a person unfolds a category while another one is unfolded
- **THEN** the other one folds, and the chosen one stays in sight

#### Scenario: Going back to all songs
- **WHEN** a person chooses all songs in the menu
- **THEN** the search is empty, no category is chosen, and the list shows all songs from the top

#### Scenario: Wide screen
- **WHEN** a person opens the list or a song on a screen that is at least 60 rem wide
- **THEN** the menu stays visible beside it, and its unfolded folder and its place stay the same while the person goes from song to song

#### Scenario: Searching on a wide screen
- **WHEN** a person types into the search of the menu on a wide screen
- **THEN** the menu lists the matching songs of all folders, also while a song is open, and the list has no search and categories of its own

#### Scenario: Opening a song by its address
- **WHEN** a person opens the address of a song on a wide screen
- **THEN** a folder with this song is unfolded and the song is in sight

#### Scenario: Hiding the menu on a wide screen
- **WHEN** a person hides the menu with the burger button on a wide screen
- **THEN** the page gets the room, and the menu stays hidden on later visits until the person shows it again

#### Scenario: Narrow screen
- **WHEN** a person opens the menu with the burger button above the list on a narrow screen
- **THEN** it covers the page until the person swipes it away, taps beside it, presses Escape, uses the button to close it or chooses something

#### Scenario: Songs without categories
- **WHEN** no song names a category
- **THEN** the menu lists all songs without folders

#### Scenario: Following a leader
- **WHEN** a person follows a session
- **THEN** there is no menu, because the leader chooses the songs
