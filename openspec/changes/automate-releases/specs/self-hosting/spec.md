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
