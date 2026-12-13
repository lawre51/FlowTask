/*
Notes:
Le service est injectable, Angular gère ce service sous forme de singleton.
Le constructeur est exécuté une seule fois au tout premier chargement de l'application
(lors de la première fois qu'un composant ou un autre service demande Angular d'injecter AuthService).
A l'init ou rafraîchissement (F5), on hydrate le signal à partir des données résiduelles de sessionStorage.
A la connexion/Inscription, met à jour le signal et sauvegarde en sessionStorage pour les futurs rafraîchissements.
Déconnexion , nettoie le signal et supprime les données de sessionStorage.

Remarque: voir note sur unauthorized.interceptors.ts
*/

import { Injectable, signal, inject } from '@angular/core';
import { User } from '../models/user.model';
import { TaskService } from './task.service';
import { UserService } from './user.service';
import { Router } from '@angular/router';
import { NotificationService } from './NotificationService';
import { TranslocoService } from '@jsverse/transloco'; //pour le basculement auto dans la langue de l'user connecté.
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private taskService = inject(TaskService);
  private userService = inject(UserService)
  private router = inject(Router);
  private notificationService = inject(NotificationService);
  private transloco = inject(TranslocoService);

  // Instant de la dernière vérification (évite de la répéter plusieurs fois de suite)
  // Sert à la synchro client serveur pour l'user en cours.
  private lastSync = 0;

  currentUser = signal<User | null>(null);

  constructor() {
    this.taskService.resetOnLogout();// reset AVANT le nouveau user
    //On met en sessionStorage lors du refresh de la page
    const stored = sessionStorage.getItem('user');
    if (stored) {
      const user: User = JSON.parse(stored);
      this.currentUser.set(user);
      this.transloco.setActiveLang(user.lang);
    }
  }

  //Appelé par sigin et signup composants
  async setUser(user: User) {

    //Si un autre user est déjà connecté dans l'onglet, on le déconnecte avant de mettre le nouveau user.Cas du retour en arrière.
    const previous = this.currentUser();
    if (previous && previous._id !== user._id) {
      this.clearUser();
    }

    this.currentUser.set(user);
    sessionStorage.setItem('user', JSON.stringify(user));
    // On bascule dans la langue de l'user.
    this.transloco.setActiveLang(user.lang);
    //setUser est appelé après la connexion ou l'inscription, donc on attend le chargement de la langue de l'user connecté.
    try {
      await firstValueFrom(this.transloco.load(user.lang));
    } catch { }
  }

  clearUser() {
    this.taskService.resetOnLogout();//On remet activeProjectId à null et activUserId à undefined à la déconnexion.
    this.userService.resetViewedProfile();//Evite que l'avatar s'affiche sur signup après une déconnexion
    this.currentUser.set(null);
    sessionStorage.removeItem('user');
  }

  // Compare l'utilisateur de l'onglet avec celui que le serveur voit (cookie de session).
  // showMessages = false au démarrage : pas de message ni de redirection, les guards des routes s'en chargent.
  async syncWithServer(showMessages = true): Promise<void> {

    //On note l'heure, pour ne pas revérifier plusieurs fois en moins de 3 s.
    this.lastSync = Date.now();
    try {
      const serverUser = await this.userService.getSessionUser();
      const current = this.currentUser();

      /****************************Control 1**********************************************/
      // Nouvel onglet sans utilisateur, mais le serveur a une session valide (connexion faite dans un autre onglet)
      // On récupère l'utilisateur côté serveur et on le met dans le signal.
      /***********************************************************************************/
      if (!current) {
        await this.setUser(serverUser);
        if (showMessages) this.router.navigate(['/']);
        return;
      }

      /****************************Control 2**********************************************/
      /* Le compte a changé dans un autre onglet : on repart de zéro avec le bon utilisateur
      Scénario : onglet A connecté en user1. Dans l'onglet B, connexion en user 2. En revenant sur A, le serveur dit « user2 ».
      On vide les données d'user1 (clearUser), on installe user2, on affiche « session changée » et on va à l'accueil.
      /***********************************************************************************/
      if (current._id !== serverUser._id) {
        this.clearUser(); // vide les données de l'ancien utilisateur dans les services
        await this.setUser(serverUser);
        if (showMessages) {
          // {{ name }} dans le JSON est remplacé par le prénom
          this.notificationService.success(
            this.notificationService.translateError('common.sessionChanged', { name: serverUser.firstname })
          );
          this.router.navigate(['/']);
        }
      }

      /****************************Control 3**********************************************/
      /* L'user est le même, mais la langue a changé dans un autre onglet ou F5 : on bascule dans la langue du serveur.
      /***********************************************************************************/
      this.transloco.setActiveLang(serverUser.lang);

    } catch (err: any) {
      // 401 : plus de session valide (expirée, supprimée, déconnexion dans un autre onglet, compte supprimé)
      if (err?.status === 401 && this.currentUser()) {
        this.clearUser(); // sans appeler le serveur : la session n'existe déjà plus
        if (showMessages) {
          this.notificationService.error(this.notificationService.translateError('common.sessionExpired'));
          this.router.navigate(['/users/signin']);
        }
      }
      // Autres erreurs (serveur injoignable, délai dépassé) : on ne touche à rien, ce n'est pas une déconnexion
    }
  }

  // Lancé une fois au démarrage de l'application (voir app.config.ts)
  async init(): Promise<void> {
    await this.syncWithServer(false);

    // Retour sur l'onglet : on revérifie. Plusieurs événements partent en même temps, d'où le délai minimum de 3 secondes.
    const onReturn = () => {
      //Si dernière vérif date de moins de 3s, on ne fait rien.
      if (Date.now() - this.lastSync < 3000) return;
      //void = appelle de la fonction async sans attendre sa fin et de son résultat
      void this.syncWithServer(true);
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') onReturn();
    });
    window.addEventListener('focus', onReturn);
  }
}
