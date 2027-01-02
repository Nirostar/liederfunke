# Tasks

Each group is a pull request of its own. The songs are only hidden in group 4, so that `main` works after every group. There is no release between groups 1 and 4.

## 1. Accounts on the server

- [x] 1.1 Add the data folder and Better Auth with `node:sqlite`; verify that the server refuses to start without a data folder, and that it contacts nobody
- [x] 1.2 Add links for the first account, invitations and new passwords, and the command for a locked-out administrator; verify that each works once and expires
- [x] 1.3 Add roles and blocking; verify each scenario of "Managing people" in server tests, also with requests that go around the app
- [x] 1.4 Limit attempts to sign in; verify with and without a reverse proxy, and with a forged address

## 2. App

- [x] 2.1 Add signing in and out to the side menu; verify with phone tests, also that signing out deletes the saved songs
- [x] 2.2 Add the pages for invitations and new passwords, and the administration; verify each scenario in phone tests
- [x] 2.3 Look at all new pages at 320 pixels in light and dark; verify that nothing is cut off and touch targets have at least 44 pixels
- [x] 2.4 Mark private and public songs in the lists and on the song page; verify in a phone test, and look at them in light and dark

## 3. Sessions

- [x] 3.1 Read and check `% visibility:`, and mark the example songs; verify with `npm run check-songs`
- [x] 3.2 Send songs that are not public to guests; verify in server tests that only signed-in leaders can share them, also after a takeover and a restart
- [x] 3.3 Show these songs to guests; verify in phone tests that they are neither in the menu nor in the storage of the browser, and disappear after leaving

## 4. Hiding songs and operation

- [x] 4.1 Filter `songs.json` by person; verify that the answer for visitors contains no other song and is marked as `private`
- [x] 4.2 Add `/data` to the image, `./data` to `deploy/compose.yaml` and a named volume to the `compose.yaml` for development, let `install.sh` create `./data` for the user of the container, keep `data` out of git and the image, and extend the README, including the question for the address, backup and the need for HTTPS; verify in CI that only the user of the container can read `./data`, that the server names the wrong owner of a folder created by Docker, and that accounts survive an update, `docker compose down` and a return to the previous version
- [x] 4.3 Update a server without a data folder; verify in CI that the previous version keeps running, and that `install.sh` then brings the new one
- [x] 4.4 Try invitation, sign-in and use without reception on a real iPhone and Android phone
