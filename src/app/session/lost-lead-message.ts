import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Session } from './session';

const SHOWN_FOR = 6000;

/** Tells the previous leader about the takeover, without a need to answer. */
@Component({
  selector: 'app-lost-lead-message',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="status">
      @if (session.lostLead()) {
        <p>{{ 'session.lostLead' | transloco }}</p>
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
export class LostLeadMessage {
  protected readonly session = inject(Session);

  constructor() {
    effect((onCleanup) => {
      if (!this.session.lostLead()) return;
      const timeout = setTimeout(() => this.session.lostLead.set(false), SHOWN_FOR);
      onCleanup(() => clearTimeout(timeout));
    });
  }
}
