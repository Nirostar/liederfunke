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
