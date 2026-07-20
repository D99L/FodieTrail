import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';
import { Router } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { ApiService } from '../services/api.service';
import { LocationService } from '../services/location.service';
import { StorageService } from '../services/storage.service';
import { Tab1Page } from './tab1.page';

describe('Tab1Page', () => {
  let component: Tab1Page;
  let fixture: ComponentFixture<Tab1Page>;
  let mockApiService: any;
  let mockLocationService: any;
  let mockRouter: any;
  let mockStorageService: any;

  beforeEach(waitForAsync(() => {
    mockApiService = jasmine.createSpyObj('ApiService', ['getCategories', 'getMealsByCategory', 'getMealById', 'getRandomMeal']);
    mockApiService.getCategories.and.returnValue(of([]));
    mockApiService.getMealsByCategory.and.returnValue(of([]));
    mockApiService.getMealById.and.returnValue(of({ idMeal: '123', strMeal: 'Pizza' }));
    mockApiService.getRandomMeal.and.returnValue(of({ idMeal: '999', strMeal: 'Random Dish', strMealThumb: 'random.jpg' }));

    mockLocationService = jasmine.createSpyObj('LocationService', ['startTracking']);
    mockLocationService.restaurants = new BehaviorSubject<any[]>([]);
    mockLocationService.currentLat = new BehaviorSubject<number>(0);
    mockLocationService.currentLng = new BehaviorSubject<number>(0);

    mockRouter = jasmine.createSpyObj('Router', ['navigate']);
    
    mockStorageService = jasmine.createSpyObj('StorageService', ['get', 'set']);
    mockStorageService.get.and.returnValue(Promise.resolve([]));
    mockStorageService.set.and.returnValue(Promise.resolve());

    TestBed.configureTestingModule({
      declarations: [Tab1Page],
      imports: [IonicModule.forRoot()],
      providers: [
        { provide: ApiService, useValue: mockApiService },
        { provide: LocationService, useValue: mockLocationService },
        { provide: Router, useValue: mockRouter },
        { provide: StorageService, useValue: mockStorageService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Tab1Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load categories and start tracking on init', () => {
    expect(mockLocationService.startTracking).toHaveBeenCalled();
    expect(mockApiService.getCategories).toHaveBeenCalled();
  });

  it('should filter restaurants on search', () => {
    const mockRestaurants = [
      { id: 1, title: 'La Pizza', category: 'Italian' },
      { id: 2, title: 'El Sushi', category: 'Japanese' }
    ];
    component.restaurants = mockRestaurants;
    component.filteredRestaurants = mockRestaurants;

    const event = { target: { value: 'pizza' } };
    component.handleSearch(event);

    expect(component.filteredRestaurants.length).toBe(1);
    expect(component.filteredRestaurants[0].title).toBe('La Pizza');
  });

  it('should open a category and call api', () => {
    const category = 'Beef';
    component.openCategory(category);
    expect(component.selectedCategoryName).toBe(category);
    expect(component.isModalOpen).toBe(true);
    expect(mockApiService.getMealsByCategory).toHaveBeenCalledWith(category);
  });

  // PRUEBAS DE LÓGICA DE NEGOCIO Y COMPORTAMIENTO (Retroalimentación S7)
  it('should toggle dark mode and save preference in localStorage', () => {
    // Estado inicial
    component.isDarkMode = false;
    document.body.classList.remove('dark-theme');
    localStorage.removeItem('dark-theme');

    // Primer clic: debe activar dark mode
    component.toggleDarkMode();
    expect(component.isDarkMode).toBe(true);
    expect(document.body.classList.contains('dark-theme')).toBe(true);
    expect(localStorage.getItem('dark-theme')).toBe('true');

    // Segundo clic: debe desactivar dark mode
    component.toggleDarkMode();
    expect(component.isDarkMode).toBe(false);
    expect(document.body.classList.contains('dark-theme')).toBe(false);
    expect(localStorage.getItem('dark-theme')).toBe('false');
  });

  it('should filter restaurants by Rating 4.5+', () => {
    const mockRestaurants = [
      { id: 1, title: 'Restaurante A', rating: '4.8', category: 'Italian' },
      { id: 2, title: 'Restaurante B', rating: '4.2', category: 'Fast Food' },
      { id: 3, title: 'Restaurante C', rating: '4.5', category: 'Dessert' }
    ];
    component.restaurants = mockRestaurants;
    
    // Act
    component.selectFilter('Rating 4.5+');

    // Assert
    expect(component.filteredRestaurants.length).toBe(2);
    expect(component.filteredRestaurants.map(r => r.title)).toContain('Restaurante A');
    expect(component.filteredRestaurants.map(r => r.title)).toContain('Restaurante C');
    expect(component.filteredRestaurants.map(r => r.title)).not.toContain('Restaurante B');
  });

  it('should filter restaurants by distance (< 1km)', () => {
    // Definimos ubicación del usuario
    mockLocationService.currentLat.next(-33.45);
    mockLocationService.currentLng.next(-70.66);

    const mockRestaurants = [
      // Cercano (~0.5 km)
      { id: 1, title: 'Cercano', rating: '4.0', category: 'Cafe', position: { lat: -33.454, lng: -70.662 } },
      // Lejano (~2.5 km)
      { id: 2, title: 'Lejano', rating: '4.0', category: 'Sushi', position: { lat: -33.470, lng: -70.675 } }
    ];
    component.restaurants = mockRestaurants;

    // Act
    component.selectFilter('Cercanos (< 1km)');

    // Assert
    expect(component.filteredRestaurants.length).toBe(1);
    expect(component.filteredRestaurants[0].title).toBe('Cercano');
  });

  // PRUEBAS DE DETALLES Y FAVORITOS (Semana 8)
  it('should fetch and open recipe details when online', () => {
    component.isOnline = true;
    component.openRecipeDetail('123');
    
    expect(component.isRecipeModalOpen).toBe(true);
    expect(mockApiService.getMealById).toHaveBeenCalledWith('123');
  });

  it('should toggle favorite recipe and persist in storage', async () => {
    const mockRecipe = { idMeal: '123', strMeal: 'Pizza', strMealThumb: 'pizza.jpg' };
    component.favoriteRecipes = [];

    // Act - Add to favorite
    await component.toggleFavoriteRecipe(mockRecipe);

    // Assert
    expect(component.favoriteRecipes.length).toBe(1);
    expect(component.favoriteRecipes[0].idMeal).toBe('123');
    expect(mockStorageService.set).toHaveBeenCalledWith('favoriteRecipes', component.favoriteRecipes);

    // Act - Remove from favorite
    await component.toggleFavoriteRecipe(mockRecipe);

    // Assert
    expect(component.favoriteRecipes.length).toBe(0);
  });
});
