import { Routes } from '@angular/router';
import { barberGuard, clientGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/auth/login', pathMatch: 'full' },

  {
    path: 'auth',
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent),
      },
      {
        path: 'register-barber',
        loadComponent: () => import('./features/auth/register/register-barber.component').then(m => m.RegisterBarberComponent),
      },
    ],
  },

  // Onboarding client via QR
  {
    path: 'join/:qrToken',
    loadComponent: () => import('./features/join/join.component').then(m => m.JoinComponent),
  },

  // Barber routes
  {
    path: 'barber',
    canActivate: [barberGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/barber/dashboard/dashboard.component').then(m => m.DashboardComponent),
      },
      {
        path: 'schedule',
        loadComponent: () => import('./features/barber/schedule/schedule.component').then(m => m.ScheduleComponent),
      },
      {
        path: 'qr',
        loadComponent: () => import('./features/barber/qr/qr.component').then(m => m.QrComponent),
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },

  // Client routes
  {
    path: 'client',
    canActivate: [clientGuard],
    children: [
      {
        path: 'calendar',
        loadComponent: () => import('./features/client/calendar/calendar.component').then(m => m.CalendarComponent),
      },
      {
        path: 'reservations',
        loadComponent: () => import('./features/client/reservations/reservations.component').then(m => m.ReservationsComponent),
      },
      { path: '', redirectTo: 'calendar', pathMatch: 'full' },
    ],
  },

  { path: '**', redirectTo: '/auth/login' },
];
