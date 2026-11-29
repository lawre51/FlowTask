// src/app/services/user.service.ts
/*
Notes:
viewedProfile() via rxRessource est doublon de currentUser de authService : les deux sont à jour.
Puisqu'il faut une déconnexion/reconnexion après un update du profil, donc currentUser (via authService appelé à la connexion)
égale viewedProfile() lors de l'appel du form profil (requête via userRessource).
*/

import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom, of, timeout } from 'rxjs';
import { User } from '../models/user.model';
import { environment } from '../../environments/environment';
import { TranslocoService } from '@jsverse/transloco';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private http = inject(HttpClient);
  private transloco = inject(TranslocoService);
  //private apiUrl = 'http://localhost:3000/api/users';
  //private apiUrl = 'https://0dxztn3r-3000.uks1.devtunnels.ms/api/users'
  private apiUrl = `${environment.apiUrl}/api/users`;

  // ─── FILTRE PRIVÉ (SIGNAL) ────────────────────────────────────────────
  private activeUserId = signal<string | null>(null);

  // ─── LA RESSOURCE INTERNE PRIVÉE ──────────────────────────────────────

  // Le profil de l'utilisateur consulté (toujours soi-même, route self-only)
  private userResource = rxResource({
    params: () => this.activeUserId(),
    stream: ({ params: id }) => {
      if (!id) return of(null);
      return this.http.get<User>(`${this.apiUrl}/${id}`, { withCredentials: true })
    }
  });

  // ─── SIGNAUX PUBLICS EN LECTURE SEULE ────────────────────────────────
  public readonly viewedProfile = this.userResource.value;
  public readonly viewedProfileStatus = this.userResource.status;
  public readonly viewedProfileError = this.userResource.error;

  // ─── LES MÉTHODES OFFICIELLES DU SERVICE ─────────────────────────────

  // 1. Déclencher la récupération d'un profil par son ID
  getUserById(id: string): void {
    this.activeUserId.set(id);
  }

  // 2. Connexion
  async signin(credentials: { email: string; password: string }): Promise<User> {
    return firstValueFrom(
      // On ajoute le fuseau horaire du navigateur aux identifiants envoyés
      this.http.post<User>(
        `${this.apiUrl}/signin`,
        { ...credentials, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone },
        { withCredentials: true }
      )
    );
  }


  // Demande au serveur quel utilisateur est connecté (selon le cookie de session).
  // timeout : si le serveur ne répond pas en 3 secondes, on abandonne pour ne pas bloquer le démarrage de l'application.
  // Une réponse 401 lève une erreur : c'est AuthService.syncWithServer() qui la traite. (cas d'un user supprimé entre temps)
  getSessionUser(): Promise<User> {
    return firstValueFrom(
      this.http.get<User>(`${this.apiUrl}/me`, { withCredentials: true }).pipe(timeout(3000))
    );
  }


  /*
  Déconnexion côté serveur (détruit la session et supprime le cookie connect.sid).
  Même style que signin() : Promise + withCredentials, pour que le navigateur envoie le cookie à détruire.
  Le {} est le corps de la requête. Il est nécessaire, car post exige un corps,
  mais il est vide et la route /signout ne le lit pas.
  */
  async signout(): Promise<void> {
    await firstValueFrom(
      this.http.post<void>(`${this.apiUrl}/signout`, {}, { withCredentials: true })
    );
  }

  // 3. Inscription (avec ou sans invitationToken)
  //async createUser(user: Partial<User> | FormData | { formData: FormData; invitationToken: string | null; }): Promise<{ user: User; organization: any }> {
  async createUser(user: FormData): Promise<{ user: User; organization: any }> {
    return firstValueFrom(
      this.http.post<{ user: User; organization: any }>(this.apiUrl, user, { withCredentials: true })
    );
  }

  // 4. Modifier son propre profil
  async updateUser(id: string, user: Partial<User> | FormData): Promise<{ user: User }> {
    const result = await firstValueFrom(
      this.http.put<{ user: User }>(`${this.apiUrl}/${id}`, user, { withCredentials: true })
    );
    this.userResource.reload();
    return result;
  }

  // 5. Supprimer (soft-delete) son propre compte
  async deleteUser(id: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/${id}`, { withCredentials: true }));
  }

  // 6. Mot de passe oublié
  async forgotPassword(email: string): Promise<any> {
    return firstValueFrom(
      this.http.post(`${this.apiUrl}/forgot-password`, { email, lang: this.transloco.getActiveLang() }, { withCredentials: true })
    );
  }

  // 7. Réinitialisation du mot de passe
  async resetPassword(token: string, password: string): Promise<any> {
    return firstValueFrom(
      this.http.post(`${this.apiUrl}/reset-password`, { token, password }, { withCredentials: true })
    );
  }

  resetViewedProfile(): void {
    this.activeUserId.set(null);
  }
}
