# self-hosting Specification

## ADDED Requirements

### Requirement: Search for new versions
The server SHALL ask GitHub for the newest release when a person opens the side menu, at most once an hour, and SHALL send nothing about itself or its users. The operator SHALL be able to turn this off.

#### Scenario: Turned off
- **WHEN** the operator has set `UPDATE_CHECK` to `off`
- **THEN** the server never contacts GitHub

#### Scenario: Server without internet
- **WHEN** the server cannot reach GitHub
- **THEN** everything else works as before
