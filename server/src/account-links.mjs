import { createHash, randomBytes } from 'node:crypto';

const DAY = 24 * 60 * 60 * 1000;
const VALID_FOR = { invitation: 7 * DAY, password: DAY };
/** SQLite has no dates, and this is later than every time that is compared with it. */
const NEVER = Number.MAX_SAFE_INTEGER;

const hashOf = (secret) => createHash('sha256').update(secret).digest('base64url');

/** Links that work once: for the first account, for invitations and for new passwords. */
export class AccountLinks {
  constructor(database, { publicUrl, now = Date.now }) {
    this.database = database;
    this.now = now;
    this.page = new URL('link', publicUrl.replace(/\/?$/, '/')).href;
    database.exec(`CREATE TABLE IF NOT EXISTS accountLink (
      hash TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      accountId TEXT,
      createdBy TEXT,
      expiresAt INTEGER NOT NULL
    ) STRICT`);
  }

  /** A server that starts again cannot show the previous link, because it only knows its hash. */
  forFirstAccount() {
    this.database.prepare("DELETE FROM accountLink WHERE type = 'first'").run();
    return this.#create({ type: 'first' });
  }

  forInvitation(createdBy) {
    return this.#create({ type: 'invitation', createdBy });
  }

  forNewPassword(accountId, createdBy = null) {
    this.forgetPasswordLinksOf(accountId);
    return this.#create({ type: 'password', accountId, createdBy });
  }

  find(secret) {
    return this.database
      .prepare('SELECT * FROM accountLink WHERE hash = ? AND expiresAt > ?')
      .get(hashOf(secret), this.now());
  }

  /** Returns the link to only one of several requests that use it at the same time. */
  take(secret) {
    return this.database
      .prepare('DELETE FROM accountLink WHERE hash = ? AND expiresAt > ? RETURNING *')
      .get(hashOf(secret), this.now());
  }

  /** Makes a link usable again whose use has failed. */
  giveBack({ hash, type, accountId, createdBy, expiresAt }) {
    this.database
      .prepare('INSERT INTO accountLink VALUES (?, ?, ?, ?, ?)')
      .run(hash, type, accountId, createdBy, expiresAt);
  }

  forgetPasswordLinksOf(accountId) {
    this.database.prepare('DELETE FROM accountLink WHERE accountId = ?').run(accountId);
  }

  forgetLinksCreatedBy(accountId) {
    this.database.prepare('DELETE FROM accountLink WHERE createdBy = ?').run(accountId);
  }

  #create({ type, accountId = null, createdBy = null }) {
    this.database.prepare('DELETE FROM accountLink WHERE expiresAt <= ?').run(this.now());
    const secret = randomBytes(24).toString('base64url');
    const expiresAt = type in VALID_FOR ? this.now() + VALID_FOR[type] : NEVER;
    this.giveBack({ hash: hashOf(secret), type, accountId, createdBy, expiresAt });
    return `${this.page}#${secret}`;
  }
}
