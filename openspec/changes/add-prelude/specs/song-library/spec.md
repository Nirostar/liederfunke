# Spec Delta

## ADDED Requirements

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
