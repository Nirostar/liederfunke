import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Session } from './session';

/** Leads back to the last session, if there is one. */
@Component({
  selector: 'app-rejoin-button',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (session.canRejoin()) {
      <button type="button" class="primary-button" (click)="session.rejoin()">
        {{ 'session.rejoin' | transloco }}
      </button>
    }
  `,
  styles: `
    button {
      inline-size: 100%;
      margin-block: 0.5rem;
    }
  `,
})
export class RejoinButton {
  protected readonly session = inject(Session);
}
