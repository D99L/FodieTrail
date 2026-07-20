import { Component, OnInit, ElementRef, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { AlertController, ToastController } from '@ionic/angular';
import { StorageService } from '../services/storage.service';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  standalone: false,
})
export class Tab3Page implements OnInit {
  photos: { url: string, name: string, date: string, tags: string[] }[] = [];

  // Variables para el formulario de Nueva Memoria
  tempPhotoUrl: string | null = null;
  tempTitle: string = '';
  presetTags = ['#Casero', '#Restaurante', '#Favorito'];
  selectedTags: { [key: string]: boolean } = {
    '#Casero': false,
    '#Restaurante': false,
    '#Favorito': false
  };

  selectedPhoto: string | null = null;

  // Nuevas variables (Semana 8)
  activeSegment = 'memories';
  favoriteRecipes: any[] = [];
  selectedSticker = 'none'; // 'none', 'casero', 'exquisito', 'top'
  isRecipeModalOpen = false;
  selectedRecipe: any = null;

  achievements = [
    { id: 'nav', title: 'Pata de Perro', desc: 'Iniciar una ruta guiada en el mapa', icon: 'navigate-circle-outline', unlocked: false },
    { id: 'stamp', title: 'Fotógrafo Gourmet', desc: 'Guardar una memoria con un sello', icon: 'camera-outline', unlocked: false },
    { id: 'offline', title: 'Lector Resiliente', desc: 'Ver una receta guardada Offline', icon: 'cloud-offline-outline', unlocked: false },
    { id: 'chef', title: 'Socio del Chef', desc: 'Ver la sugerencia sorpresa del Chef', icon: 'ribbon-outline', unlocked: false }
  ];

  constructor(
    private alertController: AlertController,
    private toastController: ToastController,
    private storage: StorageService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.loadGallery();
    await this.loadFavorites();
    await this.checkAchievements();
  }

  async ionViewWillEnter() {
    await this.loadGallery();
    await this.loadFavorites();
    await this.checkAchievements();
  }

  async loadFavorites() {
    const saved = await this.storage.get('favoriteRecipes');
    this.favoriteRecipes = saved || [];
  }

  async loadGallery() {
    const savedPhotos = await this.storage.get('gallery');
    if (savedPhotos) {
      this.photos = savedPhotos.map((p: any) => ({
        ...p,
        tags: p.tags || []
      }));
    }
  }

