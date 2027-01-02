# Design

## Decisions

**The list is on the server, for people who are signed in.** Whoever adds songs should see what everybody misses. Visitors and guests of a session neither see nor change it, because the names of people are on it and anybody could fill it.

**The wishes are in the database of the accounts.** It is there already, is part of the backup and knows the names. The new table only adds to it, so the previous version still starts. A wish refers to the account.

**A wish without reception waits on the phone.** That is the main situation. The phone chooses the id of a wish, so sending it twice after a lost answer creates it once. Waiting wishes are sent when the app starts, when the network returns and when the list is opened. They belong to the person who wrote them, and are never sent for somebody else who signs in on the same device.

**The list itself is not stored on the phone.** Without reception it shows only the waiting wishes and says that there is no connection.

**A wish is one line of text.** Title, singer or a line of the lyrics: whatever the person remembers. Separate fields would only slow them down.

**The search hands over its words, and the person confirms them.** People often type only a part of the title, so the words land in the field and can be completed first.

**Only the author and administrators remove a wish.** The server decides and tells the app for every wish, so that the app offers only what works.

## Risks

- **The same song is wished twice.** People see the list below the field, and short texts cannot be compared reliably.
