# Roadmap

Each step becomes its own OpenSpec change. The order is a suggestion.

## Known gaps in the viewer and player

- Not tested on real phones yet: sound on iPhones, screen wake lock, installation, loudness of guitar and piano.

## Free playing order

ABC names the sections of a tune with `P:A` and gives their order in the header, for example `P:ABAC`. abcjs does not play that order.

- "Rudolph" could use it: its second verse has words for only one pass of the repeat, so the song is written out now.
- It is more work than "D.C. al Fine" and "D.S. al Fine", because the app now counts verses as repetitions of the whole tune. The verse count, the buttons, the position, the prelude and the session protocol depend on that.

## Choosing verses

Sing only some verses of a song, in the order that people know. In "Stille Nacht", usually three of the six verses are sung. The song file already plays only 1, 6 and 2, and shows 3 to 5 as text, because their words are not aligned to the notes.

- Let the leader choose the verses for the evening, with a default in the song file, for example `% verses: 1, 6, 2`.
- To make all six available, the words of 3 to 5 must first be aligned to the notes.

## Rights

State in the song file whether a song is free and how that is known, for example `% rights: public domain; melody 1862, words 1875` or `% rights: protected; private use only`.

- Melody, words and arrangement each have their own term. In the EU it usually ends 70 years after the death of the author. Sources often disagree, so the field should name the source.
- The song check could demand the field and refuse protected songs in this repository.
- Who may permit printing or showing a protected song, such as its publisher, still has to be researched.

## Side menu

A side menu behind a burger button, as people know it from other apps on the phone. It leads to the library and lists the categories directly, later also the setlists.

- The categories are now in the song list. Decide whether they move to the menu or are in both places.
- On wide screens, the menu could stay open.
- At the bottom, it shows the version in small print and whether a newer one is available, with a link to its changelog.
- The app must not contact third parties, so the server asks GitHub for the newest release, not the phone. The operator can turn this off, and without internet the check is silent.

## Setlists

Choose songs and an order for an evening, swipe to the next song, also within a session.

- A setlist is public or private. Only its owner and the people whom the owner names can see a private one, and each of them either edits or only reads.
- A private setlist can be played in a session. Everybody in the session then sees its songs, but nobody finds the setlist by themselves.
- Storing setlists for people needs user accounts.

## User accounts

Simple accounts, so that setlists have owners, editors and readers, and songs are not open to everybody.

- Whoever is signed in sees all songs. Without an account, people see only the songs that are marked as public, for example with `% visibility: public` in the song file. A song without the mark is not public.
- Joining a session needs no account. Guests see the songs of the session while it lasts, also those that are not public, but not the rest of the library.
- The server must enforce this, because it now sends all songs to every phone at once. The phone of a guest must not keep a song of a session for offline use.
- Prefer a simple standard system to passwords of our own. Any provider for OpenID Connect would fit, for example Pocket ID, Authelia, Authentik or Keycloak. The songbook must still work without one. To decide: whether it then shows all songs, as now, or only the public ones.
- The server stores nothing so far. Setlists and their rights need a place outside the song folder, which stays read-only, for example an SQLite file. The update of a server must keep it.
- Setlists of the signed-in person should also open without reception.
- Editing songs needs the same login.

## Better accompaniment as MP3

- Build an MP3 on the first request, not in advance.
- Keep MP3s in a cache with a fixed maximum size, and drop the least recently used ones.
- The key covers the ABC text, the playback settings and the version of the renderer.
- Render with FluidSynth and a General MIDI sound font. An earlier trial worked well with piano for the melody, guitar and bass, soft strings for quiet songs, and bells where the song is about bells. A synthetic clarinet was disliked.
- A short prelude of a few bars helps singers to find the start.

## Signing in with OpenID Connect

Let people sign in through a service that the operator already has, such as Gitea. The change `add-accounts` must be finished first.

- It is a second door to the same account. Passwords keep working, also when the provider cannot be reached.
- An invitation is still needed, because many providers let anybody register.
- People who already have an account can connect it after signing in.
- Better Auth supports it. The service worker must not answer the return from the provider with the app.

## Import with local models

Turn a photo or scan into ABC, with a person correcting the result next to the original. Candidates from research in 2026:

| Tool      | Notes                                             |
| --------- | ------------------------------------------------- |
| LEGATO    | Image to ABC, but no lyrics                       |
| Audiveris | Established, MusicXML output, prefers clean scans |
| homr      | For photos taken with a phone                     |

Lyrics and chords probably need a separate text recognition step. Run the recognition in its own container, because it needs Python and maybe a GPU. Check the result automatically: bar lengths, syllable count against notes, abcjs warnings.

## Editing

Edit ABC in the app with a live preview. Saving commits to the song repository, so every change can be undone. This needs the user accounts, because the server has no login yet. The archived change `add-private-songs` describes how writing and git could work.
