import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Auth } from '../services/auth';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('tawssila.token');
  const auth = inject(Auth);
  const router = inject(Router);
  return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req).pipe(catchError(error => {
    if (error.status === 401 && token) {
      auth.logout();
      void router.navigate(['/login']);
    } else if (error.status === 403) {
      void router.navigate(['/forbidden']);
    }
    return throwError(() => error);
  }));
};
