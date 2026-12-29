import { Routes } from '@angular/router';
import { warnBeforeLeavingSession } from './sessions/session-navigation';
import { LibraryPage } from './pages/library-page/library-page';

export const routes: Routes = [
  { path: '', component: LibraryPage, title: 'Liederfunke' },
  {
    path: 'songs/:id',
    loadComponent: () => import('./pages/song-page/song-page'),
    canDeactivate: [warnBeforeLeavingSession],
  },
  { path: '**', redirectTo: '' },
];
