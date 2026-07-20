import { TestBed } from '@angular/core/testing';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { authGuard } from './auth-guard';
import { StorageService } from '../services/storage.service';

describe('authGuard', () => {
  let mockStorageService: any;
  let mockRouter: any;

  const executeGuard: CanActivateFn = (...guardParameters) => 
      TestBed.runInInjectionContext(() => authGuard(...guardParameters));

  beforeEach(() => {
    mockStorageService = jasmine.createSpyObj('StorageService', ['get']);
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        { provide: StorageService, useValue: mockStorageService },
        { provide: Router, useValue: mockRouter }
      ]
    });
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });

  it('should allow navigation if user is authenticated', async () => {
    mockStorageService.get.and.returnValue(Promise.resolve(true));

    const routeSnapshot = {} as ActivatedRouteSnapshot;
    const stateSnapshot = {} as RouterStateSnapshot;

    const result = await executeGuard(routeSnapshot, stateSnapshot);

    expect(result).toBe(true);
    expect(mockStorageService.get).toHaveBeenCalledWith('isAuthenticated');
    expect(mockRouter.navigate).not.toHaveBeenCalled();
  });

  it('should redirect to /login and block navigation if user is not authenticated', async () => {
    mockStorageService.get.and.returnValue(Promise.resolve(false));

    const routeSnapshot = {} as ActivatedRouteSnapshot;
    const stateSnapshot = {} as RouterStateSnapshot;

    const result = await executeGuard(routeSnapshot, stateSnapshot);

    expect(result).toBe(false);
    expect(mockStorageService.get).toHaveBeenCalledWith('isAuthenticated');
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/login']);
  });
});
