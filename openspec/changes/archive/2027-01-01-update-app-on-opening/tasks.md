# Tasks

## 1. Finding and using a new version

- [x] 1.1 Look for a new version on opening and on returning to the foreground; verify with unit tests, including a failed check and the pause of 15 minutes
- [x] 1.2 Reload once if nobody is busy; verify with unit tests for a tap, scrolling, playback, a session, 10 seconds and a second reload for the same version

## 2. Offer

- [x] 2.1 Offer the new version in the side menu and on the home page, in all languages; verify at a width of 320 pixels, in light and dark, with a touch target of at least 44 pixels
- [x] 2.2 Keep the offer apart from the hint at a newer release; verify with both shown at once

## 3. With the real service worker

- [x] 3.1 Replace the build of a running server by a newer one; verify with a phone test that the app changes on opening, and that it only offers the version after a tap
- [x] 3.2 Open the stored app without a network and with a server that does not answer; verify with a phone test that it is usable at once and shows no error
- [x] 3.3 Describe in the README when phones get a new version
