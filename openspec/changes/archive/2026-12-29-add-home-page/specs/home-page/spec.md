# home-page Specification

## Purpose

Greet people and lead them quickly to what they most likely want to do next.

## ADDED Requirements

### Requirement: Home page
The app SHALL open with a home page that offers a search, singing together and the songs opened last. The side menu SHALL offer all songs, so the home page does not list them.

#### Scenario: Searching
- **WHEN** a person types into the search of the home page
- **THEN** the matching songs take the place of the other offers, and these return when the search is empty

#### Scenario: Returning from a song that was found
- **WHEN** a person opens a song from the search and uses the back button of the phone
- **THEN** the same results are shown

#### Scenario: Wide screen
- **WHEN** the side menu is visible beside the home page
- **THEN** its search takes the place of the one on the page

#### Scenario: Following a leader
- **WHEN** a person opens an invitation and the leader has not opened a song yet
- **THEN** the page says that it waits for the leader, and offers to leave the session

### Requirement: Songs opened last
The home page SHALL show the last five songs that were opened on this device, the newest first. They SHALL not be sent to the server.

#### Scenario: Coming back
- **WHEN** a person opened two songs and returns to the home page
- **THEN** both are shown, the second one first

#### Scenario: Nothing opened yet
- **WHEN** no song was opened on this device, or the opened ones no longer exist
- **THEN** the home page does not mention them

### Requirement: Singing together from the home page
The home page SHALL offer to start a session, and to return to the last one if there is one.

#### Scenario: Starting
- **WHEN** a person starts a session on the home page
- **THEN** the invitation is shown there
