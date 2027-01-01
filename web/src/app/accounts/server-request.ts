/** The codes of the server, and two for what goes wrong on the way. Each has a text in the translations. */
const REASONS = [
  'BLOCKED',
  'FAILED',
  'LAST_ADMINISTRATOR',
  'LINK_NOT_VALID',
  'NAME_NOT_VALID',
  'NAME_TAKEN',
  'NO_CONNECTION',
  'OTHER_ADDRESS',
  'PASSWORD_TOO_LONG',
  'PASSWORD_TOO_SHORT',
  'TOO_MANY_ATTEMPTS',
  'WRONG_NAME_OR_PASSWORD',
] as const;

export type Reason = (typeof REASONS)[number];

export class Refusal extends Error {
  constructor(readonly reason: Reason) {
    super(reason);
  }
}

/** Asks the server, or sends it a change if there is a body. Fails only with a `Refusal`. */
export async function askServer<T>(path: string, body?: object): Promise<T> {
  let response: Response;
  let answer: { error?: string };
  try {
    response = await fetch(`api/${path}`, {
      cache: 'no-store',
      ...(body && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
  } catch {
    throw new Refusal('NO_CONNECTION');
  }
  try {
    answer = await response.json();
  } catch {
    throw new Refusal('FAILED');
  }
  if (response.ok) return answer as T;
  throw new Refusal(REASONS.find((reason) => reason === answer.error) ?? 'FAILED');
}

export const reasonOf = (error: unknown): Reason =>
  error instanceof Refusal ? error.reason : 'FAILED';
