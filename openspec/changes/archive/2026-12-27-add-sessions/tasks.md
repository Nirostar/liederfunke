# Tasks

## 1. Server

- [x] 1.1 Add the session endpoint with roles, terms, last state and server time; verify with tests that use several clients, including a leader who returns after a takeover
- [x] 1.2 Limit messages, sessions and connections, check the origin, forget empty sessions and stop cleanly; verify with server tests
- [x] 1.3 Put `ws` into the Docker image and describe the reverse proxy and `PUBLIC_URL` in the README; verify that a session works in the container

## 2. Connection in the app

- [x] 2.1 Join, reconnect and leave with the session in the address, also without HTTPS; verify with unit and end-to-end tests and on a plain network address
- [x] 2.2 Measure latency and clock difference; verify with unit tests that use wrong clocks and delayed messages
- [x] 2.3 Run the player without sound from a received state at the current server time; verify with an end-to-end test that no sound starts

## 3. Leading and following

- [x] 3.1 Send song, key, tempo, prelude, verse and position of the leader; verify with an end-to-end test with two phones
- [x] 3.2 Hide the controls from followers and show verse and connection; verify with an end-to-end test
- [x] 3.3 Warn followers who go to another page, also with the back button of the phone; verify with an end-to-end test
- [x] 3.4 Return to the last session with a button, as follower and as leader, and hide it after 12 hours; verify with end-to-end tests
- [x] 3.5 Take over the lead with pause, changed address and message; verify with an end-to-end test, including a previous leader who was offline and one who reloads the page

## 4. Invitation

- [x] 4.1 Start and leave a session and show QR code, invitation and link for the lead; verify with an end-to-end test that reads the QR code
- [x] 4.2 Build the links from the address in the browser or from `PUBLIC_URL`, and say when other phones cannot reach it; verify with unit and server tests
- [x] 4.3 Add the texts in all languages; verify with the content test and at 320 pixels width
- [x] 4.4 Say when a session is not possible or the connection is missing; verify with end-to-end tests
