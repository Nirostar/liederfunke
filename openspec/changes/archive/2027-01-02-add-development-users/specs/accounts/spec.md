# accounts Specification

## ADDED Requirements

### Requirement: Users for development
The server SHALL create the accounts that `DEV_USERS` lists as `name:password`, separated by commas, when it starts. The first SHALL be an administrator. Without this setting there SHALL be no such accounts. The setting is not meant for production.

#### Scenario: Serving locally
- **WHEN** a developer runs `npm run serve` without setting `DEV_USERS`
- **THEN** signing in as `admin` with the password `admin` works

#### Scenario: Setting was removed
- **WHEN** the server starts and no longer lists a user that it had created
- **THEN** this account and its sign-ins no longer exist, and all other accounts stay

#### Scenario: Name belongs to a person
- **WHEN** a listed name already belongs to an account that a person has created
- **THEN** the account keeps its password and role, and the log says so

#### Scenario: Setting cannot be read
- **WHEN** an entry has no name, no password or a name that is not possible
- **THEN** the server does not start and names the setting, without showing the password

### Requirement: Warning about users for development
The app SHALL warn administrators below the top bar when the server has users for development. They SHALL be able to close the warning, and it SHALL return whenever the app is loaded again. The server SHALL also warn in its log.

#### Scenario: Closing the warning
- **WHEN** an administrator closes the warning and opens another page of the app
- **THEN** it stays closed until the app is loaded again

#### Scenario: Other people
- **WHEN** a person who is not an administrator uses the app
- **THEN** there is no warning, and the server does not tell about these users
