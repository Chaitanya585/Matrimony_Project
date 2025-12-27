import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Check if service is initialized and user is authenticated
  if (authService.initialized() && authService.isAuthenticated()) {
    console.log('Auth guard: authenticated, allowing access');
    return true;
  }

  // If not authenticated, redirect to login
  console.log('Auth guard: not authenticated, redirecting to login');
  router.navigate(['/login'], { 
    queryParams: { returnUrl: state.url } 
  });
  return false;
};

export const adminGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    router.navigate(['/login'], { 
      queryParams: { returnUrl: state.url } 
    });
    return false;
  }

  if (authService.isAdmin()) {
    return true;
  }

  router.navigate(['/unauthorized']);
  return false;
};

export const trainerGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    router.navigate(['/login'], { 
      queryParams: { returnUrl: state.url } 
    });
    return false;
  }

  if (authService.isTrainer()) {
    return true;
  }

  router.navigate(['/unauthorized']);
  return false;
};

// Guard to redirect authenticated users away from login/register
export const guestGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // If user is authenticated, redirect to profile
  if (authService.initialized() && authService.isAuthenticated()) {
    console.log('Guest guard: authenticated, redirecting to profile');
    router.navigate(['/profile']);
    return false;
  }

  console.log('Guest guard: not authenticated, allowing access');
  return true;
};
