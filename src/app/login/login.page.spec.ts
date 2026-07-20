import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { Router } from '@angular/router';
import { LoginPage } from './login.page';
import { StorageService } from '../services/storage.service';

describe('LoginPage', () => {
  let component: LoginPage;
  let fixture: ComponentFixture<LoginPage>;
  let mockRouter: any;
  let mockStorageService: any;

  beforeEach(waitForAsync(() => {
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);
    mockStorageService = jasmine.createSpyObj('StorageService', ['set']);
    mockStorageService.set.and.returnValue(Promise.resolve());

    TestBed.configureTestingModule({
      declarations: [ LoginPage ],
      providers: [
        { provide: Router, useValue: mockRouter },
        { provide: StorageService, useValue: mockStorageService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should save authentication state and navigate to tabs on login', async () => {
    await component.login();
    expect(mockStorageService.set).toHaveBeenCalledWith('isAuthenticated', true);
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/tabs']);
  });
});

