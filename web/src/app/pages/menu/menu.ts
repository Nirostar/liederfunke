import { computed, Service } from '@angular/core';
import { storedSignal } from '../../common/stored-signal';
import { isWideScreen } from '../../common/wide-screen';

/** Where the menu is: beside the page on wide screens, and behind the burger button on others. */
@Service()
export class Menu {
  readonly isWide = isWideScreen();
  readonly staysOpen = storedSignal('menuStaysOpen', true, (value) => typeof value === 'boolean');
  readonly isDocked = computed(() => this.isWide() && this.staysOpen());
}
