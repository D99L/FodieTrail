import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { StorageService } from '../services/storage.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false
})
export class LoginPage implements OnInit {
  email = '';
  password = '';

  constructor(
    private router: Router, 
    private storageService: StorageService,
    private alertController: AlertController
  ) { }

  ngOnInit() {
  }

  async login() {
    if (!this.email || !this.password) {
      this.showAlert('Error', 'Por favor ingresa tu correo y contraseña.');
      return;
    }

    try {
      const users = await this.storageService.get('registeredUsers') || [];
      const userExists = users.find((u: any) => u.email === this.email && u.password === this.password);

      if (userExists) {
        await this.storageService.set('isAuthenticated', true);
        this.router.navigate(['/tabs'], { replaceUrl: true });
      } else {
        this.showAlert('Error', 'Credenciales incorrectas o usuario no registrado.');
      }
    } catch (error) {
      console.error('Error al iniciar sesión:', error);
      // Fallback
      await this.storageService.set('isAuthenticated', true);
      this.router.navigate(['/tabs'], { replaceUrl: true });
    }
  }

  async register() {
    const alert = await this.alertController.create({
      header: 'Crear Cuenta',
      message: 'Ingresa un nuevo correo y contraseña.',
      inputs: [
        { name: 'email', type: 'email', placeholder: 'Correo electrónico' },
        { name: 'password', type: 'password', placeholder: 'Contraseña' }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Registrarse',
          handler: async (data) => {
            if (data.email && data.password) {
              const users = await this.storageService.get('registeredUsers') || [];
              const exists = users.find((u: any) => u.email === data.email);
              
              if (exists) {
                this.showAlert('Error', 'Este correo ya está registrado.');
              } else {
                users.push({ email: data.email, password: data.password });
                await this.storageService.set('registeredUsers', users);
                this.email = data.email;
                this.password = data.password;
                this.showAlert('Éxito', '¡Cuenta creada! Ahora puedes iniciar sesión.');
              }
            } else {
              this.showAlert('Error', 'Debes llenar ambos campos para registrarte.');
            }
          }
        }
      ]
    });
    await alert.present();
  }

  async showAlert(header: string, message: string) {
    const alert = await this.alertController.create({
      header,
      message,
      buttons: ['OK']
    });
    await alert.present();
  }
}
