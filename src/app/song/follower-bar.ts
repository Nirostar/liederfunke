import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Player } from '../player/player';
import { Session } from '../session/session';

/** Takes the place of the player for people who follow a leader. */
@Component({
  selector: 'app-follower-bar',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section [attr.aria-label]="'player.label' | transloco">
      <span>
        @if (player().isPrelude()) {
          {{ 'player.prelude' | transloco }}
        } @else if (player().isRefrain()) {
          {{ 'song.refrain' | transloco }}
        } @else if (verseCount() > 1) {
          {{ 'player.verse' | transloco: { current: player().verse() + 1, total: verseCount() } }}
        }
      </span>
      <span role="status">
        @if (!session.connected()) {
          {{ 'session.noConnection' | transloco }}
        } @else if (!session.people().hasLeader) {
          {{ 'session.noLeader' | transloco }}
        } @else {
          {{ 'session.follows' | transloco }}
        }
      </span>
    </section>
  `,
  styles: `
    section {
      position: fixed;
      inset-inline: 0;
      inset-block-end: 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      min-block-size: 3rem;
      padding: 0.25rem max(1rem, env(safe-area-inset-right))
        max(0.25rem, env(safe-area-inset-bottom)) max(1rem, env(safe-area-inset-left));
      border-block-start: 1px solid var(--line);
      background: var(--raised);
      color: var(--muted);
      font-size: 0.875rem;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class FollowerBar {
  readonly player = input.required<Player>();
  readonly verseCount = input.required<number>();
  protected readonly session = inject(Session);
}
