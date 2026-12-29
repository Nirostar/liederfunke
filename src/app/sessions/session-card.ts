import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '../common/ui/icon';
import { RejoinButton } from './rejoin-button';
import { Session } from './session';
import { SessionSheet } from './session-sheet';

/** Offers singing together, or shows that this phone leads a session. */
@Component({
  selector: 'app-session-card',
  imports: [Icon, RejoinButton, SessionSheet, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="card" (click)="sheet.open()">
      <app-icon name="session" />
      <span>
        <strong>{{ 'session.title' | transloco }}</strong>
        <span class="hint">{{
          (session.role() === 'leader' ? 'session.youLead' : 'home.sessionHint') | transloco
        }}</span>
      </span>
    </button>
    <app-rejoin-button />
    <app-session-sheet #sheet />
  `,
  styles: `
    .card {
      display: flex;
      align-items: center;
      gap: 0.875rem;
      inline-size: 100%;
      padding: 0.875rem;
      border: 1px solid var(--line);
      border-radius: 1rem;
      background: var(--raised);
      color: inherit;
      text-align: start;
      cursor: pointer;
    }
    app-icon {
      flex: none;
      color: var(--ember);
    }
    strong,
    .hint {
      display: block;
    }
    .hint {
      color: var(--muted);
      font-size: 0.875rem;
    }
    @media (hover: hover) {
      .card:hover {
        border-color: currentColor;
      }
    }
  `,
})
export class SessionCard {
  protected readonly session = inject(Session);
}
