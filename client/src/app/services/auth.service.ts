/*
Notes:
Le service est injectable, Angular gère ce service sous forme de singleton.
Le constructeur est exécuté une seule fois au tout premier chargement de l'application
(lors de la première fois qu'un composant ou un autre service demande Angular d'injecter AuthService).
A l'init ou rafraîchissement (F5), on hydrate le signal à partir des données résiduelles de sessionStorage.
A la connexion/Inscription, met à jour le signal et sauvegard een sessionStorage pour les futurs rafraîchissements.
Déconnexion , nettoie le signal et supprime le sdonnées de sessionStorage.
*/

import { Injectable, signal,inject } from '@angular/core';
import { User } from '../models/user.model';
import { TaskService } from './task.service';
import { UserService } from './user.service';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private taskService = inject(TaskService);
  private userService = inject(UserService)

  currentUser = signal<User | null>(null);

  constructor() {
  this.taskService.resetOnLogout();// reset AVANT le nouveau user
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
}
