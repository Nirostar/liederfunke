# Design

## Context

New project. Songs already exist as ABC 2.1 files with phrase-based line breaks and chord symbols. The app will be deployed as a Docker image. Import of scans and editing follow later and must not need a different way of storing songs.

## Goals / Non-Goals

**Goals:**
- One readable source file per song from which every view and sound is derived.
- A server small enough to replace or extend without touching the app.

**Non-Goals:**
- Engraving beyond lead sheets: one voice with lyrics and chords.
- Print layout.

## Decisions

**Songs are plain files, meant to live in their own git repository.** Text diffs well, history and backup come for free, and private songs stay apart from the public code. The server only reads a folder and does not know about git. A database was rejected because it adds operation effort and hides the songs from other ABC tools.

**All songs travel in one `songs.json` with their full ABC text.** A song is one to two kilobytes, so hundreds of songs are smaller than one photo. This gives full-text search and offline use of unopened songs without an index or a second request. If a library grows beyond a few thousand songs, the file can be split.

**Metadata is read from ABC in the client.** `T:` is title, `C:` composer. Language and lyricist have no ABC field and use the comments `% language:` and `% words:`, which other ABC tools ignore.

**abcjs renders and plays.** It is the only browser library that takes ABC directly and offers notation, transposition, playback timing and character positions. The character positions connect playback with both views. Verovio engraves better but has no player.

**Phrase line breaks of the source are kept.** Reflowing by bars would put breaks in the middle of phrases. Lines are scaled to the width of the screen instead. Only when a reader enlarges the notes and a phrase no longer fits, it is broken again at bar lines. A bar is never broken, so bars with many words limit how large the notes can get.

**Instrument samples are part of the app.** abcjs loads them from a third-party site by default, which fails offline. The samples are cut from FluidR3 GM (MIT licence) by `tools/soundfont_samples.py`.

**Angular with signals, Transloco for translations.** Translations are JSON files loaded at runtime, so switching needs no second build, unlike Angular's built-in localization.

**A Node server without runtime dependencies.** A static file server cannot list the song folder. The same function creates `songs.json` for the server and for static builds.

## Risks / Trade-offs

- [Service worker needs HTTPS] → The README tells operators to use a reverse proxy with a certificate.
- [iPhones mute web audio when the ring switch is on silent] → Documented in the README.
- [Samples add about 3 MB to the first visit] → Loaded in the background after the app starts.

## Later changes this design prepares

- **MP3s** are built on first request and kept in a cache with a fixed maximum size that drops the least recently used files. The key covers the ABC text, the playback settings and the version of the renderer, so an edited song never gets an outdated MP3. MP3s are never stored with the songs.
- **Editing and import** write ABC files into the song folder and commit them there.
