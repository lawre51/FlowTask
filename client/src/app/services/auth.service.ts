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

@Injectable({ providedIn: 'root' })
export class AuthService {

  private taskService = inject(TaskService);
  private userService = inject(UserService)
  private router = inject(Router);
  private notificationService = inject(NotificationService);

  // Instant de la dernière vérification (évite de la répéter plusieurs fois de suite)
  // Sert à la synchro client serveur pour l'user en cours.
  private lastSync = 0;

  currentUser = signal<User | null>(null);

  constructor() {
    this.taskService.resetOnLogout();// reset AVANT le nouveau user
    //On met en sessionStorage lors du refresh de la page
    const stored = sessionStorage.getItem('user');
    if (stored) this.currentUser.set(JSON.parse(stored));
  }

  //Appelé par sigin et signup composants
  setUser(user: User) {
    this.currentUser.set(user);
    sessionStorage.setItem('user', JSON.stringify(user));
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
    this.lastSync = Date.now();
    try {
      const serverUser = await this.userService.getSessionUser();
      const current = this.currentUser();

      if (!current) {
        // Onglet sans utilisateur, mais le serveur a une session valide (connexion faite dans un autre onglet)
        this.setUser(serverUser);
        if (showMessages) this.router.navigate(['/']);
        return;
      }

      if (current._id !== serverUser._id) {
        // Le compte a changé dans un autre onglet : on repart de zéro avec le bon utilisateur
        this.clearUser(); // vide les données de l'ancien utilisateur dans les services
        this.setUser(serverUser);
        if (showMessages) {
          // {{ name }} dans le JSON est remplacé par le prénom
          this.notificationService.success(
            this.notificationService.translateError('common.sessionChanged', { name: serverUser.firstname })
          );
          this.router.navigate(['/']);
        }
      }
      // Même utilisateur : rien à faire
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
