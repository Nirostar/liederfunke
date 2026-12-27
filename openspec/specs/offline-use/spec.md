# offline-use Specification

## Purpose

Keep the songbook usable where there is no reception.

## Requirements

### Requirement: Offline after the first visit
After one complete visit the app SHALL work without a network, including every song and playback.

#### Scenario: At the campfire
- **WHEN** a person who opened the app at home opens it without reception
- **THEN** songs they never opened before can be read and played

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
