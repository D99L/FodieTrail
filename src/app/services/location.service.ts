import { Injectable } from '@angular/core';
import { Geolocation, WatchPositionCallback } from '@capacitor/geolocation';
import { ApiService } from './api.service';
import { BehaviorSubject } from 'rxjs';
import { HttpClient } from '@angular/common/http';

declare var google: any;

@Injectable({
  providedIn: 'root'
})
export class LocationService {
  currentLat = new BehaviorSubject<number>(0);
  currentLng = new BehaviorSubject<number>(0);
  restaurants = new BehaviorSubject<any[]>([]);
  
  private watchId: string | null = null;
  private isGenerating = false;

  constructor(private api: ApiService, private http: HttpClient) {}

  async requestPermissions() {
    try {
      const permissions = await Geolocation.checkPermissions();
      if (permissions.location !== 'granted') {
        await Geolocation.requestPermissions();
      }
    } catch (e) {
      console.log('El entorno web maneja los permisos automáticamente o no soporta requestPermissions.', e);
    }
  }

  async startTracking() {
    await this.requestPermissions();
    
    try {
      const coordinates = await Geolocation.getCurrentPosition();
      this.currentLat.next(coordinates.coords.latitude);
      this.currentLng.next(coordinates.coords.longitude);
      this.generateNearbyRestaurants();
    } catch(e) {
      console.error('Error al obtener ubicación', e);
    }

    if (!this.watchId) {
      const callback: WatchPositionCallback = (position, err) => {
        if (position) {
          this.currentLat.next(position.coords.latitude);
          this.currentLng.next(position.coords.longitude);
          if (this.restaurants.value.length === 0 && !this.isGenerating) {
            this.generateNearbyRestaurants();
          }
        }
      };
      this.watchId = await Geolocation.watchPosition({ enableHighAccuracy: true }, callback);
    }
  }

  async stopTracking() {
    if (this.watchId != null) {
      await Geolocation.clearWatch({ id: this.watchId });
      this.watchId = null;
    }
  }

  generateNearbyRestaurants() {
    const lat = this.currentLat.value;
    const lng = this.currentLng.value;
    if (lat === 0 && lng === 0) return;
    
    this.isGenerating = true;

    // Obtener las categorías de comida para asignarles imágenes
    this.api.getCategories().subscribe({
      next: (cats) => {
        if (!cats || cats.length === 0) {
          this.isGenerating = false;
          return;
        }

        try {
          if (typeof google === 'undefined' || !google.maps || !google.maps.places) {
            console.warn('Google Places API no está disponible (falta library=places o falló carga). Usando fallback...');
            this.fallbackFakeRestaurants(cats, lat, lng);
            this.isGenerating = false;
            return;
          }

          const location = new google.maps.LatLng(lat, lng);
          // Dummy element for PlacesService
          const mapDummy = document.createElement('div');
          const service = new google.maps.places.PlacesService(mapDummy);

          const request = {
            location: location,
            radius: 3000,
            type: 'restaurant'
          };

          service.nearbySearch(request, (results: any[], status: any) => {
            if (status === google.maps.places.PlacesServiceStatus.OK && results && results.length > 0) {
              // Locales Reales Encontrados con Google Maps
              const newRestaurants = results.slice(0, 10).map((place: any, index: number) => {
                const randomCat = cats[Math.floor(Math.random() * cats.length)];
                
                return {
                  id: index,
                  position: { lat: place.geometry.location.lat(), lng: place.geometry.location.lng() },
                  title: place.name,
                  category: place.types && place.types.length > 0 ? place.types[0].replace('_', ' ') : randomCat.strCategory,
                  image: randomCat.strCategoryThumb, 
                  rating: place.rating ? place.rating.toFixed(1) : (Math.random() * 1.5 + 3.5).toFixed(1), 
                  time: Math.floor(Math.random() * 20 + 5) 
                };
              });
              this.restaurants.next(newRestaurants);
            } else {
              console.warn('Google Places no encontró resultados o falló. Usando fallback...', status);
              this.fallbackFakeRestaurants(cats, lat, lng);
            }
            this.isGenerating = false;
          });
        } catch (e) {
          console.error('Error con Google Places API. Usando locales generados...', e);
          this.fallbackFakeRestaurants(cats, lat, lng);
          this.isGenerating = false;
        }
      },
      error: (err) => {
        console.error('Error obteniendo categorías', err);
        this.isGenerating = false;
      }
    });
  }

  private fallbackFakeRestaurants(cats: any[], lat: number, lng: number) {
    const newRestaurants = [];
    const realNames = [
      "Big Mike Comida Rápida", "Sabores Chilenos Comida Casera", "Pizzería La Toscana",
      "Completos Creta", "Panadería Los Alamos", "Kami Sushi Puente Alto 2", 
      "El Rey del Completo", "Sushi Delivery Puente Alto", "La Taquería Auténtica",
      "Sanguchería El Punto", "El Rincón Vegetariano", "Burger Joint",
      "Empanadas El Paso", "El Bodegón Sabor", "Cevichería El Puerto"
    ];

    for (let i = 0; i < 5; i++) {
      const randomCat = cats[Math.floor(Math.random() * cats.length)];
      const randomName = realNames[Math.floor(Math.random() * realNames.length)];
      const latOffset = (Math.random() - 0.5) * 0.015;
      const lngOffset = (Math.random() - 0.5) * 0.015;
      
      newRestaurants.push({
        id: i,
        position: { lat: lat + latOffset, lng: lng + lngOffset },
        title: randomName,
        category: randomCat.strCategory,
        image: randomCat.strCategoryThumb,
        rating: (Math.random() * 1.5 + 3.5).toFixed(1),
        time: Math.floor(Math.random() * 30 + 15)
      });
    }
    this.restaurants.next(newRestaurants);
  }
}
