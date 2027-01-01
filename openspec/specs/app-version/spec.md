# app-version Specification

## Purpose

Let people see which version of the songbook runs and whether a newer one is available, and bring new versions of the server to their phones.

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

### Requirement: Update when the app is opened
The app SHALL look for a new version on its server when it is opened. It SHALL change to that version on its own if the version is ready within 10 seconds, the person has not done anything yet, nothing is playing and the phone is not in a session.

#### Scenario: Opening after an update of the server
- **WHEN** the server has a new version and a person opens the app and waits
- **THEN** the same page appears again in the new version, without a tap

#### Scenario: Person is already busy
- **WHEN** the new version is ready after the person has tapped, typed or scrolled
- **THEN** the page stays as it is, and the app offers the new version

#### Scenario: During a session
- **WHEN** a phone that leads or follows a session finds a new version
- **THEN** the session continues undisturbed, and the app offers the new version

#### Scenario: The old version appears again
- **WHEN** the app has reloaded for a new version and the old one appears nevertheless
- **THEN** the app does not reload for that version again

### Requirement: Opening without the check
The search for a new version SHALL neither delay nor prevent the opening of the app.

#### Scenario: Without reception
- **WHEN** a person opens the app without a network
- **THEN** it opens as fast as without the search, and shows no error

#### Scenario: Server does not answer
- **WHEN** the server answers slowly, with an error or not at all
- **THEN** the stored version can be used at once, and the next opening looks again

### Requirement: Offer of a new version
The side menu and the home page SHALL offer a new version that is ready but not in use. The app SHALL also look for one when it returns to the foreground, at most once every 15 minutes, and SHALL then only offer it.

#### Scenario: Accepting the offer
- **WHEN** a person taps the offer
- **THEN** the same page opens in the new version

#### Scenario: Ignoring the offer
- **WHEN** a person ignores the offer and opens the app again later
- **THEN** it opens in the new version

#### Scenario: App that stayed open
- **WHEN** a person returns to an app that has been in the background since before the update
- **THEN** the app offers the new version and does not reload on its own
