# Proposal

## Why

People know a side menu behind a burger button from other apps on the phone. The songbook needs a place for the ways into the library, now the categories and later the setlists. Nobody can see so far which version a server runs, or that a newer one exists.

## What Changes

- Add a side menu to the list of songs, with all songs and all categories. It opens with a burger button and closes with a swipe, a tap beside it, or Escape.
- Keep the menu open beside the list and the song on wide screens, where the burger button hides and shows it.
- Show the version of the app at the bottom of the menu, and whether a newer one is available.
- Let the server ask GitHub for the newest release, so that the phone still contacts no third party. The operator can turn this off.

The categories above the list stay, because they need only one tap. The page of a song keeps its way back in the corner instead of a burger button, because a narrow phone has no room for both.

Out of scope: setlists and user accounts.

## Capabilities

### New Capabilities

- `app-version`: See which version of the songbook runs and whether there is a newer one.

### Modified Capabilities

- `song-library`: The categories are also in a side menu.
- `self-hosting`: The operator can turn off the search for new versions.

## Impact

Library page, a new slice `app-version`, a shared side panel, the server with a new address `/newer-release.json`, the image, which now contains `package.json`, and the settings for servers.
