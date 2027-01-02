# self-hosting Specification

## Purpose

Let one person run the songbook for a group and keep the songs in plain files under their control.

## Requirements

### Requirement: Songs from a folder
The server SHALL offer every `.abc` file of a configured folder and its subfolders as one song to everybody who may see it, without a restart after changes.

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

### Requirement: Address of invitations
Invitations SHALL use the address under which the leader opened the app. The operator SHALL be able to set another address.

#### Scenario: No address set
- **WHEN** the operator has not set an address and the leader opened `https://songs.example.org/`
- **THEN** the invitation begins with `https://songs.example.org/`

#### Scenario: Leader at the server itself
- **WHEN** the operator has set `PUBLIC_URL` and the leader opened the app as `localhost`
- **THEN** the invitation begins with the address from `PUBLIC_URL`

### Requirement: Sessions without storage
The server SHALL keep sessions only in memory, SHALL forget a session 12 hours after the last person left it, and SHALL limit the size of messages and the number of sessions and connections.

#### Scenario: Restart of the server
- **WHEN** the server restarts during a session
- **THEN** the phones reconnect and the leader restores the state

#### Scenario: Message that is not valid
- **WHEN** a client sends a message that is too large or does not follow the protocol
- **THEN** the server closes that connection, and other people are not affected

### Requirement: Check of a song folder
The project SHALL offer a command that checks all songs of a folder without changing them, and names every problem that would make a song look or sound wrong in the app.

#### Scenario: Songs without problems
- **WHEN** the operator checks a folder in which all songs are complete
- **THEN** the command reports the number of songs and succeeds

#### Scenario: Verse with a missing syllable
- **WHEN** a verse has fewer syllables than the other verses of the same line
- **THEN** the command names the song and the line, and fails

#### Scenario: Incomplete metadata
- **WHEN** a song lacks its composer, lyricist, language or prelude
- **THEN** the command names the missing field, and fails

#### Scenario: German chord name
- **WHEN** a song contains the chord `H7`
- **THEN** the command says that the chord cannot be played, and fails

#### Scenario: Voice that joins later
- **WHEN** a second voice has fewer bars than the first, because it lacks the rests before it joins
- **THEN** the command says that the voices differ in length, and fails

#### Scenario: Other words on a repeat
- **WHEN** a repeated line has words for both passes in every verse
- **THEN** the command reports no problem

#### Scenario: Verse without words for a pass
- **WHEN** one verse has words for two passes of a repeat and another verse only for one
- **THEN** the command asks to write out the repeat, and fails

#### Scenario: Verses and passes cannot be told apart
- **WHEN** a song has several verses and the words of a repeat have neither numbers nor a comment that make clear what they are
- **THEN** the command asks for numbers or the comment `% pass: 2`, and fails

### Requirement: Check of jumps
The song check SHALL name marks for jumps that the app does not play.

#### Scenario: Jump without a destination
- **WHEN** a song contains "D.C. al Fine" without "Fine", or "D.S. al Fine" without "Fine" or the segno, or the other way round
- **THEN** the command says which mark is missing, and fails

#### Scenario: Change before the segno
- **WHEN** key, metre, note length or tempo change before the segno
- **THEN** the command says that they must not, and fails

#### Scenario: Other jumps
- **WHEN** a song contains another jump, such as "D.S. al Coda"
- **THEN** the command asks to write the song out, and fails

### Requirement: Check of the category
The song check SHALL demand a category for every song, or `NONE`.

#### Scenario: Song without the comment
- **WHEN** a song file lacks `% category:`
- **THEN** the command names the missing field, and fails

### Requirement: Search for new versions
The server SHALL ask GitHub for the newest release when a person sees the side menu, at most once an hour, and SHALL send nothing about itself or its users. The operator SHALL be able to turn this off.

#### Scenario: Turned off
- **WHEN** the operator has set `UPDATE_CHECK` to `off`
- **THEN** the server never contacts GitHub

