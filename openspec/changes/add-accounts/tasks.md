# Tasks

Each group is a pull request of its own. Accounts stay out of the README until group 4 is done.

## 1. Accounts on the server

- [ ] 1.1 Add the data folder, the settings and Better Auth with `node:sqlite`; verify that the server refuses incomplete settings, and that without `ACCOUNTS=on` no database is created
- [ ] 1.2 Add links for the first account, invitations and new passwords, and the command for a locked-out administrator; verify that each works once and expires
- [ ] 1.3 Add roles and blocking; verify each scenario of "Managing people" in server tests, also with requests that go around the app
- [ ] 1.4 Limit attempts to sign in; verify with and without a reverse proxy, and with a forged address

## 2. Visibility

- [ ] 2.1 Filter `songs.json` by person; verify that the answer for visitors contains no other song and is marked as `private`
- [ ] 2.2 Read and check `% visibility:`, and mark the example songs; verify with `npm run check-songs`

## 3. Sessions

- [ ] 3.1 Send songs that are not public to guests; verify in server tests that only signed-in leaders can share them, also after a takeover and a restart
- [ ] 3.2 Show these songs to guests; verify in phone tests that they are neither in the menu nor in the storage of the browser, and disappear after leaving

## 4. App and operation

- [ ] 4.1 Add signing in and out to the side menu; verify with phone tests, also that signing out deletes the saved songs
- [ ] 4.2 Add the pages for invitations and new passwords, and the administration; verify each scenario in phone tests
- [ ] 4.3 Look at all new pages at 320 pixels in light and dark; verify that nothing is cut off and touch targets have at least 44 pixels
- [ ] 4.4 Extend image, `deploy/` and README, including backup and the need for HTTPS; verify in CI that accounts survive an update and a return to the previous version
- [ ] 4.5 Try invitation, sign-in and use without reception on a real iPhone and Android phone

## 5. OpenID Connect

- [ ] 5.1 Add the provider to sign-in and invitations; verify all scenarios with a test provider in CI, also when it cannot be reached
- [ ] 5.2 Try it with a real Gitea and describe the setup in the README
