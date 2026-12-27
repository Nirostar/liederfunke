# Tasks

## 1. Songs and server

- [x] 1.1 Add five example songs in the public domain with sources; verify that abcjs parses them without warnings
- [x] 1.2 Read a song folder into `songs.json` for server and static build; verify with unit tests for subfolders, other files and duplicate names
- [x] 1.3 Serve app and songs without runtime dependencies; verify with tests for path traversal, caching and added files
- [x] 1.4 Add instrument samples and the script that creates them; verify that every note the songs need in all keys exists

## 2. Library and languages

- [x] 2.1 Parse metadata and lyrics from ABC; verify with unit tests
- [x] 2.2 Show, search and open songs; verify with an end-to-end test on a phone screen
- [x] 2.3 Add English and German and a language choice; verify that all languages have the same keys

## 3. Viewer

- [x] 3.1 Show sheet music at any width from 320 pixels; verify in an end-to-end test that nothing overflows
- [x] 3.2 Show lyrics with chords for every verse; verify with unit tests
- [ ] 3.3 Transpose, resize, choose the appearance and keep the screen on; verify with end-to-end tests

## 4. Player

- [x] 4.1 Play, pause, seek and change tempo; verify with an end-to-end test
- [ ] 4.2 Play all verses, highlight and scroll; verify with an end-to-end test
- [x] 4.3 Mute the melody; verify that the chords still sound

## 5. Offline and deployment

- [x] 5.1 Make the app installable and complete offline; verify by playing an unopened song without network
- [x] 5.2 Add a Docker image; verify that it starts and offers a mounted song folder
- [x] 5.3 Document use, operation and contribution in the README

## Open points for the unchecked tasks

- 3.3 is implemented. Only transposing has an end-to-end test. Resizing, the appearance and the screen lock still need one.
- 4.2 is implemented. Playing all verses and highlighting are tested. Scrolling along still needs a test with a song longer than the screen.
