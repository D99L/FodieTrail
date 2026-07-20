import { Component, OnInit } from '@angular/core';
import { ApiService } from '../services/api.service';
import { LocationService } from '../services/location.service';
import { Router } from '@angular/router';
import { StorageService } from '../services/storage.service';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  standalone: false,
})
export class Tab1Page implements OnInit {
  categories: any[] = [];
  restaurants: any[] = [];
  filteredRestaurants: any[] = [];
  
  isLoading = true;
  errorMessage = '';

  // Estado del modal de recetas de categoría
  isModalOpen = false;
  selectedCategoryName = '';
  categoryMeals: any[] = [];
  isLoadingMeals = false;

  // Estados para detalles de receta y favoritos (S8)
  isRecipeModalOpen = false;
  selectedRecipe: any = null;
  isLoadingRecipe = false;
  isOnline = true;
  favoriteRecipes: any[] = [];

  // Recomendación sorpresa (Chef's Pick) (S8)
  chefPickMeal: any = null;
  isLoadingChefPick = false;

  // Dark Mode and Filter state
  isDarkMode = false;
  selectedFilter = 'Todos';
  searchQuery = '';

  // Traducciones de categorías
  categoryTranslations: { [key: string]: string } = {
    'Beef': 'Carnes de Res',
    'Chicken': 'Pollo y Aves',
    'Dessert': 'Postres',
    'Lamb': 'Cordero',
    'Miscellaneous': 'Platos Varios',
    'Pasta': 'Pastas',
    'Pork': 'Cerdo',
    'Seafood': 'Mariscos',
    'Side': 'Acompañamientos',
    'Starter': 'Entradas',
    'Vegan': 'Vegano',
    'Vegetarian': 'Vegetariano',
    'Breakfast': 'Desayunos',
    'Goat': 'Cabra'
  };

  constructor(
    private api: ApiService,
    private locationService: LocationService,
    private router: Router,
    private storage: StorageService
  ) {}

  ngOnInit() {
    this.isDarkMode = localStorage.getItem('dark-theme') === 'true' || document.body.classList.contains('dark-theme');
    this.loadCategories();
    this.locationService.startTracking();
    this.loadFavorites();
    this.loadChefPick();

    // Validar conectividad de red inicial
    this.isOnline = navigator.onLine;

    // Escuchar cambios de red
    window.addEventListener('online', () => {
      this.isOnline = true;
      this.errorMessage = '';
    });
    window.addEventListener('offline', () => {
      this.isOnline = false;
      this.errorMessage = 'Sin conexión de red (Modo Desconectado activo)';
    });
    
    // Suscribirse a los restaurantes generados
    this.locationService.restaurants.subscribe(rests => {
      this.restaurants = rests;
      this.applyFilters();
    });
  }

  toggleDarkMode() {
    this.isDarkMode = !this.isDarkMode;
    if (this.isDarkMode) {
      document.body.classList.add('dark-theme');
      localStorage.setItem('dark-theme', 'true');
    } else {
      document.body.classList.remove('dark-theme');
      localStorage.setItem('dark-theme', 'false');
    }
  }

  handleSearch(event: any) {
    this.searchQuery = event?.target?.value ? event.target.value.toLowerCase() : '';
    this.applyFilters();
  }

  selectFilter(filterName: string) {
    this.selectedFilter = filterName;
    this.applyFilters();
  }

  applyFilters() {
    let temp = [...this.restaurants];

    if (this.searchQuery) {
      temp = temp.filter(r => 
        r.title.toLowerCase().includes(this.searchQuery) || 
        r.category.toLowerCase().includes(this.searchQuery)
      );
    }

    if (this.selectedFilter === 'Rating 4.5+') {
      temp = temp.filter(r => parseFloat(r.rating) >= 4.5);
    } else if (this.selectedFilter === 'Cercanos (< 1km)') {
      const uLat = this.locationService.currentLat.value;
      const uLng = this.locationService.currentLng.value;
      temp = temp.filter(r => {
        if (!r.position) return false;
        const distDeg = Math.sqrt(Math.pow(r.position.lat - uLat, 2) + Math.pow(r.position.lng - uLng, 2));
        const distKm = distDeg * 111;
        return distKm < 1.0;
      });
    } else if (this.selectedFilter === 'Abierto ahora') {
      temp = temp.filter(r => r.id % 2 === 0);
    }

    this.filteredRestaurants = temp;
  }

