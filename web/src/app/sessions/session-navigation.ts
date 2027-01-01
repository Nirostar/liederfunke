import { computed, effect, inject, Service, signal, untracked } from '@angular/core';
import { CanDeactivateFn, NavigationEnd, Router } from '@angular/router';
import { SongCollection } from '../common/songs/song-collection';
import { Session } from './session';
import { isSessionId } from './session-id';

/** Keeps the address and the open page in step with the session. */
@Service()
export class SessionNavigation {
  /** The address that a follower chose and that does not belong to the session. */
  private readonly chosenAddress = signal<string | null>(null);
  readonly asksBeforeLeaving = computed(() => this.chosenAddress() !== null);
  /** Undefined until the first page is open, and null when no song is open. */
  readonly openSong = signal<string | null | undefined>(undefined);

  private readonly router = inject(Router);
  private readonly session = inject(Session);
  private readonly songs = inject(SongCollection);
  private searchedAgainFor: string | null = null;
  /** The last song that this phone could only open because of the session. */
  private lastSharedSong: string | null = null;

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
      this.lastSharedSong = this.session.sharedSong()?.id ?? this.lastSharedSong;
    });
    effect(() => {
      this.session.id();
      this.session.role();
      untracked(() => {
        // A running navigation would be cancelled. Its end shows the session as well.
        if (this.router.currentNavigation()) return;
        if (this.openSongIsGone()) void this.router.navigateByUrl('/', { replaceUrl: true });
        else this.showSessionInAddress();
      });
    });
    effect(() => this.openSongOfLeader());
  }

  /** Returns whether an address belongs to the session, and otherwise asks before leaving. */
  allows(address: string): boolean {
    if (this.session.role() !== 'follower') return true;
    const [path] = address.split('?');
    const song = this.session.state()?.song;
    if (song !== undefined && path === this.router.createUrlTree(['/songs', song]).toString())
      return true;
    this.chosenAddress.set(path);
    return false;
  }

  stay(): void {
    this.chosenAddress.set(null);
  }

  leave(): void {
    const address = this.chosenAddress() ?? '/';
    this.chosenAddress.set(null);
    this.session.leave();
    void this.router.navigateByUrl(address, { replaceUrl: this.openSong() !== null });
  }

  private openSongIsGone(): boolean {
    const openSong = this.openSong();
    return (
      this.session.role() === 'none' &&
      typeof openSong === 'string' &&
      openSong === this.lastSharedSong &&
      !this.songs.find(openSong)
    );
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

    const isHere = this.songs.find(song) ?? this.session.sharedSong()?.id === song;
    if (this.songs.state() === 'ready' && !isHere) {
      if (this.searchedAgainFor !== song) {
        this.searchedAgainFor = song;
        untracked(() => void this.songs.load());
      } else if (!follows) {
        this.session.inherited.set(null);
        return;
      }
    }
    if (openSong === song) return;
    untracked(() => {
      void this.router.navigate(['/songs', song], {
        queryParamsHandling: 'preserve',
        // The way back leads to the home page, where followers are asked whether they want to leave.
        replaceUrl: openSong !== null,
      });
    });
  }
}

export const warnBeforeLeavingSession: CanDeactivateFn<unknown> = (_page, _route, _current, next) =>
  inject(SessionNavigation).allows(next.url);
