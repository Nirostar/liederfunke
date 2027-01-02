# sessions Specification

## Purpose

Let a group follow one leader, so that every phone shows the same song at the same place.

## Requirements

### Requirement: Starting and sharing a session
The app SHALL let a person start a session, who then leads it. It SHALL offer the invitation as a QR code and as a link to copy. The invitation SHALL NOT contain the lead.

#### Scenario: Inviting others
- **WHEN** the leader opens the invitation
- **THEN** a QR code and a link with `session=<UUID>` are shown

#### Scenario: Joining
- **WHEN** a person opens the invitation while a song is being played
- **THEN** the app shows this song at the place that is being played

#### Scenario: Server without sessions
- **WHEN** the app cannot reach a session server
- **THEN** it says that a session is not possible, and everything else works as before

### Requirement: Following the leader
Followers SHALL see the song, key, tempo, verse, prelude and position of the leader. View, text size, appearance and language SHALL remain the choice of each person.

#### Scenario: Leader opens another song
- **WHEN** the leader opens another song
- **THEN** all followers see that song

#### Scenario: Leader looks for the next song
- **WHEN** the leader returns to the home page
- **THEN** the followers keep seeing the last song, and playback has stopped

#### Scenario: Following along
- **WHEN** the leader plays, pauses, moves the position or changes the verse
- **THEN** highlight and scrolling of the followers change within half a second on a local network

#### Scenario: Slow connection
- **WHEN** messages reach a follower with a delay, or its clock is wrong
- **THEN** its highlight is at the place that the leader is playing at that moment

#### Scenario: Leader changes the key
- **WHEN** the leader transposes the song
- **THEN** notes and chords of the followers have the same key

### Requirement: Sound only from the leader
Only the phone of the leader SHALL play sound. Followers SHALL NOT see controls for playback, position, verse, key and tempo.

#### Scenario: Follower while a song is played
- **WHEN** the leader plays a song
- **THEN** the phone of a follower stays silent and shows verse and highlight

### Requirement: Taking over the lead
Whoever opens the session with `leader=true` SHALL become its only leader. The leader SHALL be able to share this link separately from the invitation.

#### Scenario: Another person takes over
- **WHEN** a second person opens the link with `leader=true`
- **THEN** that person leads, playback pauses, and the previous leader follows

#### Scenario: Previous leader is told
- **WHEN** a leader loses the lead
- **THEN** `leader=true` disappears from the address, and a short message says that somebody else leads now

#### Scenario: Previous leader reloads the page
- **WHEN** a person who lost the lead reloads the page
- **THEN** that person remains a follower

### Requirement: Interrupted connections
The app SHALL reconnect by itself and SHALL then show the current state of the session.

#### Scenario: Follower without reception
- **WHEN** a follower loses the connection
- **THEN** the song stays readable, the app shows that the connection is missing, and it catches up as soon as the connection returns

#### Scenario: Leader returns
- **WHEN** a leader loses the connection and returns, and nobody has taken over
- **THEN** that person still leads

#### Scenario: Leader returns after a takeover
- **WHEN** a leader loses the connection, somebody else takes over, and the first leader returns
- **THEN** the first leader becomes a follower and is told so

#### Scenario: Leader without a connection
- **WHEN** the leader has no connection
- **THEN** playback on that phone continues, and the followers are told that the leader is missing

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

### Requirement: Returning to the last session
The app SHALL remember the last session on the device and SHALL offer one button on the home page and in the side menu to join it again. The button SHALL disappear 12 hours after the person was last in the session.

#### Scenario: Follower returns
- **WHEN** a follower left the session or closed the app, and presses the button
- **THEN** the person follows the session again and sees its current state

#### Scenario: Leader returns with the button
- **WHEN** the leader left the session, nobody has taken over, and the leader presses the button
- **THEN** that person leads again

#### Scenario: Former leader returns with the button
- **WHEN** the leader left the session, somebody else has taken over, and the former leader presses the button
- **THEN** that person follows the new leader

#### Scenario: No recent session
- **WHEN** a person has not been in a session within the last 12 hours
- **THEN** the button is not shown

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
