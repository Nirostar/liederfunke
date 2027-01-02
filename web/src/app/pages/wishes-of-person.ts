import { computed, effect, inject, Service, untracked } from '@angular/core';
import { Account } from '../accounts/account';
import { SongWishes } from '../song-wishes/song-wishes';

/** Keeps the wishes of the people apart who use this device one after the other. */
@Service()
export class WishesOfPerson {
  constructor() {
    const account = inject(Account);
    const wishes = inject(SongWishes);
    const name = computed(() => account.person()?.name ?? null);
    effect(() => {
      const person = name();
      untracked(() => wishes.usedBy(person));
    });
  }
}
