import { Routes } from '@angular/router';
import { warnBeforeLeavingSession } from './session/session-navigation';
import { LibraryPage } from './library/library-page';

export const routes: Routes = [
  { path: '', component: LibraryPage, title: 'Liederfunke' },
  {
    path: 'songs/:id',
    loadComponent: () => import('./song/song-page'),
    canDeactivate: [warnBeforeLeavingSession],
  },
  { path: '**', redirectTo: '' },
];
