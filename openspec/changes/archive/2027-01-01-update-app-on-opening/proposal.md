# Proposal

## Why

Phones keep the whole app, so that it works without reception. After an update of the server they still open the stored version, look for a new one only some seconds later, and show it the next time the app is opened. People therefore miss new versions, and a song file that needs the new app can be shown or played wrongly in the old one.

## What Changes

- Look for a new version on the server as soon as the app is opened, and again when it returns to the foreground.
- Open the stored version at once, as now. The search never delays or prevents that, and nobody sees an error if it fails.
- Change to the new version on its own if it is ready within a few seconds and the person has not done anything yet.
- Otherwise offer it in the side menu and on the home page. Without a tap, it comes the next time the app is opened.

Out of scope: a choice to stay on an old version, a list of changes in the app, and updating the server.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app-version`: The app updates itself when it is opened. Until now, the capability only shows versions.

## Impact

`web/src/app/app-version/`, the side menu, the home page, translations and a phone test with the service worker. The server stays as it is. Every opening asks the server for one small file. The first update to a version with this feature still needs the app to be opened twice.
