# self-hosting Specification

## ADDED Requirements

### Requirement: Storage of accounts
The server SHALL keep accounts in a data folder outside the song folder. Updates SHALL keep them.

#### Scenario: Update of the server
- **WHEN** a new version is installed
- **THEN** all accounts still exist, and people stay signed in

#### Scenario: Return to the previous version
- **WHEN** a new version does not start and the previous one is started again
- **THEN** the previous version works with the same accounts

#### Scenario: Incomplete settings
- **WHEN** accounts are turned on, but `PUBLIC_URL` is missing or the data folder cannot be written to
- **THEN** the server does not start and says what is missing

### Requirement: Check of the visibility
The song check SHALL demand `PUBLIC` or `PRIVATE` as the visibility of every song.

#### Scenario: Song without the visibility
- **WHEN** a song file lacks `% visibility:` or contains another value
- **THEN** the command names the field, and fails

## MODIFIED Requirements

### Requirement: Songs from a folder
The server SHALL offer every `.abc` file of a configured folder and its subfolders as one song to everybody who may see it, without a restart after changes.

#### Scenario: Adding a file
- **WHEN** the operator copies an `.abc` file into the folder
- **THEN** the song is available the next time the app loads the songs

#### Scenario: Folder is a git checkout
- **WHEN** the folder contains git data and other files
- **THEN** only `.abc` files are offered and nothing else in the folder can be downloaded
