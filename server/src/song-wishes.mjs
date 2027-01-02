/** Missing songs that people who are signed in would like to have. */
export class SongWishes {
  constructor(database, { now = Date.now } = {}) {
    this.database = database;
    this.now = now;
    database.exec(`CREATE TABLE IF NOT EXISTS songWish (
      id TEXT PRIMARY KEY,
      text TEXT NOT NULL,
      createdBy TEXT NOT NULL,
      createdAt INTEGER NOT NULL
    ) STRICT`);
  }

  /** The newest first, as the person may see and change them. */
  listFor({ id, isAdministrator }) {
    return this.database
      .prepare(
        `SELECT songWish.id, text, createdBy, displayUsername AS addedBy
        FROM songWish LEFT JOIN user ON user.id = createdBy
        ORDER BY songWish.createdAt DESC, songWish.rowid DESC`,
      )
      .all()
      .map(({ createdBy, ...wish }) => ({
        ...wish,
        isRemovable: isAdministrator || createdBy === id,
      }));
  }

  /** A phone repeats a wish when it has not received the answer, so a known id changes nothing. */
  add(person, { id, text }) {
    this.database
      .prepare('INSERT OR IGNORE INTO songWish VALUES (?, ?, ?, ?)')
      .run(id, text, person.id, this.now());
  }

  authorOf(id) {
    return this.database.prepare('SELECT createdBy FROM songWish WHERE id = ?').get(id)?.createdBy;
  }

  remove(id) {
    this.database.prepare('DELETE FROM songWish WHERE id = ?').run(id);
  }
}
