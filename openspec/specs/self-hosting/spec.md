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
