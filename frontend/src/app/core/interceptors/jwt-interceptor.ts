import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Auth } from '../services/auth';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const isApiRequest = req.url.startsWith(environment.apiUrl);
  const auth = inject(Auth);
  const router = inject(Router);
  const token = isApiRequest ? localStorage.getItem(auth.tokenKey) : null;

  const authedReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authedReq).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || !isApiRequest) {
        return throwError(() => error);
      }

      const isAuthRequest =
        req.url.endsWith('/auth/login') ||
        req.url.endsWith('/auth/register') ||
        req.url.endsWith('/auth/refresh');

      if (error.status === 401 && !isAuthRequest) {
        const hasRefreshToken = Boolean(localStorage.getItem(auth.refreshTokenKey));
        if (hasRefreshToken) {
          return auth.refreshToken().pipe(
            switchMap(() => {
              const refreshedToken = localStorage.getItem(auth.tokenKey);
              const retryReq = refreshedToken
                ? req.clone({ setHeaders: { Authorization: `Bearer ${refreshedToken}` } })
                : req;
              return next(retryReq);
            }),
            catchError((refreshErr) => {
              auth.logout();
              void router.navigate(['/login']);
              return throwError(() => refreshErr);
            }),
          );
        }
        auth.logout();
        void router.navigate(['/login']);
      } else if (error.status === 403) {
        void router.navigate(['/forbidden']);
      }

      return throwError(() => error);
    }),
  );
};
