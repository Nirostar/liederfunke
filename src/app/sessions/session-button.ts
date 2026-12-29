import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../common/ui/icon';
import { Session } from './session';
import { SessionSheet } from './session-sheet';

@Component({
  selector: 'app-session-button',
  imports: [Icon, SessionSheet, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="icon-button"
      [class.active]="session.role() !== 'none'"
      [attr.aria-label]="'session.open' | transloco"
      (click)="sheet.open()"
    >
      <app-icon name="session" />
    </button>
    <app-session-sheet #sheet (leaving)="leaving.emit()" />
  `,
  styles: `
    :host {
      display: flex;
    }
    .active {
      color: var(--ember);
    }
  `,
})
export class SessionButton {
  /** Emits before the session is left. */
  readonly leaving = output();
  protected readonly session = inject(Session);
}
