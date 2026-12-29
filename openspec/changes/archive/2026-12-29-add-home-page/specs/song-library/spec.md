# song-library Specification

## ADDED Requirements

### Requirement: Songs of the collection
The app SHALL offer all songs alphabetically by title in the side menu.

#### Scenario: Songs cannot be loaded
- **WHEN** the songs cannot be loaded and no saved copy exists
- **THEN** the app explains this and offers to try again

## MODIFIED Requirements

### Requirement: Search
The app SHALL list the matching songs with title and first line while the person types, by title, authors and the full lyrics, ignoring case and accents.

#### Scenario: Searching for a line in the middle of a song
- **WHEN** a person types words from any verse
- **THEN** the song is found even though its notation splits the words into syllables

#### Scenario: Nothing found
- **WHEN** no song matches
- **THEN** the app says so

### Requirement: Side menu
The app SHALL have a side menu with all songs in folders, one for each category, sorted alphabetically, followed by the songs without a category. A song MAY belong to several categories. It SHALL mark the open song. It SHALL also have a search and the settings of the app. The button that opens it SHALL be at the top of every page.

#### Scenario: Opening a song from a folder
- **WHEN** a person unfolds a category in the menu and chooses a song
- **THEN** the song opens

#### Scenario: Opening another folder
- **WHEN** a person unfolds a category while another one is unfolded
- **THEN** the other one folds, and the chosen one stays in sight

#### Scenario: Going to the home page
- **WHEN** a person chooses the home page in the menu
- **THEN** it opens with an empty search

#### Scenario: Wide screen
- **WHEN** a person opens the home page or a song on a screen that is at least 60 rem wide
- **THEN** the menu stays visible beside it, and its unfolded folder and its place stay the same while the person goes from song to song

#### Scenario: Searching in the menu
- **WHEN** a person types into the search of the menu
- **THEN** the menu lists the matching songs of all folders, also while a song is open

#### Scenario: Opening a song by its address
- **WHEN** a person opens the address of a song on a wide screen
- **THEN** a folder with this song is unfolded and the song is in sight

#### Scenario: Hiding the menu on a wide screen
- **WHEN** a person hides the menu with the burger button on a wide screen
- **THEN** the page gets the room, and the menu stays hidden on later visits until the person shows it again

#### Scenario: Narrow screen
- **WHEN** a person opens the menu with the burger button on a narrow screen
- **THEN** it covers the page until the person swipes it away, taps beside it, presses Escape, uses the button to close it or chooses something

#### Scenario: Songs without categories
- **WHEN** no song names a category
- **THEN** the menu lists all songs without folders

#### Scenario: Following a leader
- **WHEN** a follower opens the menu
- **THEN** it offers the same as for everybody else, and choosing another song or the home page asks whether to leave the session

## REMOVED Requirements

### Requirement: Song list
**Reason**: The side menu holds all songs, so a page for them is not needed.
**Migration**: None.

### Requirement: Categories
**Reason**: The folders of the side menu take the place of the choice above the list.
**Migration**: None.
