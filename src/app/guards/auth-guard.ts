import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { StorageService } from '../services/storage.service';

export const authGuard: CanActivateFn = async (route, state) => {
  const storageService = inject(StorageService);
  const router = inject(Router);

  try {
    const isAuthenticated = await storageService.get('isAuthenticated');
    if (isAuthenticated) {
      return true;
    } else {
      router.navigate(['/login'], { replaceUrl: true });
      return false;
    }
  } catch (error) {
    router.navigate(['/login'], { replaceUrl: true });
    return false;
  }
};
