import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LeaveWarning } from './session/leave-warning';
import { LostLeadMessage } from './session/lost-lead-message';
import { SessionNavigation } from './session/session-navigation';
import { Settings } from './settings/settings';

@Component({
  selector: 'app-root',
  imports: [LeaveWarning, LostLeadMessage, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <router-outlet />
    <app-leave-warning />
    <app-lost-lead-message />
  `,
})
export class App {
  protected readonly settings = inject(Settings);
  protected readonly navigation = inject(SessionNavigation);
}
