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

