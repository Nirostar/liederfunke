# sessions Specification

## MODIFIED Requirements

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
