# app-version Specification

## Purpose

Let people see which version of the songbook runs, and whether a newer one is available.

## Requirements

### Requirement: Version of the app
The side menu SHALL show the version of the app in small print at the bottom, also without a network.

#### Scenario: Looking up the version
- **WHEN** a person opens the side menu
- **THEN** it shows the version at the bottom

#### Scenario: Development server
- **WHEN** a person opens the menu of a development server
- **THEN** the version is the last released one followed by `-dev`, for example `0.1.0-dev`

### Requirement: Hint at a newer version
The side menu SHALL say when a newer version than that of the server has been released, and link to its changes. The phone SHALL get this information only from its own server.

#### Scenario: Newer version
- **WHEN** version `0.3.0` is released, the server runs `0.2.0` and a person opens the side menu
- **THEN** the menu names version `0.3.0` and links to its changes

#### Scenario: Nothing to say
- **WHEN** the server runs the newest version, or it is not known which one that is
- **THEN** the menu shows only the version of the app, without an error
