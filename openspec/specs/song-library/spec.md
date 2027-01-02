# song-library Specification

## Purpose

Let people see which songs are available and find the right one quickly on a phone.

## Requirements

### Requirement: Songs of the collection
The app SHALL offer all songs that the person may see alphabetically by title in the side menu.

#### Scenario: Songs cannot be loaded
- **WHEN** the songs cannot be loaded and no saved copy exists
- **THEN** the app explains this and offers to try again

### Requirement: Search
The app SHALL list the matching songs with title and first line while the person types, by title, authors and the full lyrics, ignoring case and accents.

#### Scenario: Searching for a line in the middle of a song
- **WHEN** a person types words from any verse
- **THEN** the song is found even though its notation splits the words into syllables

#### Scenario: Nothing found
- **WHEN** no song matches
- **THEN** the app says so

### Requirement: Additional metadata in song files
The app SHALL read information about a song that has no standard ABC field from comments of the form `% key: value`, so that song files stay valid for other ABC tools.

#### Scenario: Known key
- **WHEN** a song file contains `% words: Joseph Mohr`
- **THEN** the app shows Joseph Mohr as author of the words

#### Scenario: Unknown key
- **WHEN** a song file contains a comment with a key that the app does not know
- **THEN** the song is shown and played as if the comment were not there

#### Scenario: Missing key
- **WHEN** a song file lacks a key for which the app has a default
- **THEN** the app uses the default

### Requirement: Explicit metadata in written song files
Song files that are part of this repository or written by the app SHALL state every value explicitly, even where it equals the default.

#### Scenario: Example song with the usual prelude
- **WHEN** an example song uses its last line as prelude
- **THEN** its file contains `% prelude: LAST_LINE`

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

### Requirement: Mark of the visibility
The app SHALL mark every song in the lists with a closed lock if it is private and with an open lock if it is public. The song page SHALL show the same lock with the word beside it.

#### Scenario: Song in a list
- **WHEN** a person points at the lock of a song, or a screen reader reads it
- **THEN** the app says "Private" or "Public"

#### Scenario: Song page
- **WHEN** a person opens a song
- **THEN** the page shows the lock and the word below the title
