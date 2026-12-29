# Proposal

## Why

The app opens with a plain list of all songs. People who come back mostly want one of three things: a song they sang lately, a certain song, or to sing together. A home page offers these at once and gives the songbook a face.

## What Changes

- Add a home page with the logo, a large search, singing together, the songs opened last, and the categories as tiles.
- Move the list of all songs to its own address, `/songs`. The addresses of songs and the invitations to sessions stay as they are.
- Add the home page to the side menu.

The songs opened last are only stored on the device.

Out of scope: a public website that introduces Liederfunke.

## Capabilities

### New Capabilities

- `home-page`: Start with the most likely next steps.

### Modified Capabilities

- `song-library`: The list has its own address, and names the category that was chosen on the home page.

## Impact

Routes, a new page, small parts in the slices `song-library` and `sessions`, and the side menu.
