import { Component, OnInit, ViewChild, ViewChildren, QueryList } from '@angular/core';
import { MapInfoWindow, MapMarker, GoogleMap } from '@angular/google-maps';
import { LocationService } from '../services/location.service';
import { ActivatedRoute } from '@angular/router';
import { StorageService } from '../services/storage.service';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  standalone: false,
})
export class Tab2Page implements OnInit {
  @ViewChild(GoogleMap, { static: false }) map!: GoogleMap;
  @ViewChild(MapInfoWindow, { static: false }) infoWindow!: MapInfoWindow;
  @ViewChildren(MapMarker) mapMarkers!: QueryList<MapMarker>;

  currentLat: number = 0;
  currentLng: number = 0;
  
  restaurants: any[] = [];
  
  // Variables de Historial (S8)
  isHistoryModalOpen = false;
  routeHistory: any[] = [];
  selectedRestaurant: any = null;

  // Route statistics and variables
  routePath: { lat: number, lng: number }[] = [];
  polylineOptions = {
    strokeColor: '#E63946',
    strokeOpacity: 0.9,
    strokeWeight: 5
  };
  routeCount = 0;
  routeDistanceText = '0 km';
  routeTimeText = '0 min';

  // Estados del sistema de Navegación Turn-by-Turn
  isNavigating = false;
  currentStepIndex = 0;
  navigationSteps: { text: string; distance: string; icon: string; position: { lat: number; lng: number } }[] = [];
  travelMode: 'WALKING' | 'DRIVING' = 'WALKING';
  isVoiceEnabled = true;
  isSimulationMode = false;
  simulationInterval: any = null;
  navigationPath: { lat: number; lng: number }[] = [];
  navPolylineOptions = {
    strokeColor: '#10B981', // Color verde esmeralda para navegación
    strokeOpacity: 0.9,
    strokeWeight: 6
  };
  navDistanceText = '0 m';
  navTimeText = '0 min';

  constructor(
    private locationService: LocationService,
    private route: ActivatedRoute,
    private storage: StorageService
  ) {}

  ngOnInit() {
    this.loadRouteHistory();
    // Suscribirse a las coordenadas
    this.locationService.currentLat.subscribe(lat => this.currentLat = lat);
    this.locationService.currentLng.subscribe(lng => this.currentLng = lng);
    
    // Suscribirse a los restaurantes generados
    this.locationService.restaurants.subscribe(rests => {
      this.restaurants = rests;
      
      // Comprobar si llegamos desde Tab 1 con intención de ver un local
      this.route.queryParams.subscribe(params => {
        if (params['targetId'] && this.restaurants.length > 0) {
          const target = this.restaurants.find(r => r.id == params['targetId']);
          if (target) {
            // Darle un pequeño timeout para asegurar que el mapa se haya renderizado
            setTimeout(() => this.focusRestaurant(target), 500);
          }
        }
      });
    });
  }

  ionViewWillEnter() {
    this.locationService.startTracking();
  }

  ionViewWillLeave() {
    // Opcional: Detener rastreo si queremos ahorrar batería
    // this.locationService.stopTracking();
  }

  openInfoWindow(marker: MapMarker, rest: any) {
    this.selectedRestaurant = rest;
    this.infoWindow.open(marker);
  }

  focusRestaurant(rest: any) {
    this.selectedRestaurant = rest;
    
    // Centrar el mapa en el restaurante
    if (this.map) {
      this.map.panTo(rest.position);
      // Zoom un poco más cerca
      this.map.zoom = 15;
    }

    // Buscar el MapMarker correspondiente usando el ID/índice y abrir InfoWindow
    // Nota: El primer marcador (índice 0) es la "Ubicación Actual".
    const markerArray = this.mapMarkers.toArray();
    const targetMarker = markerArray[rest.id + 1];
    
    if (targetMarker && this.infoWindow) {
      this.infoWindow.open(targetMarker);
    }
  }

  recenterMap() {
    if (this.map && this.currentLat !== 0 && this.currentLng !== 0) {
      this.map.panTo({ lat: this.currentLat, lng: this.currentLng });
      this.map.zoom = 14;
    }
  }

  addToRoute(rest: any) {
    if (!rest || !rest.position) return;
    
    // Add position to route path
    this.routePath = [...this.routePath, rest.position];
    
    this.calculateRouteStats();
  }

