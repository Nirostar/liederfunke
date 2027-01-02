/** Reads `name:password` pairs. The messages never contain an entry, because it may be a password. */
export function readDevUsers(value) {
  const entries = (value ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  return entries.map((entry, index) => {
    const [, name, password] = /^([^:]+):(.+)$/.exec(entry) ?? [];
    if (!name)
      throw new Error(`DEV_USERS must contain name:password, but entry ${index + 1} does not`);
    return { name, password };
  });
}

/** Names of the accounts that exist only as long as the operator lists them. */
export class DevUserNames {
  constructor(database) {
    this.database = database;
    database.exec('CREATE TABLE IF NOT EXISTS devUser (username TEXT PRIMARY KEY) STRICT');
  }

  all() {
    return this.database
      .prepare('SELECT username FROM devUser')
      .all()
      .map(({ username }) => username);
  }

  add(username) {
    this.database.prepare('INSERT OR IGNORE INTO devUser VALUES (?)').run(username);
  }

  remove(username) {
    this.database.prepare('DELETE FROM devUser WHERE username = ?').run(username);
  }
}
