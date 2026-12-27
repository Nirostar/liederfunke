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
