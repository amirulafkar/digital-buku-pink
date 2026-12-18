import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { apiBaseInterceptor } from './core/api-base';
import { Auth, authInterceptor } from './core/auth';
import { testLoginInterceptor } from './core/test-login';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([testLoginInterceptor, apiBaseInterceptor, authInterceptor])),
    // Restores the session from the refresh token before the first route guard runs.
    provideAppInitializer(() => inject(Auth).restore()),
  ],
};