  clearRoute() {
    this.routePath = [];
    this.routeCount = 0;
    this.routeDistanceText = '0 km';
    this.routeTimeText = '0 min';
  }

  private calculateRouteStats() {
    this.routeCount = this.routePath.length;
    
    if (this.routeCount === 0) {
      this.routeDistanceText = '0 km';
      this.routeTimeText = '0 min';
      return;
    }
    
    // Calculate cumulative Euclidean distance in km (using 1 lat/lng degree ~ 111 km scaling)
    let totalDist = 0;
    const points = [{ lat: this.currentLat, lng: this.currentLng }, ...this.routePath];
    
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      if (p1.lat && p1.lng && p2.lat && p2.lng) {
        const dDeg = Math.sqrt(Math.pow(p1.lat - p2.lat, 2) + Math.pow(p1.lng - p2.lng, 2));
        totalDist += dDeg * 111;
      }
    }
    
    // Calculate walking time (speed of 5 km/h -> 12 min per km)
    const totalTime = Math.round(totalDist * 12);
    this.routeTimeText = `${totalTime} min`;
  }

  // ==========================================
  // MÉTODOS DE NAVEGACIÓN TURN-BY-TURN (S8)
  // ==========================================

  startNavigation(rest: any) {
    if (!rest || !rest.position) return;
    this.stopSimulation();
    
    this.isNavigating = true;
    this.selectedRestaurant = rest;
    this.currentStepIndex = 0;
    
    // Desbloquear logro de navegación (S8)
    this.storage.set('achieve_nav', true);
    
    // Generar pasos calle por calle (simulados/reales)
    this.generateMockSteps(rest);
    
    // Centrar mapa en la ubicación de inicio
    if (this.map) {
      this.map.panTo({ lat: this.currentLat, lng: this.currentLng });
      this.map.zoom = 16;
    }

    // Cerrar infoWindow de mapa si estuviera abierta
    if (this.infoWindow) {
      this.infoWindow.close();
    }

    // Dictar por voz el inicio del trayecto
    this.speakInstruction(`Iniciando ruta hacia ${rest.title}. ${this.navigationSteps[0].text}`);
  }

  stopNavigation() {
    this.stopSimulation();
    this.isNavigating = false;
    this.navigationSteps = [];
    this.navigationPath = [];
    this.currentStepIndex = 0;
    
    this.speakInstruction("Ruta finalizada.");
  }

  nextStep() {
    if (this.currentStepIndex < this.navigationSteps.length - 1) {
      this.currentStepIndex++;
      const step = this.navigationSteps[this.currentStepIndex];
      
      // Pan a la posición del paso
      if (this.map) {
        this.map.panTo(step.position);
      }
      
      this.speakInstruction(step.text);
    }
  }

  prevStep() {
    if (this.currentStepIndex > 0) {
      this.currentStepIndex--;
      const step = this.navigationSteps[this.currentStepIndex];
      
      if (this.map) {
        this.map.panTo(step.position);
      }
      
      this.speakInstruction(step.text);
    }
  }

  toggleVoice() {
    this.isVoiceEnabled = !this.isVoiceEnabled;
    if (this.isVoiceEnabled) {
      this.speakInstruction("Guía de voz activada");
    }
  }

  toggleTravelMode() {
    this.travelMode = this.travelMode === 'WALKING' ? 'DRIVING' : 'WALKING';
    if (this.selectedRestaurant) {
      this.generateMockSteps(this.selectedRestaurant);
      this.speakInstruction(`Modo cambiado a ${this.travelMode === 'WALKING' ? 'Caminando' : 'Conduciendo'}`);
    }
  }

  speakInstruction(text: string) {
    if (this.isVoiceEnabled && 'speechSynthesis' in window) {
      // Cancelar discursos anteriores
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'es-ES'; // Configurar voz en Español
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  }

  startSimulation() {
    if (this.isSimulationMode) return;
    this.isSimulationMode = true;
    this.currentStepIndex = 0;
    
    this.speakInstruction("Iniciando simulación de marcha.");

    this.simulationInterval = setInterval(() => {
      if (this.currentStepIndex < this.navigationSteps.length - 1) {
        this.currentStepIndex++;
        const nextStep = this.navigationSteps[this.currentStepIndex];
        
        // Simular movimiento de GPS
        this.currentLat = nextStep.position.lat;
        this.currentLng = nextStep.position.lng;
        
        if (this.map) {
          this.map.panTo({ lat: this.currentLat, lng: this.currentLng });
        }
        
        this.speakInstruction(nextStep.text);
      } else {
        this.stopSimulation();
        this.speakInstruction("¡Has llegado a tu destino gastronómico! Buen provecho.");
        this.saveRouteToHistory(this.selectedRestaurant.title, this.navTimeText, this.navDistanceText);
      }
    }, 4500); // Avanzar cada 4.5 segundos para dar tiempo a la voz
  }

  stopSimulation() {
    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
      this.simulationInterval = null;
    }
    this.isSimulationMode = false;
  }

  generateMockSteps(dest: any) {
    const startLat = this.currentLat || -33.45;
    const startLng = this.currentLng || -70.66;
    const endLat = dest.position.lat;
    const endLng = dest.position.lng;

    // Calcular distancia Euclidiana aproximada
    const dLat = endLat - startLat;
    const dLng = endLng - startLng;
    const distDeg = Math.sqrt(dLat * dLat + dLng * dLng);
    const totalDistKm = distDeg * 111;

    // Calcular tiempos estimados según velocidad
    // Caminando: 5 km/h, Conduciendo: 35 km/h
    const speed = this.travelMode === 'WALKING' ? 5 : 35;
    const totalTimeMin = Math.max(1, Math.round((totalDistKm / speed) * 60));

    // Formatear distancias para UI
    if (totalDistKm < 1) {
      this.navDistanceText = `${Math.round(totalDistKm * 1000)} m`;
    } else {
      this.navDistanceText = `${totalDistKm.toFixed(1)} km`;
    }
    this.navTimeText = `${totalTimeMin} min`;

    // Generar puntos intermedios simulando un trazado por calles (no una línea recta)
    const p1 = {
      lat: startLat + dLat * 0.35,
      lng: startLng + dLng * 0.20 // Desvío a la izquierda
    };

    const p2 = {
      lat: startLat + dLat * 0.70,
      lng: startLng + dLng * 0.85 // Desvío a la derecha
    };

    const p3 = {
      lat: endLat,
      lng: endLng
    };

    // Crear instrucciones detalladas
    this.navigationSteps = [
      {
        text: `Sal por Av. Antonio Varas en dirección a la primera esquina.`,
        distance: `${Math.round(totalDistKm * 350)} m`,
        icon: 'arrow-up-outline',
        position: { lat: startLat, lng: startLng }
      },
      {
        text: `Gira a la ${dLng > 0 ? 'derecha' : 'izquierda'} en Av. Providencia y avanza.`,
        distance: `${Math.round(totalDistKm * 350)} m`,
        icon: dLng > 0 ? 'arrow-turn-up-right-outline' : 'arrow-turn-up-left-outline',
        position: p1
      },
      {
        text: `Gira a la ${dLat > 0 ? 'izquierda' : 'derecha'} en Av. Pedro de Valdivia.`,
        distance: `${Math.round(totalDistKm * 300)} m`,
        icon: dLat > 0 ? 'arrow-turn-up-left-outline' : 'arrow-turn-up-right-outline',
        position: p2
      },
      {
        text: `Has llegado a tu destino. ${dest.title} está a la derecha.`,
        distance: '0 m',
        icon: 'checkmark-circle-outline',
        position: p3
      }
    ];

    // Cargar la ruta detallada para dibujar la línea en el mapa
    this.navigationPath = [
      { lat: startLat, lng: startLng },
      p1,
      p2,
      p3
    ];
  }

  // ==========================================
  // LÓGICA DE HISTORIAL DE RECORRIDOS (S8)
  // ==========================================

  async loadRouteHistory() {
    const saved = await this.storage.get('routeHistory');
    this.routeHistory = saved || [];
  }

  async saveRouteToHistory(restaurantName: string, duration: string, distance: string) {
    const entry = {
      restaurant: restaurantName,
      date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      duration: duration,
      distance: distance
    };

    this.routeHistory.unshift(entry);
    await this.storage.set('routeHistory', this.routeHistory);
  }

  openHistory() {
    this.loadRouteHistory();
    this.isHistoryModalOpen = true;
  }

  closeHistory() {
    this.isHistoryModalOpen = false;
  }
}


