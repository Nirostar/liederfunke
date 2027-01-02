# song-wishes Specification

## Purpose

Let people write down a missing song the moment they notice it, so that whoever adds songs knows what is missing.

## ADDED Requirements

### Requirement: Shared wish list
The songbook SHALL have one list of missing songs that all people who are signed in share. The side menu SHALL lead to it. Every wish SHALL show who added it, and the newest SHALL be first.

#### Scenario: Wish of another person
- **WHEN** a person adds a wish and another one opens the list
- **THEN** the other one sees the wish with the name of the person who added it

#### Scenario: Not signed in
- **WHEN** a person who is not signed in uses the app or asks the server for the wishes
- **THEN** the app does not offer the list, and the server refuses

### Requirement: Writing down a missing song
A person who is signed in SHALL be able to add a wish in one line of up to 200 characters, also without reception. A wish that could not be sent SHALL stay on the device and be sent later under the name of the person who wrote it.

#### Scenario: Idea without reception
- **WHEN** a person without reception adds a wish
- **THEN** the list shows it as not sent yet, and it reaches the server once when the network returns or the app is opened again

#### Scenario: Another person on the same device
- **WHEN** a wish waits on a device and another person signs in there
- **THEN** the other person does not see it, and it is not sent in their name

#### Scenario: Nothing typed
- **WHEN** a person confirms an empty field
- **THEN** the list stays as it is

### Requirement: Wish from a search
When a search finds no song, the app SHALL offer people who are signed in to put the searched words on the wish list.

#### Scenario: Search on the home page
- **WHEN** a search on the home page finds nothing and the person chooses the wish list below it
- **THEN** the list opens with the searched words in the field, and the person can complete them

#### Scenario: Search in the menu
- **WHEN** a search in the menu finds nothing and the person opens the wish list
- **THEN** the searched words are in the field

### Requirement: Removing wishes
The person who added a wish and administrators SHALL be able to remove it. The server SHALL refuse this to everybody else.

#### Scenario: Song was added
- **WHEN** an administrator removes the wish of another person
- **THEN** it disappears for everybody

#### Scenario: Wish of somebody else
- **WHEN** a person who is not an administrator opens the list
- **THEN** the app offers to remove only their own wishes
