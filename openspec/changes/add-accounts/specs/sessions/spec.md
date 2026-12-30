# sessions Specification

## ADDED Requirements

### Requirement: Guests of a session
Joining a session SHALL need no account. The app SHALL show guests the song of the leader, also if it is not public, but only while they are in the session. It SHALL NOT keep such a song for use without a network.

#### Scenario: Song that is not public
- **WHEN** a signed-in leader opens a song that is not public
- **THEN** guests see it, and it appears neither in their menu nor in their search

#### Scenario: Leader opens the next song
- **WHEN** the leader opens another song
- **THEN** guests can no longer open the previous one, unless it is public

#### Scenario: Guest without reception
- **WHEN** a guest loses the connection
- **THEN** the song stays readable until the guest leaves the session or closes the app

### Requirement: Sharing songs that are not public
Only leaders who are signed in SHALL be able to open a song for the session that is not public.

#### Scenario: Guest tries to get a song
- **WHEN** a leader who is not signed in names a song that is not public
- **THEN** the server does not send it to anybody

#### Scenario: Guest takes over the lead
- **WHEN** a guest takes over the lead during a song that is not public
- **THEN** the guest can play this song, and can open public songs

## MODIFIED Requirements

### Requirement: Leaving a session
Everybody SHALL be able to leave a session and use the app alone again. The app SHALL warn followers before they leave the session by going to another page.

#### Scenario: Follower wants to see other songs
- **WHEN** a follower chooses another song or the home page in the menu, or uses the back button of the phone
- **THEN** the app warns that this leaves the session and offers to stay

#### Scenario: Follower stays
- **WHEN** a follower chooses to stay after the warning
- **THEN** the song of the leader remains open and keeps following

#### Scenario: Follower confirms the warning
- **WHEN** a follower confirms the warning
- **THEN** the chosen page opens outside the session

#### Scenario: Follower leaves
- **WHEN** a follower leaves the session
- **THEN** the song stays open, playback controls return, and the address no longer contains the session

#### Scenario: Guest leaves during a song that is not public
- **WHEN** a person who is not signed in leaves the session while it shows a song that is not public
- **THEN** the home page opens, and the song is gone from the phone
