import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { map } from 'rxjs';
import { Auth } from '../services/auth';

export const roleGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const user = auth.user();
  const roles = route.data['roles'] as string[] | undefined;
  if (!user) {
    return router.createUrlTree(['/login']);
  }
  const isDocumentPage = state.url.startsWith('/driver/documents');
  if (user.role === 'LIVREUR' && user.actif === false && !isDocumentPage) {
    return router.createUrlTree(['/driver/documents']);
  }
  if (user.role === 'LIVREUR' && user.actif === undefined) {
    return auth.refreshCurrentUser().pipe(
      map((updatedUser) => {
        if (!updatedUser.actif && !isDocumentPage) {
          return router.createUrlTree(['/driver/documents']);
        }
        return !roles || roles.includes(updatedUser.role)
          ? true
          : router.createUrlTree(['/forbidden']);
      }),
    );
  }
  return !roles || roles.includes(user.role) ? true : router.createUrlTree(['/forbidden']);
};
