# song-library Specification

## ADDED Requirements

### Requirement: Mark of the visibility
The app SHALL mark every song in the lists with a closed lock if it is private and with an open lock if it is public. The song page SHALL show the same lock with the word beside it.

#### Scenario: Song in a list
- **WHEN** a person points at the lock of a song, or a screen reader reads it
- **THEN** the app says "Private" or "Public"

#### Scenario: Song page
- **WHEN** a person opens a song
- **THEN** the page shows the lock and the word below the title

## MODIFIED Requirements

### Requirement: Songs of the collection
The app SHALL offer all songs that the person may see alphabetically by title in the side menu.

#### Scenario: Songs cannot be loaded
- **WHEN** the songs cannot be loaded and no saved copy exists
- **THEN** the app explains this and offers to try again
