# Proposal

## Why

The app opens with a plain list of all songs. People who come back mostly want one of three things: a song they sang lately, a certain song, or to sing together. A home page offers these at once and gives the songbook a face.

## What Changes

- Add a home page with the logo, a large search, singing together and the songs opened last.
- Remove the page with the list of all songs and the choice of a category above it, because the side menu holds all songs in folders. The addresses of songs and the invitations to sessions stay as they are.
- Put the bar at the top and the side menu around all pages, so that the menu opens everywhere and holds the settings. The arrow back goes away.
- Give followers the menu. Choosing something there asks before it leaves the session.
- Add the home page and the way back to the last session to the side menu.

The songs opened last are only stored on the device.

Out of scope: a public website that introduces Liederfunke.

## Capabilities

### New Capabilities

- `home-page`: Start with the most likely next steps.

### Modified Capabilities

- `song-library`: The side menu takes the place of the list and its categories.
- `sessions`: The side menu also leads back to the last session, and followers have it too.

## Impact

Routes, a new page, small parts in the slices `song-library` and `sessions`, and the side menu.
