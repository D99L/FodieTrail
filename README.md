<h1 align="center">
  <br>
  <img src="https://ionicframework.com/docs/icons/logo-react-icon.png" alt="Foodie Trail" width="120">
  <br>
  Foodie Trail
  <br>
</h1>

<h4 align="center">Bitácora y Guía Gastronómica Móvil desarrollada con Ionic, Angular y Capacitor.</h4>

<p align="center">
  <img src="https://img.shields.io/badge/Ionic-3880FF?style=for-the-badge&logo=ionic&logoColor=white">
  <img src="https://img.shields.io/badge/Angular-DD0031?style=for-the-badge&logo=angular&logoColor=white">
  <img src="https://img.shields.io/badge/Capacitor-119EFF?style=for-the-badge&logo=capacitor&logoColor=white">
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white">
  <img src="https://img.shields.io/badge/Android-3DDC84?style=for-the-badge&logo=android&logoColor=white">
</p>

<p align="center">
  <a href="#-características-principales">Características</a> •
  <a href="#-instalación-y-configuración">Instalación</a> •
  <a href="#-arquitectura-y-seguridad">Arquitectura</a> •
  <a href="#-pruebas-automatizadas">Pruebas (QA)</a> •
  <a href="#-compilación-y-distribución">Distribución</a>
</p>

---

## 🚀 Características Principales

**Foodie Trail** es una aplicación móvil híbrida diseñada para los amantes del turismo culinario. Permite descubrir recetas internacionales, ubicar locales gastronómicos recomendados, crear rutas interactivas con guía de voz y registrar un diario de memorias.

### 🍽️ Explorar y Descubrir (Pestaña 1)
*   **Sugerencia del Chef:** Muestra una receta destacada diaria consumiendo la API Rest *TheMealDB* con persistencia local.
*   **Buscador Avanzado:** Filtra restaurantes por nombre, categoría, valoración (Rating 4.5+), estado de apertura o proximidad (< 1 km).
*   **Traducción en Tiempo Real:** Traducciones automatizadas de ingredientes y pasos de preparación al español.
*   **Modo Oscuro Glassmorphic:** Interfaz premium con guardado persistente de las preferencias visuales del usuario.

### 🗺️ Mapa y Navegación Turn-by-Turn (Pestaña 2)
*   **Mapa Interactivo:** Localización exacta del usuario mediante GPS y marcadores dinámicos.
*   **Ruteo y Estadísticas:** Calcula distancia en kilómetros y tiempo estimado a pie hacia el local seleccionado.
*   **Navegación Asistida:** Guía paso a paso con **locución de voz nativa** (`Web Speech API`).
*   **Simulador de GPS:** Marcha simulada paso a paso para pruebas en entornos cerrados.

### 📸 Diario Gastronómico y Logros (Pestaña 3)
*   **Cámara de Memorias nativa:** Captura de fotografías usando `@capacitor/camera`.
*   **Editor de Sellos (Canvas API):** Superpone medallas decorativas (`EXQUISITO`, `CASERO`, `RECETA TOP`) sobre las fotos antes de guardarlas.
*   **Recetario Offline:** Guarda recetas favoritas para consulta sin conexión a internet.
*   **Sistema de Logros:** Desbloqueo en tiempo real de medallas al cumplir misiones dentro de la app (ej. completar una ruta, usar app sin red).

---

## 🔒 Arquitectura y Seguridad

*   **Autenticación (AuthGuard):** Protección estricta de rutas. Validación de credenciales locales forzada en el arranque para proteger la bitácora personal.
*   **Persistencia Offline (SQLite / IndexedDB):** Integración con `@ionic/storage-angular` para garantizar funcionalidad, acceso a favoritos y carga de caché cuando la red falla o está ausente.
*   **Gestión de Permisos Nativos:** Control directo de permisos de GPS (`ACCESS_FINE_LOCATION`) y Cámara en el núcleo nativo de Android.

---

## 💻 Requisitos del Entorno de Desarrollo

Asegúrate de contar con lo siguiente configurado en tu máquina:
*   **Node.js** (v18.0.0 o superior)
*   **Java JDK** (JDK 17 recomendado, integrado vía JBR en Android Studio)
*   **Android Studio** y Android SDK.
*   **Ionic CLI** (`npm install -g @ionic/cli`)

---

## 📦 Instalación y Configuración

1. Clona este repositorio:
   ```bash
   git clone https://github.com/tu-usuario/foodie-trail.git
   cd foodie-trail
   ```
2. Instala las dependencias:
   ```bash
   npm install
   ```
3. Ejecuta la aplicación en el navegador:
   ```bash
   npm start
   ```

---

## 🧪 Pruebas Automatizadas (QA)

El proyecto cuenta con una sólida cobertura de pruebas para garantizar la calidad en producción.

### A. Pruebas Unitarias (Jasmine & Karma)
Valida la lógica algorítmica de servicios, componentes y guardias (AuthGuard, cálculos de distancias y filtros).
```bash
# Modo interactivo
npm run test

# Modo headless (CI/CD)
npm run test -- --watch=false
```

### B. Pruebas End-to-End E2E (Cypress)
Automatizan el flujo del usuario desde el Login (pantalla de bienvenida), navegación por pestañas y configuración del sistema.
```bash
# Ejecutar en segundo plano
npm run e2e:run

# Abrir interfaz gráfica de Cypress
npm run e2e:open
```

---

## 🚀 Compilación y Distribución

El proyecto incluye automatización mediante scripts (`build_final.ps1` en Windows) que gestionan el pipeline completo de distribución nativa.

Este proceso ejecuta:
1. `npm run build`: Generación de assets de producción web.
2. `npx cap sync android`: Inyección de assets y dependencias en la plataforma nativa.
3. Configuración de **JAVA_HOME** al JBR de Android Studio.
4. Generación y firma segura con `apksigner` y `zipalign`.
5. Salida del empaquetado optimizado en `app-release-final.apk` listo para Google Play Console.

Consulta [Ficha_Play_Store.md](./Ficha_Play_Store.md) para revisar los lineamientos editoriales, configuración PEGI 3 y declaraciones de privacidad (Data Safety) presentados a la tienda.

---
> Proyecto desarrollado para la **Evaluación Final Transversal (EFT)** de Programación de Aplicaciones Móviles.
