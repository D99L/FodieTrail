import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:4200',
    viewportWidth: 375,  // Simulating mobile screen width
    viewportHeight: 667, // Simulating mobile screen height
    supportFile: false,  // Disabling support file for simplicity
    includeShadowDom: true,
  },
});
