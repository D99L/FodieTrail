import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ApiService } from './api.service';
import { StorageService } from './storage.service';
import { Platform } from '@ionic/angular';

describe('ApiService', () => {
  let service: ApiService;
  let httpMock: HttpTestingController;
  let mockStorageService: any;
  let mockPlatform: any;

  beforeEach(() => {
    mockStorageService = jasmine.createSpyObj('StorageService', ['get', 'set']);
    mockStorageService.get.and.returnValue(Promise.resolve(null));
    mockStorageService.set.and.returnValue(Promise.resolve());

    mockPlatform = jasmine.createSpyObj('Platform', ['platforms']);
    mockPlatform.platforms.and.returnValue(['mobileweb']);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        ApiService,
        { provide: StorageService, useValue: mockStorageService },
        { provide: Platform, useValue: mockPlatform }
      ]
    });

    service = TestBed.inject(ApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should fetch categories from API and cache them', (done) => {
    const mockCategories = [{ idCategory: '1', strCategory: 'Beef' }];
    const mockResponse = { categories: mockCategories };

    service.getCategories().subscribe((categories) => {
      expect(categories).toEqual(mockCategories);
      expect(mockStorageService.set).toHaveBeenCalledWith('categories', mockCategories);
      done();
    });

    const req = httpMock.expectOne('https://www.themealdb.com/api/json/v1/1/categories.php');
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);
  });
});
