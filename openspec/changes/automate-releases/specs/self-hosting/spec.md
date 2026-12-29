# self-hosting Specification

## ADDED Requirements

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

### Requirement: Automatic update
The project SHALL offer an update that a server runs on its own at a time set by the operator, and that keeps the song folder and the settings.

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

#### Scenario: Next night
- **WHEN** the update runs again and the configured version is still the one that failed
- **THEN** the server is not restarted
