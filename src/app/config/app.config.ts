export interface AppConfig {
  apiUrl: string;
  enableCamera: boolean;
  enableGeolocation: boolean;
  platformName: string;
  appVersion: string;
}

const DEFAULT_CONFIGS: { [key: string]: AppConfig } = {
  android: {
    apiUrl: 'https://www.themealdb.com/api/json/v1/1',
    enableCamera: true,
    enableGeolocation: true,
    platformName: 'Android',
    appVersion: '1.0.0-android'
  },
  ios: {
    apiUrl: 'https://www.themealdb.com/api/json/v1/1',
    enableCamera: true,
    enableGeolocation: true,
    platformName: 'iOS',
    appVersion: '1.0.0-ios'
  },
  mobileweb: {
    apiUrl: 'https://www.themealdb.com/api/json/v1/1',
    enableCamera: false, // En la web no se usa la cámara nativa de Capacitor directamente
    enableGeolocation: true,
    platformName: 'Mobile Web (Navegador)',
    appVersion: '1.0.0-web'
  }
};

/**
 * Retorna la configuración de la aplicación de acuerdo con las plataformas activas.
 * @param platforms Lista de plataformas activas en el dispositivo (proporcionada por el Platform service de Ionic)
 */
export function getAppConfig(platforms: string[]): AppConfig {
  if (platforms.includes('android')) {
    return DEFAULT_CONFIGS['android'];
  } else if (platforms.includes('ios')) {
    return DEFAULT_CONFIGS['ios'];
  } else {
    return DEFAULT_CONFIGS['mobileweb'];
  }
}
