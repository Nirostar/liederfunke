# Proposal

## Why

A group that sings together wants every phone to show the same song at the same place. Today everybody searches for the song alone, and several phones that play at once are out of step.

## What Changes

- Start a session and invite others with a QR code or a link.
- All phones in a session show the song, key, verse and position of the leader.
- Only the phone of the leader plays sound. Followers have no controls for playback.
- Return to the last session with one button.
- Hand over the lead with a second link. The previous leader becomes a follower and is told so.
- Add a WebSocket endpoint to the server, which passes the state of the leader to the followers.

Out of scope: user accounts, protection against people who guess or pass on the link, set lists, chat, and sound on several phones at once.

## Capabilities

### New Capabilities

- `sessions`: Several phones follow one leader.

### Modified Capabilities

- `self-hosting`: The server also carries sessions, without storing them.

## Impact

Server with its first runtime dependency (`ws`), Docker image, reverse proxy instructions, a QR code library in the app, routing, player, player bar, library page, translations, and tests with several browsers.
