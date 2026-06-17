import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.isLoggedIn()) return true;
  return inject(Router).createUrlTree(['/auth/login']);
};

export const barberGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.currentUser()?.role === 'barber') return true;
  return inject(Router).createUrlTree(['/auth/login']);
};

export const clientGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.currentUser()?.role === 'client') return true;
  return inject(Router).createUrlTree(['/auth/login']);
};