  loadCategories() {
    this.isLoading = true;
    this.api.getCategories().subscribe({
      next: (res) => {
        this.categories = res;
        this.isLoading = false;
      },
      error: (err) => {
        console.error(err);
        this.errorMessage = 'Mostrando datos locales (Offline/Error)';
        this.isLoading = false;
      }
    });
  }

  openCategory(category: string) {
    this.selectedCategoryName = category;
    this.isModalOpen = true;
    this.isLoadingMeals = true;
    this.categoryMeals = [];
    
    this.api.getMealsByCategory(category).subscribe({
      next: (res) => {
        this.categoryMeals = res;
        this.isLoadingMeals = false;
      },
      error: (err) => {
        console.error(err);
        this.isLoadingMeals = false;
      }
    });
  }

  closeModal() {
    this.isModalOpen = false;
  }

  goToMap(rest: any) {
    this.router.navigate(['/tabs/tab2'], { queryParams: { targetId: rest.id } });
  }

  goToMapTab() {
    this.router.navigate(['/tabs/tab2']);
  }

  // ==========================================
  // LÓGICA DE DETALLES Y FAVORITOS (S8)
  // ==========================================

  async loadFavorites() {
    const saved = await this.storage.get('favoriteRecipes');
    this.favoriteRecipes = saved || [];
  }

  openRecipeDetail(mealId: string) {
    if (!this.isOnline) {
      // Si está offline, intentar buscar en favoritos guardados localmente
      const local = this.favoriteRecipes.find(r => r.idMeal === mealId);
      if (local) {
        this.selectedRecipe = local;
        this.isRecipeModalOpen = true;
        this.storage.set('achieve_offline', true);
      } else {
        this.errorMessage = 'Esta receta no está disponible sin conexión.';
      }
      return;
    }

    this.isLoadingRecipe = true;
    this.isRecipeModalOpen = true;
    this.selectedRecipe = null;

    this.api.getMealById(mealId).subscribe({
      next: (recipe) => {
        if (recipe) {
          // Parsear ingredientes y medidas en un array estructurado
          const ingredients = [];
          for (let i = 1; i <= 20; i++) {
            const ingredient = recipe[`strIngredient${i}`];
            const measure = recipe[`strMeasure${i}`];
            if (ingredient && ingredient.trim() !== '') {
              ingredients.push({
                name: this.translateIngredient(ingredient.trim()),
                measure: this.translateMeasure(measure ? measure.trim() : '')
              });
            }
          }
          recipe.ingredientsList = ingredients;

          // Separar instrucciones por saltos de línea para verlas ordenadas
          if (recipe.strInstructions) {
            recipe.instructionsSteps = recipe.strInstructions
              .split('\n')
              .map((step: string) => this.translateInstruction(step.trim()))
              .filter((step: string) => step.length > 0);
          } else {
            recipe.instructionsSteps = [];
          }

          this.selectedRecipe = recipe;
        }
        this.isLoadingRecipe = false;
      },
      error: (err) => {
        console.error(err);
        this.isLoadingRecipe = false;
      }
    });
  }

  closeRecipeModal() {
    this.isRecipeModalOpen = false;
  }

