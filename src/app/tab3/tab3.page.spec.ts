import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { IonicModule, AlertController } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { Tab3Page } from './tab3.page';
import { StorageService } from '../services/storage.service';

describe('Tab3Page', () => {
  let component: Tab3Page;
  let fixture: ComponentFixture<Tab3Page>;
  let mockStorageService: any;
  let mockAlertController: any;

  beforeEach(waitForAsync(() => {
    mockStorageService = jasmine.createSpyObj('StorageService', ['get', 'set']);
    mockStorageService.get.and.returnValue(Promise.resolve([]));
    mockStorageService.set.and.returnValue(Promise.resolve());

    mockAlertController = jasmine.createSpyObj('AlertController', ['create']);
    mockAlertController.create.and.returnValue(Promise.resolve({
      present: () => Promise.resolve()
    }));

    TestBed.configureTestingModule({
      declarations: [Tab3Page],
      imports: [IonicModule.forRoot(), FormsModule],
      providers: [
        { provide: StorageService, useValue: mockStorageService },
        { provide: AlertController, useValue: mockAlertController }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Tab3Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load gallery on init', async () => {
    const mockPhotos = [{ url: 'test.jpg', name: 'Plato Test', date: '05/07/2026', tags: ['#Casero'] }];
    mockStorageService.get.and.returnValue(Promise.resolve(mockPhotos));
    
    await component.loadGallery();
    
    expect(mockStorageService.get).toHaveBeenCalledWith('gallery');
    expect(component.photos).toEqual(mockPhotos);
  });

  it('should save photo and update storage', async () => {
    const initialLength = component.photos.length;
    await component.savePhoto('new-photo.jpg', 'Nuevo plato');
    
    expect(component.photos.length).toBe(initialLength + 1);
    expect(component.photos[0].name).toBe('Nuevo plato');
    expect(component.photos[0].url).toBe('new-photo.jpg');
    expect(component.photos[0].tags).toEqual(['#Casero', '#Restaurante', '#Favorito']);
    expect(mockStorageService.set).toHaveBeenCalledWith('gallery', component.photos);
  });

  it('should delete photo and update storage', async () => {
    component.photos = [{ url: 'delete-me.jpg', name: 'Borrar', date: '05/07/2026', tags: [] }];
    
    await component.deletePhoto(0);
    
    expect(component.photos.length).toBe(0);
    expect(mockStorageService.set).toHaveBeenCalledWith('gallery', component.photos);
  });

  // PRUEBAS DE SEGMENTOS Y FAVORITOS (Semana 8)
  it('should switch activeSegment between memories and recipes', () => {
    expect(component.activeSegment).toBe('memories');
    
    component.activeSegment = 'recipes';
    expect(component.activeSegment).toBe('recipes');
  });

  it('should load favorites and call StorageService', async () => {
    const mockFavs = [{ idMeal: '123', strMeal: 'Pizza' }];
    mockStorageService.get.and.returnValue(Promise.resolve(mockFavs));

    await component.loadFavorites();

    expect(mockStorageService.get).toHaveBeenCalledWith('favoriteRecipes');
    expect(component.favoriteRecipes).toEqual(mockFavs);
  });
});

