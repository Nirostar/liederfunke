import { effect, inject, Service, signal, untracked } from '@angular/core';
import { CanDeactivateFn, NavigationEnd, Router } from '@angular/router';
import { SongLibrary } from '../common/songs/song-collection';
import { Session } from './session';
import { isSessionId } from './session-id';

/** Keeps the address and the open page in step with the session. */
@Service()
export class SessionNavigation {
  /** Whether a follower is about to go to another page. */
  readonly asksBeforeLeaving = signal(false);

  private readonly router = inject(Router);
  private readonly session = inject(Session);
  private readonly library = inject(SongLibrary);
  /** Undefined until the first page is open, and null when no song is open. */
  private readonly openSong = signal<string | null | undefined>(undefined);
  private searchedAgainFor: string | null = null;

  constructor() {
    const address = new URLSearchParams(location.search);
    const invitedTo = address.get('session');
    if (isSessionId(invitedTo)) this.session.join(invitedTo, address.get('leader') === 'true');

    this.router.events.subscribe((event) => {
      if (!(event instanceof NavigationEnd)) return;
      const [page, song] =
        this.router.parseUrl(this.router.url).root.children['primary']?.segments ?? [];
      this.openSong.set(page?.path === 'songs' && song ? song.path : null);
      this.showSessionInAddress();
    });
    effect(() => {
      this.session.id();
      this.session.role();
      untracked(() => {
        // A running navigation would be cancelled. Its end shows the session as well.
        if (!this.router.currentNavigation()) this.showSessionInAddress();
      });
    });
    effect(() => this.openSongOfLeader());
  }

  leave(): void {
    this.asksBeforeLeaving.set(false);
    this.session.leave();
    void this.router.navigateByUrl('/', { replaceUrl: true });
  }

  private showSessionInAddress(): void {
    if (this.openSong() === undefined) return;
    const address = this.router.parseUrl(this.router.url);
    const session = this.session.id();
    const expected: Record<string, string> = {
      ...(session !== null && { session }),
      ...(session !== null && this.session.role() === 'leader' && { leader: 'true' }),
    };
    if (
      address.queryParams['session'] === expected['session'] &&
      address.queryParams['leader'] === expected['leader']
    )
      return;
    address.queryParams = expected;
    void this.router.navigateByUrl(address, { replaceUrl: true });
  }

  private openSongOfLeader(): void {
    const openSong = this.openSong();
    const follows = this.session.role() === 'follower';
    const song = (follows ? this.session.state() : this.session.inherited())?.song;
    if (openSong === undefined || song === undefined) return;

    if (this.library.state() === 'ready' && !this.library.find(song)) {
      if (this.searchedAgainFor !== song) {
        this.searchedAgainFor = song;
        untracked(() => void this.library.load());
      } else if (!follows) {
        this.session.inherited.set(null);
        return;
      }
    }
    if (openSong === song) return;
    untracked(() => {
      void this.router.navigate(['/songs', song], {
        queryParamsHandling: 'preserve',
        // The way back leads to the list of songs, where followers are asked whether they want to leave.
        replaceUrl: openSong !== null,
      });
    });
  }
}

export const warnBeforeLeavingSession: CanDeactivateFn<unknown> = (
  _page,
  _route,
  _current,
  next,
) => {
  const opensSongOfLeader = next.url.startsWith('/songs/');
  if (opensSongOfLeader || inject(Session).role() !== 'follower') return true;
  inject(SessionNavigation).asksBeforeLeaving.set(true);
  return false;
};
