import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { betterAuth } from 'better-auth';
import { APIError } from 'better-auth/api';
import { getMigrations } from 'better-auth/db/migration';
import { username } from 'better-auth/plugins/username';
import { AccountLinks } from './account-links.mjs';
import {
  backUpDatabase,
  openDatabase,
  prepareDataFolder,
  readOrCreateSecret,
} from './data-folder.mjs';
import { DevUserNames } from './dev-users.mjs';
import { SongWishes } from './song-wishes.mjs';

const DAY = 24 * 60 * 60;
/** Browsers do not keep cookies longer. */
const SIGNED_IN_FOR = 400 * DAY;
const SIGN_IN_PATH = '/sign-in/username';
const SIGN_IN_ATTEMPTS = { window: 60, max: 10 };
const PASSWORD_LENGTH = { min: 8, max: 128 };
const NAME_LENGTH = { min: 2, max: 30 };
const NAME = /^[\p{L}\p{M}\p{N}._-]+( [\p{L}\p{M}\p{N}._-]+)*$/u;

/** A request that cannot be fulfilled, with a code that the app explains. */
export class Refusal extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

const readableName = (name) => name.normalize('NFKC').trim();
const usernameOf = (name) => readableName(name).toLowerCase();

function isValidName(name) {
  const { length } = [...name];
  return length >= NAME_LENGTH.min && length <= NAME_LENGTH.max && NAME.test(name);
}

function demandValidPassword(password) {
  if (typeof password !== 'string' || password.length < PASSWORD_LENGTH.min)
    throw new Refusal(400, 'PASSWORD_TOO_SHORT');
  if (password.length > PASSWORD_LENGTH.max) throw new Refusal(400, 'PASSWORD_TOO_LONG');
}

function optionsFor({ database, secret, publicUrl, trustedProxies }) {
  return {
    appName: 'Liederfunke',
    baseURL: new URL(publicUrl).origin,
    basePath: '/api/auth',
    secret,
    database,
    telemetry: { enabled: false },
    logger: { level: 'error' },
    plugins: [
      username({
        minUsernameLength: NAME_LENGTH.min,
        maxUsernameLength: NAME_LENGTH.max,
        usernameValidator: isValidName,
        usernameNormalization: usernameOf,
      }),
    ],
    user: {
      additionalFields: {
        isAdministrator: { type: 'boolean', required: true, defaultValue: false, input: false },
        isBlocked: { type: 'boolean', required: true, defaultValue: false, input: false },
      },
    },
    session: { expiresIn: SIGNED_IN_FOR, updateAge: DAY },
    rateLimit: {
      enabled: true,
      storage: 'memory',
      customRules: { [SIGN_IN_PATH]: SIGN_IN_ATTEMPTS },
    },
    advanced: {
      cookiePrefix: 'liederfunke',
      ipAddress: { ipAddressHeaders: ['x-forwarded-for'], trustedProxies },
    },
    databaseHooks: {
      session: {
        create: {
          async before({ userId }, context) {
            const user = await context.context.internalAdapter.findUserById(userId);
            if (user.isBlocked) throw new APIError('FORBIDDEN', { code: 'BLOCKED' });
          },
        },
      },
    },
  };
}

async function updateTables(options, database, dataFolder) {
  const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(options);
  if (toBeCreated.length + toBeAdded.length === 0) return;
  const isNew = database.prepare('SELECT count(*) AS count FROM sqlite_schema').get().count === 0;
  if (!isNew) await backUpDatabase(database, dataFolder);
  await runMigrations();
}

