# offline-use Specification

## MODIFIED Requirements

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