#### Scenario: Server without internet
- **WHEN** the server cannot reach GitHub
- **THEN** everything else works as before

### Requirement: Running a published version
An operator SHALL be able to run the songbook with a compose file and the published image, without the source code, and SHALL be able to choose the registry and the version.

#### Scenario: Fixed version
- **WHEN** the operator has set `LIEDERFUNKE_VERSION` to `0.2.0` and `0.3.0` is published
- **THEN** the server keeps running `0.2.0`

#### Scenario: Major version
- **WHEN** the operator has set `LIEDERFUNKE_VERSION` to `1` and `2.0.0` is published
- **THEN** the server stays on the newest version that begins with `1`

#### Scenario: Internal registry
- **WHEN** the operator has set the address of an internal registry
- **THEN** the server fetches the image only from there

### Requirement: Installation with one command
The project SHALL offer a command that asks for a folder, by default the current one, and installs the published version there on a Linux server with systemd and Docker, starts it and asks whether it should update itself. Without an answer, automatic updates SHALL stay off.

#### Scenario: Empty server
- **WHEN** the operator runs the command on a server without the songbook
- **THEN** the songbook runs, and the command asks about automatic updates

#### Scenario: No answer
- **WHEN** the operator only presses Enter, or the command runs without a terminal
- **THEN** automatic updates are off, and the command says how to turn them on

#### Scenario: Folder that does not exist
- **WHEN** the operator enters a folder that does not exist yet
- **THEN** the command creates it for the owner of the folder around it

#### Scenario: Running it again
- **WHEN** the operator has changed the settings, added songs and runs the command again
- **THEN** the files of the project are renewed, and the settings, the songs and automatic updates that are on are kept

#### Scenario: Wrong folder
- **WHEN** the operator chooses a folder with the compose file of something else, or while the songbook is installed in another folder
- **THEN** the command says so and changes nothing

#### Scenario: Docker is missing
- **WHEN** the server has no Docker with the compose plugin
- **THEN** the command says so and changes nothing

### Requirement: Automatic update
The project SHALL offer an update that a server runs on its own every 5 minutes or in an interval set by the operator, and that keeps the song folder and the settings.

#### Scenario: New version
- **WHEN** a new version is published and the update runs
- **THEN** the server runs the new version with the same songs

#### Scenario: Nothing new
- **WHEN** the update runs and the server already has the configured version
- **THEN** the server is not restarted

#### Scenario: Registry not reachable
- **WHEN** the update runs and the registry cannot be reached
- **THEN** the current version keeps running, and the update reports an error

### Requirement: Return to the previous version
The update SHALL return to the version that ran before if the new one does not become healthy, and SHALL report an error.

#### Scenario: Version that does not start
- **WHEN** the new version does not pass its health check
- **THEN** the previous version runs again, and the operator can see the failed update

#### Scenario: Next run
- **WHEN** the update runs again and the configured version is still the one that failed
- **THEN** the server is not restarted

### Requirement: Storage of accounts
The server SHALL keep accounts in a data folder outside the song folder. Updates SHALL keep them.

#### Scenario: Update of the server
- **WHEN** a new version is installed
- **THEN** all accounts still exist, and people stay signed in

#### Scenario: Container is removed
- **WHEN** the operator removes the container with `docker compose down` and starts the songbook again
- **THEN** all accounts still exist

#### Scenario: Return to the previous version
- **WHEN** a new version does not start and the previous one is started again
- **THEN** the previous version works with the same accounts

#### Scenario: No data folder
- **WHEN** the data folder cannot be written to
- **THEN** the server does not start and says what the operator has to do

#### Scenario: Automatic update of a server without a data folder
- **WHEN** a server that was installed before there were accounts updates itself
- **THEN** the previous version keeps running, and the update is reported as failed

### Requirement: Check of the visibility
The song check SHALL demand `PUBLIC` or `PRIVATE` as the visibility of every song.

#### Scenario: Song without the visibility
- **WHEN** a song file lacks `% visibility:` or contains another value
- **THEN** the command names the field, and fails
