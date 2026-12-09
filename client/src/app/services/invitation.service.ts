// src/app/services/invitation.service.ts
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { TranslocoService } from '@jsverse/transloco';

export interface Invitation {
  _id: string;
  orgId: { _id: string; name: string } | string;
  email: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  expiresAt: string;
  emailAlreadyRegistered: boolean;
}

@Injectable({ providedIn: 'root' })
export class InvitationService {
  private http = inject(HttpClient);
  private transloco = inject(TranslocoService);
  //private orgApiUrl = 'http://localhost:3000/api/organizations';
  //private inviteApiUrl = 'http://localhost:3000/api/invitations';
  //private orgApiUrl = 'https://0dxztn3r-3000.uks1.devtunnels.ms/api/organizations';
  //private inviteApiUrl = 'https://0dxztn3r-3000.uks1.devtunnels.ms/api/invitations';
  private orgApiUrl = `${environment.apiUrl}/api/organizations`;
  private inviteApiUrl = `${environment.apiUrl}/api/invitations`;

  // ─── FILTRE PRIVÉ (SIGNAL) ────────────────────────────────────────────
  private activeToken = signal<string | null>(null);

  // ─── LA RESSOURCE INTERNE PRIVÉE ──────────────────────────────────────

  // Vérification d'un token avant affichage du formulaire d'inscription
  private invitationResource = rxResource({
    params: () => this.activeToken(),
    stream: ({ params: token }) => {
      if (!token) return of(null);
      return this.http.get<Invitation>(`${this.inviteApiUrl}/${token}`)
    }
  });

  // ─── SIGNAUX PUBLICS EN LECTURE SEULE ────────────────────────────────
  public readonly invitation = this.invitationResource.value;
  public readonly invitationStatus = this.invitationResource.status;
  public readonly invitationError = this.invitationResource.error;

  // ─── LES MÉTHODES OFFICIELLES DU SERVICE ─────────────────────────────

  // 1. Déclencher la vérification d'un token (page d'accueil du lien reçu par email)
  checkInvitation(token: string): void {
    this.activeToken.set(token);
  }

  // 2. Envoyer une invitation (réservé à isOrgAdmin)
  async inviteMember(orgId: string, email: string): Promise<void> {
    await firstValueFrom(
      this.http.post<{ message: string }>(`${this.orgApiUrl}/${orgId}/invitations`, { email, lang: this.transloco.getActiveLang() }, { withCredentials: true })
    );
  }

  // 3. Accepter l'invitation avec un compte déjà existant (connecté requis)
  async acceptInvitation(token: string): Promise<void> {
    await firstValueFrom(
      this.http.post<{ message: string }>(`${this.inviteApiUrl}/${token}/accept`, {}, { withCredentials: true })
    );
  }

  resetInvitation(): void {
    this.activeToken.set(null);
  }
}