  async capturePhoto() {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt
      });

      if (image.dataUrl) {
        this.tempPhotoUrl = image.dataUrl;
      }
    } catch (e) {
      console.error('User cancelled photo', e);
    }
  }

  toggleTag(tag: string) {
    this.selectedTags[tag] = !this.selectedTags[tag];
  }

  async saveMemory() {
    if (!this.tempPhotoUrl) {
      const toast = await this.toastController.create({
        message: 'Por favor, toma una foto primero.',
        duration: 2000,
        color: 'warning',
        position: 'bottom'
      });
      await toast.present();
      return;
    }

    let finalPhotoUrl = this.tempPhotoUrl;

    // Aplicar Sello Decorativo con Canvas si se seleccionó uno
    if (this.selectedSticker !== 'none') {
      try {
        const img = new Image();
        img.src = this.tempPhotoUrl;
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
        });

        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');

        if (ctx) {
          ctx.drawImage(img, 0, 0);

          // Coordenadas para el sello en la esquina inferior derecha
          const radius = Math.min(canvas.width, canvas.height) * 0.12; // 12% del tamaño
          const centerX = canvas.width - radius - 24;
          const centerY = canvas.height - radius - 24;

          // Dibujar círculo de fondo del sello
          ctx.save();
          ctx.beginPath();
          ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
          
          let stampColor = '#E63946'; // Rojo para exquisito
          let stampText = 'EXQUISITO';
          if (this.selectedSticker === 'casero') {
            stampColor = '#10B981'; // Verde para casero
            stampText = 'CASERO';
          } else if (this.selectedSticker === 'top') {
            stampColor = '#F59E0B'; // Amarillo/Ámbar para top
            stampText = 'RECETA TOP';
          }

          ctx.fillStyle = stampColor;
          ctx.fill();
          
          // Borde blanco doble
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(2, radius * 0.08);
          ctx.stroke();

          // Sello texto principal
          ctx.fillStyle = '#ffffff';
          ctx.font = `bold ${Math.round(radius * 0.26)}px "Plus Jakarta Sans", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(stampText, centerX, centerY - (radius * 0.1));

          // Subtexto del sello
          ctx.font = `${Math.round(radius * 0.16)}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText('FOODIE TRAIL', centerX, centerY + (radius * 0.3));

          ctx.restore();
          finalPhotoUrl = canvas.toDataURL('image/jpeg', 0.9);
        }
      } catch (err) {
        console.error('Error al aplicar el sello decorativo:', err);
      }
    }

    const title = this.tempTitle.trim() || 'Sin título';
    const activeTags = Object.keys(this.selectedTags).filter(tag => this.selectedTags[tag]);

    // Si no se selecciona ningún tag, asignamos todos por defecto
    const tagsToSave = activeTags.length > 0 ? activeTags : [...this.presetTags];

    const newPhoto = {
      url: finalPhotoUrl,
      name: title,
      date: new Date().toLocaleDateString(),
      tags: tagsToSave
    };

    // Agregar al inicio del array
    this.photos.unshift(newPhoto);

    // Persistir
    await this.storage.set('gallery', this.photos);

    // Desbloquear logro de estampado (S8)
    if (this.selectedSticker !== 'none') {
      await this.storage.set('achieve_stamp', true);
      await this.checkAchievements();
    }

    // Limpiar formulario
    this.tempPhotoUrl = null;
    this.tempTitle = '';
    this.selectedSticker = 'none';
    this.selectedTags = {
      '#Casero': false,
      '#Restaurante': false,
      '#Favorito': false
    };

    const successToast = await this.toastController.create({
      message: '¡Memoria gastronómica guardada con sello!',
      duration: 2000,
      color: 'success',
      position: 'bottom'
    });
    await successToast.present();
  }

  // Mantenemos la función takePhoto para retrocompatibilidad
  async takePhoto() {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Prompt
      });

      if (image.dataUrl) {
        this.promptPhotoName(image.dataUrl);
      }
    } catch (e) {
      console.error('User cancelled photo', e);
    }
  }

  async promptPhotoName(dataUrl: string) {
    const alert = await this.alertController.create({
      header: 'Guardar Memoria',
      message: 'Dale un nombre a este platillo:',
      inputs: [
        {
          name: 'title',
          type: 'text',
          placeholder: 'Ej. Mi primer sushi'
        }
      ],
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Guardar',
          handler: (data) => {
            const title = data.title || 'Sin título';
            this.savePhoto(dataUrl, title);
          }
        }
      ]
    });

    await alert.present();
  }

  async savePhoto(dataUrl: string, title: string) {
    const newPhoto = {
      url: dataUrl,
      name: title,
      date: new Date().toLocaleDateString(),
      tags: [...this.presetTags] // 3 default preset tags
    };
    
    this.photos.unshift(newPhoto);
    await this.storage.set('gallery', this.photos);
  }

  viewPhoto(url: string) {
    this.selectedPhoto = url;
  }
  
  closePhoto() {
    this.selectedPhoto = null;
  }

  async confirmDelete(index: number) {
    const alert = await this.alertController.create({
      header: 'Eliminar Memoria',
      message: '¿Estás seguro que deseas borrar esta foto de tu diario?',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Borrar',
          role: 'destructive',
          handler: () => this.deletePhoto(index)
        }
      ]
    });
    await alert.present();
  }

  async deletePhoto(index: number) {
    this.photos.splice(index, 1);
    await this.storage.set('gallery', this.photos);
  }

  async shareMemory(photo: any) {
    if (navigator.share) {
      try {
        await navigator.share({
          title: photo.name,
          text: `Mira este platillo delicioso: ${photo.name}`,
          url: photo.url
        });
      } catch (err) {
        console.error('Error sharing memory:', err);
      }
    } else {
      const toast = await this.toastController.create({
        message: '¡Compartido con éxito!',
        duration: 2000,
        color: 'success',
        position: 'bottom'
      });
      await toast.present();
    }
  }

  // ==========================================
  // LÓGICA DE DETALLE Y BORRADO DE FAVORITOS (S8)
  // ==========================================

  openRecipeDetail(recipe: any) {
    this.selectedRecipe = recipe;
    this.isRecipeModalOpen = true;
  }

  closeRecipeModal() {
    this.isRecipeModalOpen = false;
  }

  async removeFavoriteRecipe(recipeId: string) {
    const alert = await this.alertController.create({
      header: 'Quitar Favorito',
      message: '¿Estás seguro que deseas quitar esta receta de tu estante de favoritos?',
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel'
        },
        {
          text: 'Quitar',
          role: 'destructive',
          handler: async () => {
            const index = this.favoriteRecipes.findIndex(r => r.idMeal === recipeId);
            if (index > -1) {
              this.favoriteRecipes.splice(index, 1);
              await this.storage.set('favoriteRecipes', this.favoriteRecipes);
            }
          }
        }
      ]
    });
    await alert.present();
  }

  // ==========================================
  // LÓGICA DE MEDALLAS / LOGROS (S8)
  // ==========================================

  async checkAchievements() {
    const nav = await this.storage.get('achieve_nav');
    const stamp = await this.storage.get('achieve_stamp');
    const offline = await this.storage.get('achieve_offline');
    const chef = await this.storage.get('achieve_chef');

    this.achievements.forEach(a => {
      if (a.id === 'nav') a.unlocked = !!nav;
      if (a.id === 'stamp') a.unlocked = !!stamp;
      if (a.id === 'offline') a.unlocked = !!offline;
      if (a.id === 'chef') a.unlocked = !!chef;
    });
  }

  getUnlockedCount(): number {
    return this.achievements.filter(a => a.unlocked).length;
  }

  async logout() {
    await this.storage.remove('isAuthenticated');
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}
