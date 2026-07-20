import { Component, OnInit } from '@angular/core';
import { Platform } from '@ionic/angular';
import { getAppConfig, AppConfig } from './config/app.config';
import { StorageService } from './services/storage.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent implements OnInit {
  config!: AppConfig;

  constructor(private platform: Platform, private storage: StorageService, private router: Router) {
    // Opción B Mejorada: Olvidar la sesión y FORZAR ir al login en frío
    this.platform.ready().then(async () => {
      try {
        await this.storage.remove('isAuthenticated');
      } catch(e) {}
      this.router.navigate(['/login'], { replaceUrl: true });
    });
  }

  ngOnInit() {
    const isDark = localStorage.getItem('dark-theme') === 'true';
    if (isDark) {
      document.body.classList.add('dark-theme');
    }
    this.platform.ready().then(() => {
      this.config = getAppConfig(this.platform.platforms());
      console.log('App Initialized with configuration for platform:', this.config.platformName, this.config);
    });
  }
}
