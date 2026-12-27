# Filter by category

## Why

One songbook can hold Christmas carols, hymns, campfire songs and children's songs. The occasion decides which of them people look for, but the list only offers a search.

## What Changes

- Song files name their categories in a comment, for example `% category: Weihnachtslieder, Kirchenlieder`
- The song list offers these categories, and shows only the songs of the chosen one
- The song check demands the comment. `NONE` stands for a song without a category

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `song-library`: filter by category
- `self-hosting`: check of the category

## Impact

- `src/app/library/`, `song.ts`, `song-library.ts`, `server/check-songs.mjs`, all song files, README
