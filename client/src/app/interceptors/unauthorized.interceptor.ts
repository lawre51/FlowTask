/*
Un « intercepteur » est une petite fonction que toutes les requêtes et réponses HTTP traversent.
C'est le bon endroit pour surveiller les 401 en un seul point.
Cette fonction est appelée quand une requête part (req) ; elle transmet la requête (next(req))
et branche un guetteur (catchError) sur le retour, pour réagir quand la réponse (ou l'erreur HttpErrorResponse) arrivera plus tard.

Remarque importante:
AuthService dépend de HttpClient via les services injectés (TaskService...). HttpClient dépend de l'interceptor.
AuthService est injecté dans l'interceptor via un objet injector et non inject() classiquement: voir interceptor.
Ceci afin d'éviter les dépendances circulaires à la construction:
(AuthService ──► TaskService  ──► HttpClient ──► Intercepteur ──► AuthService).
Le cycle problématique, c'est uniquement un cycle de CONSTRUCTION (Angular qui essaie de créer A pendant qu'il crée A).
Un cycle d'utilisation (A appelle une méthode de B, B appelle une méthode de A) n'est pas un problème pour Angular
— c'est juste du code qui s'exécute normalement, à des moments différents.
C'est pour ça que Injector règle tout : il décale la création d'AuthService à un moment où HttpClient est déjà fini de construire.
À partir de là, tout n'est plus qu'utilisation → aucun blocage possible.
*/

// client/src/app/interceptors/unauthorized.interceptor.ts
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/NotificationService';

export const unauthorizedInterceptor: HttpInterceptorFn = (req, next) => {
  // On récupère les services seulement quand une erreur arrive (via l'injector) : cela évite
  // de créer AuthService trop tôt, ce qui provoquerait une dépendance circulaire (AuthService utilise HttpClient).
  const injector = inject(Injector);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const authService = injector.get(AuthService);//il renvoie l'instance déjà existante si elle a déjà été construite, sinon il la construit.

      //Deux routes gèrent leurs 401 elles-mêmes : la connexion (mauvais mot de passe : le formulaire s'en occupe)
      //et /me (la vérification de session : AuthService.syncWithServer s'en occupe).
      //Rappel: authService.syncWithServer() appelle userService.getSessionUser() → requête /me → contrôleur → 401
      // si le compte est supprimé → l'intercepteur l'ignore (isSessionCheck) → le catch de syncWithServer s'en occupe :
      // il vide currentUser, puis, hors démarrage, affiche « Votre session a expiré » et renvoie vers la connexion.
      const isSignin = req.url.includes('/users/signin');
      const isSessionCheck = req.url.includes('/users/me');   // La vérification "qui est connecté ?"

      // On n'agit que si l'application se croyait connectée. Après la première réaction, currentUser est null :
      // les autres 401 reçus en même temps sont ignorés (une seule notification, une seule redirection).
      if (error.status === 401 && !isSignin && !isSessionCheck && authService.currentUser()) {
        authService.clearUser(); // vide l'utilisateur, sans appeler le serveur : la session n'existe déjà plus
        const notification = injector.get(NotificationService);
        notification.error(notification.translateError('common.sessionExpired'));
        injector.get(Router).navigate(['/users/signin']);
      }

      return throwError(() => error); // l'erreur continue vers le code qui a fait la requête
    })
  );
};
