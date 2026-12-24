import { Routes } from '@angular/router';
import { signedInGuard, signedOutGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Ingresar',
    canActivate: [signedOutGuard],
    loadComponent: () => import('./features/login/login-page').then((m) => m.LoginPage),
  },
  {
    path: '',
    canActivate: [signedInGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Peso',
        loadComponent: () => import('./features/weight/weight-page').then((m) => m.WeightPage),
      },
      {
        path: 'check-ins',
        title: 'Fotos',
        loadComponent: () =>
          import('./features/check-ins/check-ins-page').then((m) => m.CheckInsPage),
      },
      {
        path: 'check-ins/compare',
        title: 'Comparar',
        loadComponent: () => import('./features/compare/compare-page').then((m) => m.ComparePage),
      },
      {
        path: 'training',
        title: 'Entrenamientos',
        loadComponent: () =>
          import('./features/training/training-page').then((m) => m.TrainingPage),
      },
      {
        path: 'settings',
        title: 'Ajustes',
        loadComponent: () =>
          import('./features/settings/settings-page').then((m) => m.SettingsPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
