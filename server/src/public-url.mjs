/** Reads the address of the songbook, which invitations and signing in depend on. */
export function readPublicUrl(value) {
  if (!value) return undefined;
  if (!URL.canParse(value) || !/^https?:$/.test(new URL(value).protocol))
    throw new Error(`PUBLIC_URL must begin with http:// or https://, but it is "${value}"`);
  return new URL(value).href;
}

export const publicUrlOrDefault = (value, port = 8080) =>
  readPublicUrl(value) ?? `http://localhost:${port}/`;

/** What the operator should know about the address, or null. */
export function adviceAbout(value, port) {
  const { protocol, hostname, origin } = new URL(publicUrlOrDefault(value, port));
  if (!value)
    return `PUBLIC_URL is not set. Signing in only works at ${origin}. Set it to the address that people open.`;
  if (protocol === 'http:' && hostname !== 'localhost')
    return `PUBLIC_URL is ${origin}, without HTTPS. Others in the same network can read the passwords.`;
  return null;
}
