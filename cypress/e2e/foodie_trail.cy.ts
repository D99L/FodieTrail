describe('Foodie Trail App E2E Tests', () => {
  beforeEach(() => {
    // Clear storage and load page
    cy.clearLocalStorage();
  });

  it('debería redirigir al login si el usuario no está autenticado', () => {
    cy.visit('/');
    cy.url().should('include', '/login');
    cy.get('.brand-title').should('contain', 'Foodie');
    cy.contains('Tu ruta gastronómica personal').should('exist');
  });

  it('debería permitir iniciar sesión y navegar a las pestañas', () => {
    cy.visit('/login');
    cy.get('.btn-login').click();
    cy.url().should('include', '/tabs/tab1');
    cy.contains('Tu ubicación actual').should('exist');
  });

  it('debería alternar el modo oscuro', () => {
    cy.visit('/login');
    cy.get('.btn-login').click();
    cy.url().should('include', '/tabs/tab1');
    
    // Comprobar clase dark-theme en el body al alternar
    cy.get('body').then(($body) => {
      const isInitialDark = $body.hasClass('dark-theme');
      
      // Hacer clic en el botón de alternar tema (sol de sol/luna) en el toolbar
      cy.get('ion-buttons[slot="end"] ion-button').last().click();
      
      if (isInitialDark) {
        cy.get('body').should('not.have.class', 'dark-theme');
      } else {
        cy.get('body').should('have.class', 'dark-theme');
      }
    });
  });

  it('debería navegar a la pestaña de mapa (tab2) y mostrar botones del mapa', () => {
    cy.visit('/login');
    cy.get('.btn-login').click();
    cy.url().should('include', '/tabs/tab1');
    
    // Navegar a Tab 2 (Dónde Comer)
    cy.get('ion-tab-button[tab="tab2"]').click();
    cy.url().should('include', '/tabs/tab2');
    
    // Comprobar presencia de controles del mapa y contenedores estáticos
    cy.get('ion-fab-button').should('have.length', 2);
    cy.get('.map-container').should('exist');
    cy.contains('Dónde Comer').should('exist');
    cy.contains('Locales recomendados').should('exist');
  });

  it('debería navegar a la pestaña de diario (tab3) y ver las secciones', () => {
    cy.visit('/login');
    cy.get('.btn-login').click();
    cy.url().should('include', '/tabs/tab1');
    
    // Navegar a Tab 3 (Mi Diario)
    cy.get('ion-tab-button[tab="tab3"]').click();
    cy.url().should('include', '/tabs/tab3');
    
    // Comprobar segmentos y logros
    cy.get('ion-segment-button').contains('Mis Memorias').should('exist');
    cy.get('ion-segment-button').contains('Recetas Favoritas').should('exist');
    cy.get('h3').contains('Mis Logros Foodie').should('exist');
  });
});
