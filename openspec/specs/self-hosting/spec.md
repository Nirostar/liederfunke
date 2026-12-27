# self-hosting Specification

## Purpose

Let one person run the songbook for a group and keep the songs in plain files under their control.

## Requirements

### Requirement: Songs from a folder
The server SHALL offer every `.abc` file of a configured folder and its subfolders as one song, without a restart after changes.

#### Scenario: Adding a file
- **WHEN** the operator copies an `.abc` file into the folder
- **THEN** the song is available the next time the app loads the songs

#### Scenario: Folder is a git checkout
- **WHEN** the folder contains git data and other files
- **THEN** only `.abc` files are offered and nothing else in the folder can be downloaded

### Requirement: Read-only operation
The server SHALL never write to the song folder.

#### Scenario: Read-only mount
- **WHEN** the folder is mounted read-only
- **THEN** all functions work

### Requirement: No third parties
The app SHALL load everything it needs from its own server.

#### Scenario: Network without internet access
- **WHEN** only the songbook server can be reached
- **THEN** all functions including playback work
