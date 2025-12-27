import { HttpInterceptorFn, HttpRequest, HttpHandlerFn } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

const TOKEN_KEY = 'fitness_tracker_token';

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<any>, next: HttpHandlerFn) => {
  const platformId = inject(PLATFORM_ID);
  
  // Only attach token in browser
  if (!isPlatformBrowser(platformId)) {
    return next(req);
  }

  const token = localStorage.getItem(TOKEN_KEY);
  
  // Attach token to all requests except login and register
  const isAuthEndpoint = req.url.includes('/auth/login') || req.url.includes('/auth/register');
  
  if (token && !isAuthEndpoint) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
    console.log('Attaching auth token to request:', req.url);
    return next(authReq);
  }

  return next(req);
};
