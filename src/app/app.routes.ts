import { Routes } from '@angular/router';
import { warnBeforeLeavingSession } from './sessions/session-navigation';
import { HomePage } from './pages/home-page/home-page';
import { LibraryPage } from './pages/library-page/library-page';

export const routes: Routes = [
  { path: '', component: HomePage, title: 'Liederfunke' },
  { path: 'songs', component: LibraryPage, title: 'Liederfunke' },
  {
    path: 'songs/:id',
    loadComponent: () => import('./pages/song-page/song-page'),
    canDeactivate: [warnBeforeLeavingSession],
  },
  { path: '**', redirectTo: '' },
];
