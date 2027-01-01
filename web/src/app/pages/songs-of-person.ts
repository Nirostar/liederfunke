import { effect, inject, Service, untracked } from '@angular/core';
import { Account } from '../accounts/account';
import { SongCollection } from '../common/songs/song-collection';

/** Gives the person who has just signed in or out the right songs. */
@Service()
export class SongsOfPerson {
  private readonly account = inject(Account);
  private readonly collection = inject(SongCollection);

  constructor() {
    effect(() => {
      if (this.account.changes() > 0) untracked(() => void this.replaceSongs());
    });
  }

  private async replaceSongs(): Promise<void> {
    if (!this.account.person()) this.collection.keepOnlyPublicSongs();
    await this.collection.loadForAnotherPerson();
  }
}
