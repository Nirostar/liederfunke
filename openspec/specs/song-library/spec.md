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
