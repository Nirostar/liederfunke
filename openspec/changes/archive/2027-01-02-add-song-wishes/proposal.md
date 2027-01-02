# Proposal

## Why

People notice that a song is missing while they are singing, not while they sit at the computer and can add it. Without a place to write it down at once, the idea is forgotten, and whoever adds songs does not learn what the others miss.

## What Changes

- The side menu leads people who are signed in to a wish list that all of them share. They write down a missing song in one line.
- Every wish shows who added it.
- A search without a result offers to put the searched words on the list.
- A wish that is written down without reception waits on the phone and is sent later.
- Whoever added a wish can remove it, and administrators can remove every wish.

Out of scope: votes, comments, and removing a wish on its own when the song was added.

## Capabilities

### New Capabilities

- `song-wishes`: A shared list of missing songs.

### Modified Capabilities

None.

## Impact

A new slice `web/src/app/song-wishes/`, the side menu, the home page and translations. The server gets a table in the database of the accounts and routes below `/api/wishes`. The requests to the server move from `accounts/` to `common/`, because two slices need them now. Operators have nothing to do.
