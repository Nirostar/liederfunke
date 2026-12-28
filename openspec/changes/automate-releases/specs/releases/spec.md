# releases Specification

## ADDED Requirements

### Requirement: Checks before merging
Every pull request SHALL pass the format check, the specs, all tests and a start of the container image before it can be merged into `main`.

#### Scenario: Image that does not start
- **WHEN** the image of a pull request can be built, but its health check fails
- **THEN** the pull request cannot be merged

### Requirement: Release by one decision
Merging the release pull request SHALL create the version, the git tag, the GitHub release and the published image without further manual steps.

#### Scenario: Merging the release pull request
- **WHEN** the owner merges the release pull request for version `0.2.0`
- **THEN** the tag, the GitHub release and the image `0.2.0` exist

#### Scenario: Merging any other pull request
- **WHEN** a pull request with a noticeable change is merged
- **THEN** no version is published, and the change appears in the release pull request

#### Scenario: Failed test
- **WHEN** a test fails on the release
- **THEN** no image is published

### Requirement: Changelog
Every version SHALL list its noticeable changes in `CHANGELOG.md` and in the GitHub release, in words that people understand who only use the app.

#### Scenario: Looking up a version
- **WHEN** an operator opens the GitHub release of a version
- **THEN** it names the noticeable changes since the version before

### Requirement: Published image
The image SHALL be available for amd64 and arm64 under its full version, its minor version and `latest`, and SHALL contain no other songs than those in the public repository.

#### Scenario: Raspberry Pi
- **WHEN** an operator starts the image on a computer with arm64
- **THEN** the app runs

#### Scenario: Songs in the image
- **WHEN** the image is started without a song folder
- **THEN** exactly the example songs of the repository are offered
