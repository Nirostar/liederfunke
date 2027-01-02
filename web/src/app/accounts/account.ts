import { DestroyRef, inject, Service, signal } from '@angular/core';
import { storedSignal } from '../common/stored-signal';
import { askServer } from '../common/server-request';

export interface Person {
  readonly name: string;
  readonly isAdministrator: boolean;
}

interface WhoAmI {
  readonly person: Person | null;
  /** The only address at which people can sign in. */
  readonly address: string;
  /** Only administrators learn this. */
  readonly hasDevUsers?: boolean;
}

export interface LinkPurpose {
  readonly type: 'first' | 'invitation' | 'password';
  readonly name: string | null;
}

/** Who uses this device. It remembers the person, so that the app also knows without reception. */
@Service()
export class Account {
  private readonly knownPerson = storedSignal<Person | null>('person', null, isPersonOrNull);
  readonly person = this.knownPerson.asReadonly();
  /** Counts how often somebody else uses this device, because the songs then have to be loaded again. */
  readonly changes = signal(0);
  /** Whether the server no longer accepts the sign-in of this device. */
  readonly hasEnded = signal(false);
  readonly wantsToSignIn = signal(false);
  /** Where people can sign in, if that is not possible here. */
  readonly otherAddress = signal<string | null>(null);

  /** Whether the server has accounts with known passwords, which are only meant for development. */
  readonly hasDevUsers = signal(false);

  constructor() {
    const checkWhenVisible = () => {
      if (document.visibilityState === 'visible') void this.check();
    };
    document.addEventListener('visibilitychange', checkWhenVisible);
    inject(DestroyRef).onDestroy(() =>
      document.removeEventListener('visibilitychange', checkWhenVisible),
    );
    void this.check();
  }

  /** Asks the server who this is. Without an answer, everything stays as it is. */
  async check(): Promise<void> {
    const changes = this.changes();
    try {
      const { person, address, hasDevUsers = false } = await askServer<WhoAmI>('me');
      this.otherAddress.set(new URL(address).origin === location.origin ? null : address);
      // The answer is outdated if somebody has signed in or out in the meantime.
      if (changes !== this.changes()) return;
      this.hasDevUsers.set(hasDevUsers);
      const known = this.person();
      if (person?.name === known?.name) {
        if (person?.isAdministrator !== known?.isAdministrator) this.knownPerson.set(person);
        return;
      }
      this.hasEnded.set(person === null);
      this.change(person);
    } catch {
      // Without reception the device goes on with what it knows.
    }
  }

  askToSignIn(): void {
    void this.check();
    this.wantsToSignIn.set(true);
  }

  async signIn(name: string, password: string): Promise<void> {
    await askServer('sign-in', { name, password });
    await this.arrive();
  }

  async signOut(): Promise<void> {
    await askServer('sign-out', {});
    this.hasDevUsers.set(false);
    this.change(null);
  }

  purposeOf(secret: string): Promise<LinkPurpose> {
    return askServer('link', { secret });
  }

  /** Creates an account or sets a new password. The person is signed in afterwards. */
  async useLink(secret: string, name: string, password: string): Promise<void> {
    await askServer('link/use', { secret, name, password });
    await this.arrive();
  }

  private async arrive(): Promise<void> {
    const { person, hasDevUsers = false } = await askServer<WhoAmI>('me');
    this.hasDevUsers.set(hasDevUsers);
    this.hasEnded.set(false);
    this.wantsToSignIn.set(false);
    this.change(person);
  }

  private change(person: Person | null): void {
    this.knownPerson.set(person);
    this.changes.update((count) => count + 1);
  }
}

function isPersonOrNull(value: unknown): boolean {
  if (value === null) return true;
  const { name, isAdministrator } = (value ?? {}) as Partial<Person>;
  return typeof name === 'string' && typeof isAdministrator === 'boolean';
}
