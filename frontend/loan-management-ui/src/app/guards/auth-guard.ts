
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth';

export const authGuard: CanActivateFn = (route) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isLoggedIn()) {
    router.navigate(['/login']);
    return false;
  }

  const requiredRole = route.data['role'];
  const currentRole = authService.getRole()?.toLowerCase();

  if (requiredRole && currentRole !== requiredRole.toLowerCase()) {
    router.navigate(['/login']);
    return false;
  }

  return true;
};
