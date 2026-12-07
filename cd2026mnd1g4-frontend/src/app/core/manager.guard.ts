import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Restringe el panel y sus rutas al usuario autenticado con rol de gerente. */
export const managerGuard: CanActivateFn = () => {
  const authService: AuthService = inject(AuthService);
  const router: Router = inject(Router);

  return authService.hasManagerRole()
    ? true
    : router.createUrlTree(['/main/waiter']);
};
