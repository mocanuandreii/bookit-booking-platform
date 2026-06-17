import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideAppInitializer, inject } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';

import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptorsFromDi()),
    // Restoreaza sesiunea Cognito existenta inainte ca router guards sa ruleze,
    // altfel un refresh de pagina ar deconecta utilizatorul (currentUser() inca null).
    provideAppInitializer(() => inject(AuthService).loadFromStorage()),
  ]
};
