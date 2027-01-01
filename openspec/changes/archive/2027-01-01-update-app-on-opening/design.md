# Design

## Context

Angular's service worker stores the app and answers from there. After a page is opened, it waits until the app has been idle for 5 seconds, or 30 at most, before it asks for `ngsw.json`. It then loads the changed files and uses them for the next page that is opened. `songs.json` already comes from the network first, so new songs can meet an old app.

## Decisions

**Use the check of the service worker.** `SwUpdate.checkForUpdate()` asks for `ngsw.json` at once, loads only files that changed, and reports the new version when it is complete. Comparing version numbers with a new address of the server would need a second source of truth, and would know about a version before its files are stored.

**The stored app starts first, and the check runs beside it.** Waiting for the network before the start would make the app slow or empty with bad reception, which is its main situation. A failed check is ignored, because the next opening repeats it.

**The app reloads on its own only when nobody loses anything.** All of these must be true:

- The app was opened less than 10 seconds ago.
- The person has not tapped, typed or scrolled.
- Nothing is playing, and the phone is not in a session.

The address stays the same, so the same page opens again. In every other case the app only offers the new version. A page that changes under the finger of a person who is singing is worse than an old version.

**One reload for each version.** The app notes the version for which it reloaded in the storage of the tab. If the old version appears again, the app offers the new one instead of reloading in a circle.

**Returning to the foreground only leads to an offer.** Installed apps often stay in memory for days and are not opened anew. The app checks when it becomes visible, at most once every 15 minutes, but the person may be in the middle of a song, so it does not reload.

**The offer stands in the menu and on the home page, not above a song.** It names no version number and is separate from the hint at a newer release. That hint is for operators and says that the server is old; this one says that the phone is.

## Alternatives

- **Load every page from the network first** (`navigationRequestStrategy: freshness`): every opening waits for the network, and with weak reception that can take long.
- **Only offer the new version:** safe, but people must notice it and tap. This is the smaller version if reloading turns out to disturb.

## Risks

- **The page flickers once after an update.** Updates are rare, and the 10 seconds limit it to the opening.
- **A slow connection misses the 10 seconds.** The offer and the next opening cover that.
- **Without HTTPS there is no service worker.** Browsers then ask the server for the page every time, so there is nothing to update.
