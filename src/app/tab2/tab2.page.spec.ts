import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';
import { ActivatedRoute } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { LocationService } from '../services/location.service';
import { StorageService } from '../services/storage.service';
import { Tab2Page } from './tab2.page';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';

describe('Tab2Page', () => {
  let component: Tab2Page;
  let fixture: ComponentFixture<Tab2Page>;
  let mockLocationService: any;
  let mockActivatedRoute: any;
  let mockStorageService: any;

  beforeEach(waitForAsync(() => {
    mockLocationService = jasmine.createSpyObj('LocationService', ['startTracking']);
    mockLocationService.currentLat = new BehaviorSubject<number>(-33.45);
    mockLocationService.currentLng = new BehaviorSubject<number>(-70.66);
    mockLocationService.restaurants = new BehaviorSubject<any[]>([]);

    mockActivatedRoute = {
      queryParams: of({ targetId: '1' })
    };

    mockStorageService = jasmine.createSpyObj('StorageService', ['get', 'set']);
    mockStorageService.get.and.returnValue(Promise.resolve([]));
    mockStorageService.set.and.returnValue(Promise.resolve());

    TestBed.configureTestingModule({
      declarations: [Tab2Page],
      imports: [IonicModule.forRoot()],
      providers: [
        { provide: LocationService, useValue: mockLocationService },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
        { provide: StorageService, useValue: mockStorageService }
      ],
      schemas: [CUSTOM_ELEMENTS_SCHEMA]
    }).compileComponents();

    fixture = TestBed.createComponent(Tab2Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should subscribe to location updates and restaurants', () => {
    expect(component.currentLat).toBe(-33.45);
    expect(component.currentLng).toBe(-70.66);
  });

  // PRUEBAS DE NAVEGACIÓN TURN-BY-TURN (S8)
  it('should start navigation and generate steps', () => {
    const mockRest = {
      id: 1,
      title: 'Restaurante Prueba',
      position: { lat: -33.46, lng: -70.67 }
    };
    
    spyOn(component, 'speakInstruction'); // Mock vocalización

    component.startNavigation(mockRest);

    expect(component.isNavigating).toBe(true);
    expect(component.selectedRestaurant).toBe(mockRest);
    expect(component.currentStepIndex).toBe(0);
    expect(component.navigationSteps.length).toBe(4);
    expect(component.navigationPath.length).toBe(4);
    expect(component.speakInstruction).toHaveBeenCalled();
  });

  it('should advance and go back in navigation steps', () => {
    component.navigationSteps = [
      { text: 'Paso 1', distance: '100m', icon: 'arrow-up', position: { lat: 1, lng: 1 } },
      { text: 'Paso 2', distance: '200m', icon: 'arrow-right', position: { lat: 2, lng: 2 } }
    ];
    component.currentStepIndex = 0;
    spyOn(component, 'speakInstruction');

    component.nextStep();
    expect(component.currentStepIndex).toBe(1);
    expect(component.speakInstruction).toHaveBeenCalledWith('Paso 2');

    component.prevStep();
    expect(component.currentStepIndex).toBe(0);
    expect(component.speakInstruction).toHaveBeenCalledWith('Paso 1');
  });

  it('should stop navigation and clean up variables', () => {
    component.isNavigating = true;
    component.navigationSteps = [{ text: 'Paso 1', distance: '100m', icon: 'arrow-up', position: { lat: 1, lng: 1 } }];
    component.currentStepIndex = 0;
    spyOn(component, 'speakInstruction');

    component.stopNavigation();

    expect(component.isNavigating).toBe(false);
    expect(component.navigationSteps.length).toBe(0);
    expect(component.navigationPath.length).toBe(0);
    expect(component.currentStepIndex).toBe(0);
  });

  it('should save route to history list and persist it', async () => {
    component.routeHistory = [];
    
    // Act
    await component.saveRouteToHistory('Restaurante A', '15 min', '1.2 km');

    // Assert
    expect(component.routeHistory.length).toBe(1);
    expect(component.routeHistory[0].restaurant).toBe('Restaurante A');
    expect(mockStorageService.set).toHaveBeenCalledWith('routeHistory', component.routeHistory);
  });
});
