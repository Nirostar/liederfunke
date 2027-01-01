import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Session } from './session';

const SHOWN_FOR = 6000;

/** Tells what has just happened in the session, without a need to answer. */
@Component({
  selector: 'app-session-notice',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="status">
      @if (session.notice(); as notice) {
        <p>{{ 'session.' + notice | transloco }}</p>
      }
    </div>
  `,
  styles: `
    div {
      position: fixed;
      inset-inline: 1rem;
      inset-block-start: calc(var(--top-bar) + var(--player-bar) + 0.5rem);
      z-index: 2;
      display: grid;
      place-items: center;
      pointer-events: none;
    }
    p {
      margin: 0;
      padding: 0.75rem 1rem;
      border-radius: 0.75rem;
      background: var(--text);
      color: var(--page);
      box-shadow: 0 0.25rem 1rem rgb(0 0 0 / 0.3);
    }
  `,
})
export class SessionNotice {
  protected readonly session = inject(Session);

  constructor() {
    effect((onCleanup) => {
      if (!this.session.notice()) return;
      const timeout = setTimeout(() => this.session.notice.set(null), SHOWN_FOR);
      onCleanup(() => clearTimeout(timeout));
    });
  }
}
