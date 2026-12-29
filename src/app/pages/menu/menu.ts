import { computed, inject, Service } from '@angular/core';
import { storedSignal } from '../../common/stored-signal';
import { isWideScreen } from '../../common/wide-screen';
import { Session } from '../../sessions/session';

/** Where the menu is: beside the page on wide screens, and behind the burger button on others. */
@Service()
export class Menu {
  private readonly session = inject(Session);
  readonly isWide = isWideScreen();
  readonly staysOpen = storedSignal('menuStaysOpen', true, (value) => typeof value === 'boolean');
  /** Followers have no menu, because the leader chooses the songs. */
  readonly isAvailable = computed(() => this.session.role() !== 'follower');
  readonly isDocked = computed(() => this.isAvailable() && this.isWide() && this.staysOpen());
}
