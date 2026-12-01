import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Auth } from '../services/auth';
import { environment } from '../../../environments/environment';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const isApiRequest = req.url.startsWith(environment.apiUrl);
  const token = isApiRequest ? localStorage.getItem('tawssila.token') : null;
  const auth = inject(Auth);
  const router = inject(Router);
  return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req).pipe(catchError(error => {
    const isAuthRequest = req.url.endsWith('/auth/login') || req.url.endsWith('/auth/register');
    if (error.status === 401 && isApiRequest && !isAuthRequest) {
      auth.logout();
      void router.navigate(['/login']);
    } else if (error.status === 403 && isApiRequest) {
      void router.navigate(['/forbidden']);
    }
    return throwError(() => error);
  }));
};
