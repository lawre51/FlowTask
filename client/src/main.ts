import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { TranslocoService } from '@jsverse/transloco';

bootstrapApplication(App, appConfig)
  .then((appRef) => {
    //Dans main.ts, il n'y a pas de composant pour recevoir le service d'après son type. On le demande donc directement à Angular
    const transloco = appRef.injector.get(TranslocoService);
    //transloco.langChanges$:flux qui envoie la langue active : tout de suite puis à chaque changement de langue.
    transloco.langChanges$.subscribe((lang) => {
      document.documentElement.lang = lang;
    });
  })
  //Attrape une erreur au démarrage ou changement de langue.
  .catch((err) => console.error(err));