  async toggleFavoriteRecipe(recipe: any) {
    const index = this.favoriteRecipes.findIndex(r => r.idMeal === recipe.idMeal);
    if (index > -1) {
      // Eliminar de favoritos
      this.favoriteRecipes.splice(index, 1);
    } else {
      // Agregar a favoritos (guardando una versión compacta estructurada)
      const compactRecipe = {
        idMeal: recipe.idMeal,
        strMeal: recipe.strMeal,
        strMealThumb: recipe.strMealThumb,
        strCategory: recipe.strCategory,
        strArea: recipe.strArea,
        strYoutube: recipe.strYoutube,
        ingredientsList: recipe.ingredientsList || [],
        instructionsSteps: recipe.instructionsSteps || []
      };
      this.favoriteRecipes.push(compactRecipe);
    }

    await this.storage.set('favoriteRecipes', this.favoriteRecipes);
  }

  isRecipeFavorite(recipeId: string): boolean {
    return this.favoriteRecipes.some(r => r.idMeal === recipeId);
  }

  async loadChefPick() {
    this.isLoadingChefPick = true;
    
    if (!navigator.onLine) {
      const cached = await this.storage.get('chefPick');
      if (cached) {
        this.chefPickMeal = cached;
      }
      this.isLoadingChefPick = false;
      return;
    }

    this.api.getRandomMeal().subscribe({
      next: async (meal) => {
        if (meal) {
          this.chefPickMeal = meal;
          await this.storage.set('chefPick', meal);
          await this.storage.set('achieve_chef', true);
        } else {
          const cached = await this.storage.get('chefPick');
          if (cached) this.chefPickMeal = cached;
        }
        this.isLoadingChefPick = false;
      },
      error: async (err) => {
        console.error('Error al cargar la sugerencia del Chef:', err);
        const cached = await this.storage.get('chefPick');
        if (cached) this.chefPickMeal = cached;
        this.isLoadingChefPick = false;
      }
    });
  }

  // ==========================================
  // DICCIONARIOS Y TRADUCTOR DE INGREDIENTES (S8)
  // ==========================================

  private ingredientDict: { [key: string]: string } = {
    'kale': 'col rizada (kale)',
    'italian fennel sausages': 'salchichas italianas de hinojo',
    'cabbage': 'repollo',
    'garlic clove': 'diente de ajo',
    'garlic cloves': 'dientes de ajo',
    'onion': 'cebolla',
    'onions': 'cebollas',
    'shiitake mushrooms': 'hongos shiitake',
    'chicken stock': 'caldo de pollo',
    'salt': 'sal',
    'pepper': 'pimienta',
    'olive oil': 'aceite de oliva',
    'butter': 'mantequilla',
    'water': 'agua',
    'flour': 'harina',
    'sugar': 'azúcar',
    'egg': 'huevo',
    'eggs': 'huevos',
    'milk': 'leche',
    'cheese': 'queso',
    'rice': 'arroz',
    'tomato': 'tomate',
    'tomatoes': 'tomates',
    'potato': 'papa',
    'potatoes': 'papas',
    'mushrooms': 'champiñones',
    'chicken': 'pollo',
    'beef': 'carne de vacuno',
    'pork': 'cerdo',
    'garlic': 'ajo',
    'parsley': 'perejil',
    'lemon juice': 'jugo de limón',
    'oil': 'aceite',
    'soy sauce': 'salsa de soya',
    'ginger': 'jengibre',
    'fennel': 'hinojo',
    'oregano': 'orégano',
    'thyme': 'tomillo',
    'basil': 'albahaca',
    'mustard': 'mostaza',
    'honey': 'miel',
    'vinegar': 'vinagre',
    'red onion': 'cebolla morada',
    'carrot': 'zanahoria',
    'carrots': 'zanahorias',
    'celery': 'apio',
    'chicken breast': 'pechuga de pollo',
    'chicken breasts': 'pechugas de pollo',
    'heavy cream': 'crema espesa',
    'parmesan cheese': 'queso parmesano',
    'bacon': 'tocino',
    'spinach': 'espinaca'
  };

