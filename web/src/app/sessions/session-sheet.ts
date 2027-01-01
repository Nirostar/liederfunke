import { ChangeDetectionStrategy, Component, inject, output, viewChild } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Sheet } from '../common/ui/sheet';
import { LinkToCopy } from '../common/ui/link-to-copy';
import { QrCode } from '../common/ui/qr-code';
import { Session } from './session';

@Component({
  selector: 'app-session-sheet',
  imports: [LinkToCopy, QrCode, Sheet, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-sheet [heading]="'session.title' | transloco">
      @if (session.role() === 'none') {
        <p>{{ 'session.explanation' | transloco }}</p>
        <p role="status">
          @if (session.starting()) {
            {{ 'session.starting' | transloco }}
          } @else if (session.startFailed()) {
            {{ 'session.startFailed' | transloco }}
          }
        </p>
        <button
          type="button"
          class="primary-button wide"
          [disabled]="session.starting()"
          (click)="session.start()"
        >
          {{ 'session.start' | transloco }}
        </button>
      } @else {
        <p role="status">
          @if (session.connected()) {
            {{
              (session.role() === 'leader' ? 'session.youLead' : 'session.youFollow') | transloco
            }}
            <br />
            {{ 'session.people' | transloco: { count: session.people().count } }}
          } @else {
            {{ 'session.noConnection' | transloco }}
          }
        </p>
        @if (session.links(); as links) {
          @if (links.reachable) {
            <app-qr-code [text]="links.invitation" [label]="'session.qrCode' | transloco" />
            <p class="hint">{{ 'session.invite' | transloco }}</p>
          } @else {
            <p role="alert">{{ 'session.unreachable' | transloco }}</p>
          }
          <app-link-to-copy [link]="links.invitation" [label]="'session.invitation' | transloco" />
          @if (session.role() === 'leader') {
            <details>
              <summary>{{ 'session.handOver' | transloco }}</summary>
              <p>{{ 'session.handOverExplanation' | transloco }}</p>
              <app-link-to-copy [link]="links.lead" [label]="'session.leadLink' | transloco" />
            </details>
          }
        }
        <button type="button" class="text-button wide" (click)="leave()">
          {{ 'session.leave' | transloco }}
        </button>
      }
    </app-sheet>
  `,
  styles: `
    .wide {
      inline-size: 100%;
    }
    .hint {
      text-align: center;
    }
    details {
      margin-block: 0.75rem;
      border-block: 1px solid var(--line);
    }
    summary {
      min-block-size: 2.75rem;
      align-content: center;
      cursor: pointer;
    }
    details p {
      margin-block-start: 0;
    }
    details app-link-to-copy {
      margin-block-end: 0.75rem;
    }
  `,
})
export class SessionSheet {
  /** Emits before the session is left. */
  readonly leaving = output();
  protected readonly session = inject(Session);
  private readonly sheet = viewChild.required(Sheet);

  open(): void {
    this.sheet().open();
  }

  protected leave(): void {
    this.leaving.emit();
    this.session.leave();
  }
}