/** Who somebody is, and who may manage the others. */
export async function openAccounts({ dataFolder, publicUrl, trustedProxies = [], now }) {
  await prepareDataFolder(dataFolder);
  const secret = await readOrCreateSecret(dataFolder);
  const database = await openDatabase(dataFolder);
  const options = optionsFor({ database, secret, publicUrl, trustedProxies });
  await updateTables(options, database, dataFolder);
  const auth = betterAuth(options);
  const context = await auth.$context;
  const links = new AccountLinks(database, { publicUrl, now });
  const wishes = new SongWishes(database, { now });
  const devUserNames = new DevUserNames(database);
  let hasDevUsers = false;

  const accountWith = (id) =>
    database.prepare('SELECT id, isAdministrator, isBlocked FROM user WHERE id = ?').get(id);

  function demandAccount(id) {
    const account = accountWith(id);
    if (!account) throw new Refusal(404, 'NO_ACCOUNT');
    return account;
  }

  const hasAccounts = () => database.prepare('SELECT count(*) AS count FROM user').get().count > 0;

  function demandAnotherAdministrator(id) {
    const others = database
      .prepare(
        'SELECT count(*) AS count FROM user WHERE isAdministrator = 1 AND isBlocked = 0 AND id <> ?',
      )
      .get(id).count;
    if (others === 0) throw new Refusal(409, 'LAST_ADMINISTRATOR');
  }

  const signedOutCookies = { cookies: [] };

  /** The address is that of the connection, or the one that a trusted proxy names. */
  function headersFor({ cookie, address, forwardedFor }) {
    const chain = trustedProxies.length && forwardedFor ? `${forwardedFor}, ${address}` : address;
    return new Headers({
      'content-type': 'application/json',
      origin: new URL(publicUrl).origin,
      ...(address && { 'x-forwarded-for': chain }),
      ...(cookie && { cookie }),
    });
  }

  function request(path, client, body) {
    const url = `${new URL(publicUrl).origin}/api/auth${path}`;
    const headers = headersFor(client);
    return auth.handler(new Request(url, { method: 'POST', headers, body: JSON.stringify(body) }));
  }

  async function signIn(name, password, client) {
    if (typeof name !== 'string' || typeof password !== 'string')
      throw new Refusal(400, 'NOT_VALID');
    const credentials = { username: readableName(name), password };
    const response = await request(SIGN_IN_PATH, client, credentials);
    if (response.status === 429) throw new Refusal(429, 'TOO_MANY_ATTEMPTS');
    if (response.status === 403) throw new Refusal(403, 'BLOCKED');
    if (response.status >= 500) throw new Error(`Signing in failed: ${response.status}`);
    if (!response.ok) throw new Refusal(401, 'WRONG_NAME_OR_PASSWORD');
    return { cookies: response.headers.getSetCookie() };
  }

  /** For somebody who has just proved with a link who they are. */
  async function signInWithoutLimit(name, password) {
    const { headers } = await auth.api.signInUsername({
      body: { username: name, password },
      returnHeaders: true,
    });
    return { cookies: headers.getSetCookie() };
  }

  async function createAccount(name, password, isAdministrator) {
    const readable = typeof name === 'string' ? readableName(name) : '';
    if (!isValidName(readable)) throw new Refusal(400, 'NAME_NOT_VALID');
    const hash = await context.password.hash(password);
    let user;
    try {
      user = await context.internalAdapter.createUser({
        name: readable,
        username: readable,
        displayUsername: readable,
        email: `${randomUUID()}@liederfunke.invalid`,
        emailVerified: false,
        isAdministrator,
        isBlocked: false,
      });
    } catch (error) {
      const isTaken =
        error.body?.code === 'USERNAME_IS_ALREADY_TAKEN' || /UNIQUE/.test(error.message);
      throw isTaken ? new Refusal(409, 'NAME_TAKEN') : error;
    }
    try {
      await context.internalAdapter.linkAccount({
        userId: user.id,
        accountId: user.id,
        providerId: 'credential',
        password: hash,
      });
    } catch (error) {
      await context.internalAdapter.deleteUser(user.id);
      throw error;
    }
    return readable;
  }

  async function replacePassword(accountId, password) {
    const { username: name } = await context.internalAdapter.findUserById(accountId);
    await context.internalAdapter.updatePassword(accountId, await context.password.hash(password));
    await context.internalAdapter.deleteUserSessions(accountId);
    return name;
  }

  const accountNamed = (username) =>
    database.prepare('SELECT id FROM user WHERE username = ?').get(username);

  async function deleteDevUser(username) {
    const account = accountNamed(username);
    if (account) {
      links.forgetPasswordLinksOf(account.id);
      links.forgetLinksCreatedBy(account.id);
      await context.internalAdapter.deleteUser(account.id);
    }
    devUserNames.remove(username);
  }

  async function hasPassword(accountId, password) {
    const { password: hash } = database
      .prepare("SELECT password FROM account WHERE userId = ? AND providerId = 'credential'")
      .get(accountId);
    return context.password.verify({ hash, password });
  }

  async function createOrUpdateDevUser({ name, password }, isAdministrator) {
    const username = usernameOf(name);
    const account = accountNamed(username);
    if (!account) {
      // An interruption must not leave an account with an easy password that nobody recognises.
      devUserNames.add(username);
      await createAccount(name, password, isAdministrator);
    } else if (!devUserNames.all().includes(username)) {
      console.warn(
        `DEV_USERS does not change the account ${name}, because a person has created it`,
      );
    } else if (!(await hasPassword(account.id, password))) {
      await replacePassword(account.id, password);
    }
  }

  return {
    links,
    wishes,
    hasAccounts,
    hasDevUsers: () => hasDevUsers,

    /** Creates the listed users, and deletes those of an earlier start that are no longer listed. */
    async setDevUsers(users) {
      const invalid = users.findIndex(({ name }) => !isValidName(readableName(name)));
      if (invalid >= 0)
        throw new Error(`DEV_USERS has a name that is not possible in entry ${invalid + 1}`);
      const listed = users.map(({ name }) => usernameOf(name));
      for (const username of devUserNames.all())
        if (!listed.includes(username)) await deleteDevUser(username);
      for (const [index, user] of users.entries()) await createOrUpdateDevUser(user, index === 0);
      hasDevUsers = users.length > 0;
    },

    /** The person to whom the cookie belongs, or null. */
    async personWith(cookie, { refresh = false } = {}) {
      if (!cookie) return { person: null, ...signedOutCookies };
      const { headers, response } = await auth.api.getSession({
        headers: new Headers({ cookie }),
        query: { disableRefresh: !refresh },
        returnHeaders: true,
      });
      const user = response?.user;
      const person =
        user && !user.isBlocked
          ? { id: user.id, name: user.displayUsername, isAdministrator: user.isAdministrator }
          : null;
      return { person, cookies: headers.getSetCookie() };
    },

    signIn,

    async signOut(client) {
      const response = await request('/sign-out', client, {});
      if (!response.ok) throw new Error(`Signing out failed: ${response.status}`);
      return { cookies: response.headers.getSetCookie() };
    },

    describeLink(secret) {
      const link = typeof secret === 'string' ? links.find(secret) : undefined;
      if (!link) throw new Refusal(404, 'LINK_NOT_VALID');
      const account =
        link.accountId &&
        database.prepare('SELECT displayUsername FROM user WHERE id = ?').get(link.accountId);
      return { type: link.type, name: account?.displayUsername ?? null };
    },

    async useLink(secret, { name, password }) {
      const link = typeof secret === 'string' ? links.take(secret) : undefined;
      if (!link) throw new Refusal(404, 'LINK_NOT_VALID');
      let signInName;
      try {
        demandValidPassword(password);
        signInName =
          link.type === 'password'
            ? await replacePassword(link.accountId, password)
            : await createAccount(name, password, link.type === 'first');
      } catch (error) {
        links.giveBack(link);
        throw error;
      }
      return signInWithoutLimit(signInName, password);
    },

    list() {
      return database
        .prepare(
          'SELECT id, displayUsername AS name, isAdministrator, isBlocked FROM user ORDER BY username',
        )
        .all()
        .map((account) => ({
          ...account,
          isAdministrator: account.isAdministrator === 1,
          isBlocked: account.isBlocked === 1,
        }));
    },

    /** The check and the change happen without a pause, so two requests cannot remove the last two administrators. */
    change(id, { isAdministrator, isBlocked }) {
      const account = demandAccount(id);
      const losesRights = isAdministrator === false || isBlocked === true;
      if (losesRights && account.isAdministrator && !account.isBlocked)
        demandAnotherAdministrator(id);
      if (isAdministrator !== undefined)
        database
          .prepare('UPDATE user SET isAdministrator = ? WHERE id = ?')
          .run(Number(isAdministrator), id);
      if (isBlocked !== undefined)
        database.prepare('UPDATE user SET isBlocked = ? WHERE id = ?').run(Number(isBlocked), id);
      if (losesRights) links.forgetLinksCreatedBy(id);
      if (isBlocked) {
        links.forgetPasswordLinksOf(id);
        database.prepare('DELETE FROM session WHERE userId = ?').run(id);
      }
    },

    linkForNewPassword(id, createdBy) {
      if (demandAccount(id).isBlocked) throw new Refusal(409, 'BLOCKED');
      return links.forNewPassword(id, createdBy);
    },

    close: () => database.close(),
  };
}

/** Reads the addresses of reverse proxies, whose word about the address of a person counts. */
export function readTrustedProxies(value) {
  const entries = (value ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  for (const entry of entries) {
    const [address, bits, ...rest] = entry.split('/');
    const longest = { 4: 32, 6: 128 }[isIP(address)];
    const hasValidRange = bits === undefined || (/^\d+$/.test(bits) && Number(bits) <= longest);
    if (!longest || !hasValidRange || rest.length)
      throw new Error(`TRUSTED_PROXIES must contain addresses or ranges, but not "${entry}"`);
  }
  return entries;
}
