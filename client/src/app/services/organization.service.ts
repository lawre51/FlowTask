import { Injectable, inject, signal, computed, linkedSignal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom, of, catchError } from 'rxjs';
import { Organization, Membership } from '../models/organization.model';
import { AuthService } from './auth.service';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class OrganizationService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  //private apiUrl = 'http://localhost:3000/api/organizations';
  //private apiUrl = 'https://0dxztn3r-3000.uks1.devtunnels.ms/api/organizations';
  private apiUrl = `${environment.apiUrl}/api/organizations`;

  // ─── FILTRES DE RECHERCHE PRIVÉS (SIGNALS) ───────────────────────────
  private triggerMine = signal<number>(0);

  private userId = computed(() => this.authService.currentUser()?._id);//Surveille le changement d'user.
  //Si l'user a été déconnecté, on ne peut plus récupérer ses organisations. Donc on met activeOrgId à null.
  private activeOrgId = linkedSignal<string | undefined, string | null>({
    source: this.userId,
    computation: () => null
  });

  // ─── LES 2 RESSOURCES INTERNES PRIVÉES ───────────────────────────────

  // [1] Les organisations de l'utilisateur connecté
  private myOrganizationsResource = rxResource({
    params: () => ({
      trigger: this.triggerMine(),
      user: this.authService.currentUser() // Écoute la présence d'un user (cas d'une déconnexion)
    }),
    stream: ({ params }) => {
      // Si pas d'utilisateur connecté (déconnexion), on vide la liste immédiatement
      if (!params.user) return of([] as Organization[]);
      return this.http.get<Organization[]>(`${this.apiUrl}/mine`, { withCredentials: true })
    }
  });

  // [2] Les membres de l'organisation actuellement sélectionnée
  private orgMembersResource = rxResource({
    params: () => this.activeOrgId(),
    stream: ({ params: orgId }) => {
      if (!orgId) return of([] as Membership[]);
      return this.http.get<Membership[]>(`${this.apiUrl}/${orgId}/members`, { withCredentials: true })
    }
  });

  // ─── SIGNAUX PUBLICS EN LECTURE SEULE ────────────────────────────────
  public readonly myOrganizations = this.myOrganizationsResource.value;
  public readonly orgMembers = this.orgMembersResource.value;

  public readonly myOrganizationsStatus = this.myOrganizationsResource.status;
  public readonly orgMembersStatus = this.orgMembersResource.status;

  public readonly myOrganizationsError = this.myOrganizationsResource.error;
  public readonly orgMembersError = this.orgMembersResource.error;

  // ─── LES MÉTHODES OFFICIELLES DU SERVICE ─────────────────────────────

  // 1. Récupérer mes organisations
  getMyOrganizations(): void {
    this.triggerMine.update(n => n + 1);
    this.myOrganizationsResource.reload();
  }

  // 2. Déclencher la récupération des membres d'une organisation
  getOrgMembers(orgId: string): void {
    this.activeOrgId.set(orgId);
  }

  // 3. Créer une organisation
  async createOrganization(name: string): Promise<Organization> {
    const org = await firstValueFrom(
      this.http.post<{ organization: Organization }>(this.apiUrl, { name }, { withCredentials: true })
    );
    this.refreshAllResources();
    return org.organization;
  }

  // 4. Renommer une organisation
  async renameOrganization(orgId: string, name: string): Promise<Organization> {
    const org = await firstValueFrom(
      this.http.put<{ organization: Organization }>(`${this.apiUrl}/${orgId}`, { name }, { withCredentials: true })
    );
    this.refreshAllResources();
    return org.organization;
  }

  // 5. Supprimer une organisation (irréversible, cascade côté backend)
  async deleteOrganization(orgId: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/${orgId}`, { withCredentials: true }));
    this.refreshAllResources();
  }

  // 6. Révoquer un membre de l'organisation
  async revokeMember(orgId: string, membershipId: string): Promise<void> {
    await firstValueFrom(
      this.http.delete<void>(`${this.apiUrl}/${orgId}/members/${membershipId}`, { withCredentials: true })
    );
    this.orgMembersResource.reload();
  }

  // 7. Changer le rôle d'un membre (admin <-> membre)
  async changeMemberRole(orgId: string, membershipId: string, role: 'admin' | 'membre'): Promise<void> {
    await firstValueFrom(
      this.http.put(`${this.apiUrl}/${orgId}/members/${membershipId}`, { role }, { withCredentials: true })
    );
    this.orgMembersResource.reload();
  }

  resetActiveOrg(): void {
    this.activeOrgId.set(null);
  }

  // ─── RECHARGEMENT DES DONNÉES ─────────────────────────────────────────
  public refreshAllResources(): void {
    this.myOrganizationsResource.reload();
  }

}
