import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, from, of } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { StorageService } from './storage.service';
import { Platform } from '@ionic/angular';
import { getAppConfig } from '../config/app.config';

@Injectable({
  providedIn: 'root'
})
export class ApiService {

  // URL para TheMealDB configurada dinámicamente
  private mealDbBaseUrl: string;

  constructor(
    private http: HttpClient, 
    private storageService: StorageService,
    private platform: Platform
  ) {
    const config = getAppConfig(this.platform.platforms());
    this.mealDbBaseUrl = config.apiUrl;
  }

  // --- MÉTODOS DE LA API DE RECETAS (TheMealDB) ---
  
  // Obtener categorías de comidas
  getCategories(): Observable<any> {
    return this.http.get(`${this.mealDbBaseUrl}/categories.php`).pipe(
      tap(async (res: any) => {
        // Guardar en caché si la respuesta es exitosa
        await this.storageService.set('categories', res.categories);
      }),
      map((res: any) => res.categories),
      catchError(error => {
        console.error('Error al obtener categorías, intentando cargar desde caché local...', error);
        return from(this.storageService.get('categories')).pipe(
          switchMap(cachedData => {
            if (cachedData) {
              console.log('Datos cargados desde caché local (Offline)');
              return of(cachedData);
            }
            return throwError(() => new Error('Error de red (404/Offline) y no hay datos en caché.'));
          })
        );
      })
    );
  }

  // Obtener comidas por categoría
  getMealsByCategory(category: string): Observable<any> {
    return this.http.get(`${this.mealDbBaseUrl}/filter.php?c=${category}`).pipe(
      map((res: any) => res.meals),
      catchError(this.handleError)
    );
  }

  // Obtener detalle de una comida por ID
  getMealById(id: string): Observable<any> {
    return this.http.get(`${this.mealDbBaseUrl}/lookup.php?i=${id}`).pipe(
      map((res: any) => res.meals ? res.meals[0] : null),
      catchError(this.handleError)
    );
  }

  // Obtener comida aleatoria (Chef's Pick)
  getRandomMeal(): Observable<any> {
    return this.http.get(`${this.mealDbBaseUrl}/random.php`).pipe(
      map((res: any) => res.meals ? res.meals[0] : null),
      catchError(this.handleError)
    );
  }

  // Manejo de Errores Genérico
  private handleError(error: HttpErrorResponse) {
    console.error('API Error:', error);
    return throwError(() => new Error('Ocurrió un problema de red (Posible offline o 404); inténtalo de nuevo.'));
  }
}
