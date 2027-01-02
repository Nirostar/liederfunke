import { computed, DestroyRef, inject, Service, signal } from '@angular/core';
import { askServer, Reason, reasonOf } from '../common/server-request';
import { storedSignal } from '../common/stored-signal';

export interface Wish {
  readonly id: string;
  readonly text: string;
  /** Null if the account no longer exists. */
  readonly addedBy: string | null;
  readonly isRemovable: boolean;
  readonly isWaiting?: boolean;
}

interface WaitingWish {
  readonly id: string;
  readonly text: string;
  readonly addedBy: string;
}

interface AllWishes {
  readonly wishes: readonly Wish[];
}

/** The list that all people share. Wishes without reception wait on this device. */
@Service()
export class SongWishes {
  private readonly person = signal<string | null>(null);
  private readonly shared = signal<readonly Wish[]>([]);
  private readonly waiting = storedSignal<readonly WaitingWish[]>(
    'waitingWishes',
    [],
    (value) => Array.isArray(value) && value.every(isWaitingWish),
  );
  private readonly waitingOfPerson = computed(() =>
    this.waiting().filter(({ addedBy }) => addedBy === this.person()),
  );
  readonly wishes = computed<readonly Wish[]>(() => [
    ...this.waitingOfPerson()
      .map((wish) => ({ ...wish, isRemovable: true, isWaiting: true }))
      .reverse(),
    ...this.shared(),
  ]);
  readonly problem = signal<Reason | null>(null);
  /** One request after the other, so that an older answer never replaces a newer one. */
  private lastRequest: Promise<void> = Promise.resolve();

  constructor() {
    const send = () => void this.sendWaiting();
    window.addEventListener('online', send);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('online', send));
  }

  /** Tells who uses the device now. */
  usedBy(person: string | null): void {
    this.person.set(person);
    this.shared.set([]);
    this.problem.set(null);
    void this.sendWaiting();
  }

  load(): Promise<void> {
    return this.request(async (person) => {
      await this.send(person);
      this.show(person, await askServer('wishes'));
    });
  }

  add(text: string): Promise<void> {
    const addedBy = this.person();
    const wish = text.trim();
    if (!addedBy || !wish) return Promise.resolve();
    this.waiting.update((waiting) => [...waiting, { id: newWishId(), text: wish, addedBy }]);
    return this.sendWaiting();
  }

  remove(id: string): Promise<void> {
    return this.request(async (person) => {
      if (this.waiting().some((wish) => wish.id === id)) this.stopWaiting(id);
      else this.show(person, await askServer(`wishes/${id}/remove`, {}));
    });
  }

  private sendWaiting(): Promise<void> {
    return this.request((person) => this.send(person));
  }

  private async send(person: string): Promise<void> {
    for (const { id, text } of this.waitingOfPerson()) {
      if (this.person() !== person) return;
      const answer = await askServer<AllWishes>('wishes', { id, text });
      this.stopWaiting(id);
      this.show(person, answer);
    }
  }

  private stopWaiting(id: string): void {
    this.waiting.update((waiting) => waiting.filter((wish) => wish.id !== id));
  }

  private show(person: string, { wishes }: AllWishes): void {
    if (this.person() === person) this.shared.set(wishes);
  }

  private request(action: (person: string) => Promise<void>): Promise<void> {
    this.lastRequest = this.lastRequest.then(async () => {
      const person = this.person();
      if (!person) return;
      this.problem.set(null);
      try {
        await action(person);
      } catch (error) {
        if (this.person() === person) this.problem.set(reasonOf(error));
      }
    });
    return this.lastRequest;
  }
}

function newWishId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function isWaitingWish(value: unknown): value is WaitingWish {
  const { id, text, addedBy } = (value ?? {}) as Partial<WaitingWish>;
  return [id, text, addedBy].every((part) => typeof part === 'string');
}
