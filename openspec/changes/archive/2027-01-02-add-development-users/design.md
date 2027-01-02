# Design

## Decisions

**The accounts last only as long as the setting.** Their passwords are short and known. If they stayed in the data folder, a folder that was once used for development would be open for good. The server therefore notes which names it has created, and deletes those that are no longer listed before it answers the first request. Their wishes stay without a name.

**An account of a person is never changed.** If a listed name already belongs to one, the server leaves it as it is and says so in the log.

**The name is noted before the account is created.** An interruption in between leaves a note without an account, not a weak account that nobody recognises.

**The first user is an administrator, the others are not.** Both roles can then be tested without a longer format.

**The rule for the length of passwords does not apply,** because `admin` is shorter than 8 characters.

**Only administrators see the warning.** They can change the setting, and visitors should not learn that there are easy passwords. Closing it lasts until the page is loaded again.

**`npm run serve` reads `server/development.env`.** Node does not replace variables that are already set. The image starts the server directly and never reads the file.
