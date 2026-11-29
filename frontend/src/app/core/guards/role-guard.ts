import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { Auth } from '../services/auth';

export const roleGuard: CanActivateFn = (route, state) => {
  const auth = inject(Auth); const router = inject(Router); const roles = route.data['roles'] as string[] | undefined;
  if (!auth.user()) return router.createUrlTree(['/login']);
  return !roles || roles.includes(auth.user()!.role) ? true : router.createUrlTree(['/forbidden']);
};
