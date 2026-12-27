## ADDED Requirements

### Requirement: Check of the category
The song check SHALL demand a category for every song, or `NONE`.

#### Scenario: Song without the comment
- **WHEN** a song file lacks `% category:`
- **THEN** the command names the missing field, and fails
