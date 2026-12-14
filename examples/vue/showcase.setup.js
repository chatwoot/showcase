import './src/styles.css';
import { defineSetupVue3 } from '@chatwoot/showcase/client';
import { watchEffect } from 'vue';

export const setupVue3 = defineSetupVue3(({ app, globals }) => {
  app.provide('appName', 'Showcase example');
  watchEffect(() => {
    document.documentElement.dataset.density = globals.density;
  });
});
