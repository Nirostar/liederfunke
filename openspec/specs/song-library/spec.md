# song-library Specification

## Purpose

Let people see which songs are available and find the right one quickly on a phone.

## Requirements

### Requirement: Song list
The app SHALL list all songs alphabetically by title, each with its title and first line.

#### Scenario: Opening the app
- **WHEN** a person opens the app
- **THEN** all songs are listed and each one opens with a single tap

#### Scenario: Songs cannot be loaded
- **WHEN** the songs cannot be loaded and no saved copy exists
- **THEN** the app explains this and offers to try again

### Requirement: Search
The app SHALL filter the list while the person types, by title, authors and the full lyrics, ignoring case and accents.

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

### Requirement: Categories
The app SHALL offer all categories that the song files name, sorted alphabetically, and list only the songs of the chosen one. A song MAY belong to several categories. The search SHALL work within the chosen category.

#### Scenario: Choosing a category
- **WHEN** a person chooses a category
- **THEN** only its songs are listed, and one tap shows all songs again

#### Scenario: Returning from a song
- **WHEN** a person opens a song from a category and goes back
- **THEN** the same category is still chosen

#### Scenario: Nothing found within a category
- **WHEN** no song of the chosen category matches the search
- **THEN** the app says so and names the category

#### Scenario: Songs without categories
- **WHEN** no song names a category
- **THEN** the app offers no choice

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

### Requirement: Address of the list
The list of all songs SHALL have the address `/songs`, and the side menu SHALL lead to it and to the home page.

#### Scenario: Category from the home page on a wide screen
- **WHEN** a person chooses a category on the home page while the side menu is visible
- **THEN** the list names the category in its heading, and choosing all songs in the menu shows all of them again
