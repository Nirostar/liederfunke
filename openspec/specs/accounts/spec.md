# accounts Specification

## Purpose

Let people sign in to the songbook with an account of its own, so that they see the songs that are not public, and let administrators manage who has one.

## Requirements

### Requirement: Accounts without another service
The songbook SHALL manage accounts with a user name and a password by itself. It SHALL need neither e-mail nor another service for this. Accounts SHALL always be on.

#### Scenario: Songbook for everybody
- **WHEN** the operator has marked all songs as public
- **THEN** everybody can use all songs without signing in

#### Scenario: Server without internet
- **WHEN** only the songbook server can be reached
- **THEN** people can be invited and can sign in

### Requirement: First account
The server SHALL write a link for creating the first administrator to its log as long as there is no account.

#### Scenario: First start
- **WHEN** the operator opens the link from the log and chooses a user name and a password
- **THEN** the operator is signed in as administrator, and the link no longer works

#### Scenario: Administrator is locked out
- **WHEN** the last administrator has forgotten the password and the operator runs the command for this on the server
- **THEN** the command shows a link for a new password

### Requirement: Invitations
Only administrators SHALL be able to invite people. The app SHALL show an invitation as a QR code and as a link to copy. An invitation SHALL work once and for 7 days.

#### Scenario: Accepting an invitation
- **WHEN** a person opens the invitation and chooses a user name and a password
- **THEN** the person is signed in and sees all songs

#### Scenario: User name is taken
- **WHEN** the chosen user name already exists, regardless of upper and lower case
- **THEN** the app says so, and the invitation can still be used

#### Scenario: Invitation is no longer valid
- **WHEN** a person opens an invitation that was used or has expired
- **THEN** the app says so and does not create an account

#### Scenario: Registration without an invitation
- **WHEN** somebody asks the server for an account without an invitation
- **THEN** the server refuses

### Requirement: Signing in and out
The app SHALL offer to sign in and out in the side menu. A person SHALL stay signed in on a device until 400 days after the last use.

#### Scenario: Signing in
- **WHEN** a person signs in with user name and password
- **THEN** all songs appear without loading the page again, and the page that was open stays open

#### Scenario: Other address
- **WHEN** a person wants to sign in under another address than the one the operator has set
- **THEN** the app names the right address

#### Scenario: Wrong password
- **WHEN** the user name or the password is wrong
- **THEN** the app says that they do not match, without telling which of them is wrong

#### Scenario: Many attempts
- **WHEN** somebody tries many passwords in a short time
- **THEN** the server refuses further attempts for a while, and other people can still sign in

#### Scenario: Sign-in has ended
- **WHEN** the server no longer accepts the sign-in of a device
- **THEN** the app says so and offers to sign in again

### Requirement: Managing people
Administrators SHALL see all accounts, and SHALL be able to block and unblock them, appoint administrators and create a link for a new password. There SHALL always be an administrator who is not blocked.

#### Scenario: Forgotten password
- **WHEN** an administrator creates a link for a new password and the person uses it within a day
- **THEN** the new password works, and the person is signed out on all other devices

#### Scenario: Blocking a person
- **WHEN** an administrator blocks an account
- **THEN** its devices get only the public songs from the next contact with the server on

#### Scenario: Last administrator
- **WHEN** the only administrator who is not blocked tries to give up the role
- **THEN** the app refuses and says why

#### Scenario: Person without the role
- **WHEN** a person who is not an administrator asks the server for the accounts
- **THEN** the server refuses

### Requirement: Visibility of songs
The server SHALL give all songs only to people who are signed in, and everybody else only the songs with `% visibility: PUBLIC`.

#### Scenario: Visitor without an account
- **WHEN** a person who is not signed in opens the app
- **THEN** menu and search offer only the public songs, and the server has sent no others

#### Scenario: Song without the comment
- **WHEN** a song file does not state its visibility
- **THEN** only people who are signed in see the song

#### Scenario: Address of a song that is not public
- **WHEN** a person who is not signed in opens the address of a song that is missing for them
- **THEN** the app says that the song does not exist or needs an account, and offers to sign in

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
