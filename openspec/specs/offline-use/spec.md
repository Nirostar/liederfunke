# offline-use Specification

## Purpose

Keep the songbook usable where there is no reception.

## Requirements

### Requirement: Offline after the first visit
After one complete visit the app SHALL work without a network, including playback and every song that the person may see.

#### Scenario: At the campfire
- **WHEN** a person who opened the app at home opens it without reception
- **THEN** songs they never opened before can be read and played

#### Scenario: Signed in without reception
- **WHEN** a person who is signed in opens the app without reception
- **THEN** the songs that are not public can be read and played as well

#### Scenario: After signing out
- **WHEN** a person signs out
- **THEN** the device keeps only the public songs

### Requirement: Fresh songs
When a network is available, the app SHALL show the current songs of the server.

#### Scenario: Song added on the server
- **WHEN** the operator adds a song and a person opens the app again online
- **THEN** the new song is listed

### Requirement: Installable
The app SHALL be installable on the home screen and open without browser controls.

#### Scenario: Opening from the home screen
- **WHEN** the installed app is opened
- **THEN** it starts with the song list