  private measureDict: { [key: string]: string } = {
    'bunch': 'manojo',
    'head chopped': 'cabeza picada',
    'sliced': 'rebanado',
    'cup': 'taza',
    'cups': 'tazas',
    'tsp': 'cdta',
    'tbsp': 'cda',
    'pinch': 'pizca',
    'pinches': 'pizcas',
    'g': 'g',
    'kg': 'kg',
    'ml': 'ml',
    'l': 'l',
    'oz': 'oz',
    'lb': 'lb',
    'lbs': 'lbs',
    'to serve': 'para servir',
    'for frying': 'para freír',
    'slice': 'rebanada',
    'slices': 'rebanadas',
    'clove': 'diente',
    'cloves': 'dientes',
    'handful': 'puñado',
    'handfuls': 'puñados'
  };

  private translateIngredient(name: string): string {
    if (!name) return '';
    const clean = name.trim().toLowerCase();
    if (this.ingredientDict[clean]) {
      return this.capitalizeText(this.ingredientDict[clean]);
    }
    
    // Búsqueda parcial de palabras
    let result = clean;
    Object.keys(this.ingredientDict).forEach(key => {
      const regex = new RegExp(`\\b${key}\\b`, 'g');
      result = result.replace(regex, this.ingredientDict[key]);
    });
    return this.capitalizeText(result);
  }

  private translateMeasure(measure: string): string {
    if (!measure) return '';
    const clean = measure.trim().toLowerCase();
    if (this.measureDict[clean]) {
      return this.capitalizeText(this.measureDict[clean]);
    }

    // Búsqueda parcial para unidades
    let result = clean;
    Object.keys(this.measureDict).forEach(key => {
      const regex = new RegExp(`\\b${key}\\b`, 'g');
      result = result.replace(regex, this.measureDict[key]);
    });
    return result; // Mantenemos números al inicio
  }

  private capitalizeText(val: string): string {
    if (!val) return '';
    return val.charAt(0).toUpperCase() + val.slice(1);
  }

  // Traducción de Instrucciones
  private instructionDict: { [key: string]: string } = {
    'preheat the oven': 'precalienta el horno',
    'preheat': 'precalienta',
    'bake': 'hornea',
    'boil': 'hierve',
    'chop': 'pica',
    'mix': 'mezcla',
    'add': 'agrega',
    'cook': 'cocina',
    'stir': 'revuelve',
    'serve': 'sirve',
    'heat': 'calienta',
    'fry': 'fríe',
    'simmer': 'hierve a fuego lento',
    'drain': 'escurre',
    'slice': 'corta',
    'peel': 'pela',
    'wash': 'lava',
    'cut': 'corta',
    'pour': 'vierte',
    'season': 'sazona',
    'salt and pepper': 'sal y pimienta',
    'minutes': 'minutos',
    'hours': 'horas',
    'until': 'hasta que',
    'golden brown': 'dorado',
    'soft': 'suave',
    'tender': 'tierno',
    'water': 'agua',
    'oil': 'aceite',
    'butter': 'mantequilla',
    'bowl': 'tazón',
    'pan': 'sartén',
    'pot': 'olla',
    'oven': 'horno',
    'medium': 'medio',
    'high': 'alto',
    'low': 'bajo',
    'degrees': 'grados',
    'bring to a boil': 'lleva a ebullición',
    'place': 'coloca',
    'remove': 'retira',
    'combine': 'combina',
    'whisk': 'bate',
    'blend': 'licúa',
    'garnish': 'decora',
    'taste': 'prueba',
    'cover': 'cubre'
  };

  private translateInstruction(step: string): string {
    if (!step) return '';
    let result = step;
    
    // Convertir de forma insensible a mayúsculas/minúsculas usando regex con flag "i"
    Object.keys(this.instructionDict).forEach(key => {
      const regex = new RegExp(`\\b${key}\\b`, 'gi');
      result = result.replace(regex, (match) => {
        // Mantener la primera letra mayúscula si el original la tenía
        const translation = this.instructionDict[key];
        if (match[0] === match[0].toUpperCase()) {
          return this.capitalizeText(translation);
        }
        return translation;
      });
    });
    
    return result;
  }
}
