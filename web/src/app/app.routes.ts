import { Routes } from '@angular/router';
import { warnBeforeLeavingSession } from './sessions/session-navigation';
import { HomePage } from './pages/home-page/home-page';

export const routes: Routes = [
  {
    path: '',
    component: HomePage,
    title: 'Liederfunke',
    canDeactivate: [warnBeforeLeavingSession],
  },
  {
    path: 'songs/:id',
    loadComponent: () => import('./pages/song-page/song-page'),
    canDeactivate: [warnBeforeLeavingSession],
  },
  {
    path: 'people',
    loadComponent: () => import('./pages/people-page/people-page'),
    title: 'Liederfunke',
    canDeactivate: [warnBeforeLeavingSession],
  },
  {
    path: 'link',
    loadComponent: () => import('./pages/link-page/link-page'),
    title: 'Liederfunke',
    canDeactivate: [warnBeforeLeavingSession],
  },
  { path: '**', redirectTo: '' },
];
