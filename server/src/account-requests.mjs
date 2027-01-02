import { Refusal } from './accounts.mjs';

const LONGEST_BODY = 4096;
const ACCOUNT = /^\/api\/accounts\/([^/]+)(\/new-password)?$/;
const REMOVED_WISH = /^\/api\/wishes\/([^/]+)\/remove$/;
const WISH_ID = /^[0-9a-f]{32}$/;
const LONGEST_WISH = 200;

async function readBody(request) {
  if (!/^application\/json\b/.test(request.headers['content-type'] ?? ''))
    throw new Refusal(415, 'NOT_VALID');
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > LONGEST_BODY) throw new Refusal(413, 'NOT_VALID');
    chunks.push(chunk);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString());
    if (body && typeof body === 'object') return body;
  } catch {
    // The refusal says enough.
  }
  throw new Refusal(400, 'NOT_VALID');
}

const isBooleanOrMissing = (value) => value === undefined || typeof value === 'boolean';

/** Answers everything below `/api/`. Better Auth itself is not reachable, only what the app needs. */
export function accountRequests(accounts, { publicUrl, trustedProxies = [] }) {
  const { origin } = new URL(publicUrl);
  let hasWarnedAboutProxy = trustedProxies.length > 0;

  /** All people behind an unknown proxy share its attempts, so one of them could lock out the others. */
  function warnAboutUnknownProxy(request) {
    if (hasWarnedAboutProxy || !request.headers['x-forwarded-for']) return;
    hasWarnedAboutProxy = true;
    console.warn(
      `Attempts to sign in come through a proxy. If it is yours, set TRUSTED_PROXIES to its address, which is ${request.socket.remoteAddress}`,
    );
  }

  const clientOf = (request) => ({
    cookie: request.headers.cookie,
    address: request.socket.remoteAddress,
    forwardedFor: request.headers['x-forwarded-for'],
  });

  async function demandPerson(request) {
    const { person } = await accounts.personWith(request.headers.cookie);
    if (!person) throw new Refusal(401, 'NOT_SIGNED_IN');
    return person;
  }

  async function demandAdministrator(request) {
    const person = await demandPerson(request);
    if (!person.isAdministrator) throw new Refusal(403, 'NOT_AN_ADMINISTRATOR');
    return person;
  }

  async function whoAmI(request) {
    const { person, cookies } = await accounts.personWith(request.headers.cookie, {
      refresh: true,
    });
    const shown = person && { name: person.name, isAdministrator: person.isAdministrator };
    const warning = person?.isAdministrator && { hasDevUsers: accounts.hasDevUsers() };
    return { body: { person: shown, address: publicUrl, ...warning }, cookies };
  }

  const changes = {
    '/api/sign-in': async (request) => {
      warnAboutUnknownProxy(request);
      const { name, password } = await readBody(request);
      return accounts.signIn(name, password, clientOf(request));
    },
    '/api/sign-out': (request) => accounts.signOut(clientOf(request)),
    '/api/link': async (request) => ({
      body: accounts.describeLink((await readBody(request)).secret),
    }),
    '/api/link/use': async (request) => {
      const { secret, ...choice } = await readBody(request);
      return accounts.useLink(secret, choice);
    },
    '/api/invitations': async (request) => {
      const { id } = await demandAdministrator(request);
      return { body: { link: accounts.links.forInvitation(id) } };
    },
    '/api/wishes': async (request) => {
      const { id, text } = await readBody(request);
      const person = await demandPerson(request);
      const wish = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
      if (typeof id !== 'string' || !WISH_ID.test(id) || !wish || wish.length > LONGEST_WISH)
        throw new Refusal(400, 'NOT_VALID');
      accounts.wishes.add(person, { id, text: wish });
      return wishesFor(person);
    },
  };

  const wishesFor = (person) => ({ body: { wishes: accounts.wishes.listFor(person) } });

  async function removeWish(request, id) {
    const person = await demandPerson(request);
    const author = accounts.wishes.authorOf(id);
    if (author && author !== person.id && !person.isAdministrator)
      throw new Refusal(403, 'NOT_YOUR_WISH');
    accounts.wishes.remove(id);
    return wishesFor(person);
  }

  async function changeAccount(request, id, wantsNewPassword) {
    const administrator = await demandAdministrator(request);
    if (wantsNewPassword)
      return { body: { link: accounts.linkForNewPassword(id, administrator.id) } };
    const { isAdministrator, isBlocked } = await readBody(request);
    if (!isBooleanOrMissing(isAdministrator) || !isBooleanOrMissing(isBlocked))
      throw new Refusal(400, 'NOT_VALID');
    // Somebody may have taken the role away while the body arrived.
    await demandAdministrator(request);
    accounts.change(id, { isAdministrator, isBlocked });
    return { body: { accounts: accounts.list() } };
  }

  async function answer(request, pathname) {
    if (request.method === 'GET') {
      if (pathname === '/api/me') return whoAmI(request);
      if (pathname === '/api/wishes') return wishesFor(await demandPerson(request));
      if (pathname === '/api/accounts') {
        await demandAdministrator(request);
        return { body: { accounts: accounts.list() } };
      }
      throw new Refusal(404, 'NOT_FOUND');
    }
    if (request.method !== 'POST') throw new Refusal(405, 'NOT_VALID');
    if (request.headers.origin !== origin) throw new Refusal(403, 'OTHER_ADDRESS');
    if (Object.hasOwn(changes, pathname)) return changes[pathname](request);
    const [, wish] = REMOVED_WISH.exec(pathname) ?? [];
    if (wish) return removeWish(request, wish);
    const [, id, newPassword] = ACCOUNT.exec(pathname) ?? [];
    if (!id) throw new Refusal(404, 'NOT_FOUND');
    return changeAccount(request, id, Boolean(newPassword));
  }

  return async (request, response, pathname) => {
    let status = 200;
    let result;
    try {
      result = await answer(request, pathname);
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      status = error.status;
      result = { body: { error: error.code } };
      // The rest of a refused body is not read, so the connection cannot be used again.
      if (!request.complete) response.setHeader('Connection', 'close');
    }
    const { body = {}, cookies = [] } = result;
    if (cookies.length) response.setHeader('Set-Cookie', cookies);
    response
      .writeHead(status, {
        'Cache-Control': 'no-store',
        'Content-Type': 'application/json; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      })
      .end(JSON.stringify(body));
  };
}
