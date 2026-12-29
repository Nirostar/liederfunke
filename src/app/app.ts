import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LeaveWarning } from './sessions/leave-warning';
import { LostLeadMessage } from './sessions/lost-lead-message';
import { SessionNavigation } from './sessions/session-navigation';
import { ViewerSettings } from './song-viewer/viewer-settings';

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
  constructor() {
    // Both take effect on every page.
    inject(ViewerSettings);
    inject(SessionNavigation);
  }
}
