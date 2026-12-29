import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Session } from './session';

/** Takes the place of the song list for followers, until the leader opens a song. */
@Component({
  selector: 'app-waiting-for-leader',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p role="status">
      {{ (session.connected() ? 'session.waiting' : 'session.noConnection') | transloco }}
    </p>
    <button type="button" class="text-button" (click)="session.leave()">
      {{ 'session.leave' | transloco }}
    </button>
  `,
})
export class WaitingForLeader {
  protected readonly session = inject(Session);
}
