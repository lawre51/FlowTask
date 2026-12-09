import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection, provideAppInitializer, inject, isDevMode } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { unauthorizedInterceptor } from './interceptors/unauthorized.interceptor';
import { AuthService } from './services/auth.service';
import { TranslocoHttpLoader } from './transloco-loader';
import { provideTransloco } from '@jsverse/transloco';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withComponentInputBinding()),
    // Toutes les requêtes HTTP passent par l'intercepteur qui surveille les 401
    provideHttpClient(withInterceptors([unauthorizedInterceptor])),
    // Avant d'afficher l'application, on demande au serveur qui est connecté (au plus 3 secondes d'attente).
    // Ensuite AuthService revérifie à chaque retour sur l'onglet.
    provideAppInitializer(() => inject(AuthService).init()), provideTransloco({
        config: {
          availableLangs: ['fr', 'en'],
          defaultLang: 'fr',
          // Remove this option if your application doesn't support changing language in runtime.
          reRenderOnLangChange: true,
          prodMode: !isDevMode(),
        },
        loader: TranslocoHttpLoader
      }),
  ]
};


