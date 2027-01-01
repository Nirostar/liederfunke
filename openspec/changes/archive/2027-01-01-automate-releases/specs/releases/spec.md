# releases Specification

## Purpose

Turn a change into a version that others can run and understand, with one decision by the owner and no manual steps.

## ADDED Requirements

### Requirement: Checks before merging
Every pull request SHALL pass the format check, the specs, all tests and a start of the container image before it can be merged into `main`.

#### Scenario: Image that does not start
- **WHEN** the image of a pull request can be built, but its health check fails
- **THEN** the pull request cannot be merged

### Requirement: Commit messages
Every commit that is merged into `main` SHALL follow Conventional Commits.

#### Scenario: Message without a type
- **WHEN** a pull request contains a commit with the message "Add bells"
- **THEN** a check fails and names the commit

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
Every version SHALL list its features and fixes, taken from the commit messages, in `CHANGELOG.md` and in the GitHub release, in words that people understand who only use the app.

#### Scenario: Looking up a version
- **WHEN** an operator opens the GitHub release of a version
- **THEN** it names the features and fixes since the version before

#### Scenario: Internal change
- **WHEN** a commit of the type `docs` is part of a version
- **THEN** the changelog does not list it

### Requirement: Published image
The image SHALL be available for amd64 and arm64 under its full version, its minor version, `latest` and, from `1.0.0` on, its major version, and SHALL contain no other songs than those in the public repository.

#### Scenario: Raspberry Pi
- **WHEN** an operator starts the image on a computer with arm64
- **THEN** the app runs

#### Scenario: Tag of the major version
- **WHEN** version `1.3.0` is published
- **THEN** the tag `1` refers to it, and version `2.0.0` does not change that tag

#### Scenario: Songs in the image
- **WHEN** the image is started without a song folder
- **THEN** exactly the example songs of the repository are offered
