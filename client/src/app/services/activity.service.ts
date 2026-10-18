/*
Écoute clic, clavier, souris, scroll, toucher ; appelle syncWithServer(true) au plus toutes les 30 s ;
actif seulement si currentUser existe
*/

import { Injectable, inject, effect } from '@angular/core';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ActivityService {
  private auth = inject(AuthService);

  // Au maximum un appel au serveur toutes les 30 secondes
  private readonly PING_INTERVAL_MS = 30_000;
  private lastPing = 0;
  private listening = false;

  // Les actions de l'utilisateur qu'on surveille
  private readonly events = ['click', 'keydown', 'mousemove', 'scroll', 'touchstart'];

  constructor() {
    // Dès que currentUser change : connecté = on écoute, déconnecté = on arrête
    effect(() => {
      if (this.auth.currentUser()) this.start();
      else this.stop();
    });
  }

  // Appelée à chaque action de l'utilisateur
  private onActivity = () => {
    const now = Date.now();
    // Moins de 30 s depuis le dernier appel : on ne fait rien
    if (now - this.lastPing < this.PING_INTERVAL_MS) return;
    this.lastPing = now;
    // Appelle /users/me : cela prolonge la session côté serveur
    // et gère déjà le cas "session expirée"
    this.auth.syncWithServer(true);
  };

  private start() {
    if (this.listening) return;
    this.listening = true;
    this.lastPing = Date.now(); // la connexion vient de prolonger la session
    // capture: true pour que le scroll soit bien détecté partout
    this.events.forEach(e => window.addEventListener(e, this.onActivity, { passive: true, capture: true }));
  }

  private stop() {
    if (!this.listening) return;
    this.listening = false;
    this.events.forEach(e => window.removeEventListener(e, this.onActivity, { capture: true }));
  }
}
