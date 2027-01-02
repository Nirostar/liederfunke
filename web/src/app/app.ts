import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DevUsersWarning } from './accounts/dev-users-warning';
import { SignInEnded } from './accounts/sign-in-ended';
import { SignInSheet } from './accounts/sign-in-sheet';
import { AppUpdate } from './app-version/app-update';
import { DockedMenu } from './pages/menu/docked-menu';
import { Menu } from './pages/menu/menu';
import { SongsOfPerson } from './pages/songs-of-person';
import { WishesOfPerson } from './pages/wishes-of-person';
import { TopBar } from './pages/top-bar/top-bar';
import { LeaveWarning } from './sessions/leave-warning';
import { Session } from './sessions/session';
import { SessionNavigation } from './sessions/session-navigation';
import { SessionNotice } from './sessions/session-notice';
import { ViewerSettings } from './song-viewer/viewer-settings';

@Component({
  selector: 'app-root',
  imports: [
    DevUsersWarning,
    DockedMenu,
    LeaveWarning,
    RouterOutlet,
    SessionNotice,
    SignInEnded,
    SignInSheet,
    TopBar,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (menu.isDocked()) {
      <app-docked-menu />
    }
    <app-top-bar />
    <app-dev-users-warning />
    <router-outlet />
    <app-leave-warning />
    <app-session-notice />
    <app-sign-in-ended />
    <app-sign-in-sheet />
  `,
})
export class App {
  protected readonly menu = inject(Menu);

  constructor() {
    // These take effect on every page.
    inject(ViewerSettings);
    inject(SessionNavigation);
    inject(SongsOfPerson);
    inject(WishesOfPerson);

    const session = inject(Session);
    inject(AppUpdate).start(() => session.role() !== 'none' || session.starting());
  }
}
