import { effect, inject, Service, untracked } from '@angular/core';
import { Account } from '../accounts/account';
import { SongCollection } from '../common/songs/song-collection';
import { Session } from '../sessions/session';

/** Gives the person who has just signed in or out the right songs. */
@Service()
export class SongsOfPerson {
  private readonly account = inject(Account);
  private readonly collection = inject(SongCollection);
  private readonly session = inject(Session);

  constructor() {
    effect(() => {
      if (this.account.changes() > 0) untracked(() => void this.replaceSongs());
    });
  }

  private async replaceSongs(): Promise<void> {
    if (!this.account.person()) this.collection.keepOnlyPublicSongs();
    await this.collection.loadForAnotherPerson();
    // The server decides when a phone connects whether it needs the songs of the session.
    this.session.reconnect();
  }
}
