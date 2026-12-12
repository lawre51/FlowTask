// src/app/services/project.service.ts
import { Injectable, inject, signal, computed, linkedSignal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom, of } from 'rxjs';
import { Project, ProjectMember } from '../models/project.model';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';//pour savoir s'il y a un utilisateur connecté côté client

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  //private apiUrl = 'http://localhost:3000/api/projects';
  //private apiUrl = 'https://0dxztn3r-3000.uks1.devtunnels.ms/api/projects';
  private apiUrl = `${environment.apiUrl}/api/projects`;

  // ─── FILTRES DE RECHERCHE PRIVÉS (SIGNALS) ───────────────────────────
  //private activeProjectId = signal<string | null>(null);
    // Identifiant (texte) de l'utilisateur connecté
  private userId = computed(() => this.authService.currentUser()?._id);

  // Projet consulté : repasse automatiquement à null quand l'identifiant de l'utilisateur change.
  /* On aurait pu injecter le ProjectService dans le AuthService pour que ce dernier réinitialise le projet actif
  activeProjectId.set(null) quand l'utilisateur change (connexion d'un autre compte, déconnexion).
  Mais ça aurait créé une dépendance circulaire entre les deux services (ProjectService injecte déjà AuthService).
  On choisi de faire un linkedSignal() qui repasse automatiquement à null quand l'identifiant de l'utilisateur change.
  Pour contourner ce cercle, il aurait fallu injecter l'Injector dans AuthService et récupérer ProjectService
  seulement au moment de la déconnexion : this.injector.get(ProjectService).resetActiveProject().
  On a préféré linkedSignal() : le service se remet à zéro tout seul, sans que AuthService ait à connaître ProjectService. */
  private activeProjectId = linkedSignal<string | undefined, string | null>({
    source: this.userId,
    computation: () => null
  });

  // ─── LES 3 RESSOURCES INTERNES PRIVÉES ───────────────────────────────

  // [1] Mes projets (tous rôles, toutes organisations confondues)
  private myProjectsResource = rxResource({
    //Pas user connecter, la ressource reste au repos
    params: () => this.authService.currentUser()?._id,
    stream: () => this.http.get<Project[]>(`${this.apiUrl}/mine`, { withCredentials: true })
  });

  // [2] Le projet actuellement consulté
  private currentProjectResource = rxResource({
    params: () => {
      //Dès que l'utilisateur change, le projet est rechargé avec le rôle du nouveau.
      const userId = this.authService.currentUser()?._id;
      const id = this.activeProjectId();
      return userId ? { userId, id } : undefined;
    },
    stream: ({ params }) => {
      const id = params.id;
      // Aucun projet sélectionné : pas de requête. Cas après un changement d'utilisateur, car activeProjectId repasse alors à null.
      if (!id || id === 'null' || id === 'undefined') return of(null);
      return this.http.get<Project>(`${this.apiUrl}/${id}`, { withCredentials: true })
    }
  });

  // [3] Les membres du projet actuellement consulté
  private projectMembersResource = rxResource({
    params: () => this.activeProjectId(),
    stream: ({ params: id }) => {
      if (!id || id === 'null' || id === 'undefined') return of([] as ProjectMember[]);
      return this.http.get<ProjectMember[]>(`${this.apiUrl}/${id}/members`, { withCredentials: true })
    }
  });

  // ─── SIGNAUX PUBLICS EN LECTURE SEULE ────────────────────────────────
  public readonly myProjects = this.myProjectsResource.value;
  public readonly currentProject = this.currentProjectResource.value;
  public readonly projectMembers = this.projectMembersResource.value;

  public readonly myProjectsStatus = this.myProjectsResource.status;
  public readonly currentProjectStatus = this.currentProjectResource.status;
  public readonly projectMembersStatus = this.projectMembersResource.status;

  public readonly myProjectsError = this.myProjectsResource.error;
  public readonly currentProjectError = this.currentProjectResource.error;
  public readonly projectMembersError = this.projectMembersResource.error;
  // ─── LES MÉTHODES OFFICIELLES DU SERVICE ─────────────────────────────

  getMyProjects(): void {
    this.myProjectsResource.reload();
  }

  getProjectById(id: string): void {
    this.activeProjectId.set(id);
  }


  /*
  Notes: creatorMembership est le document ProjectMember créé automatiquement par le backend pour le créateur du projet,
  avec le rôle manager d'office.
  Le backend le renvoie dans la réponse de POST /projects pour une seule raison concrète : donner l'id du document projectMember
  — un identifiant différent de l'userId, que le frontend ne peut pas deviner puisqu'il est généré par MongoDB au moment
  de la création côté serveur.
  On en a besoin uniquement si, dans le formulaire, on choisi de céder le rôle de manager à quelqu'un d'autre dès la création.
  Pour appeler changeMemberRole(projectId, memberId, nouveauRole), il faut ce memberId précis (celui de la ligne ProjectMember)
  */
  async createProject(name: string, orgId: string, notes?: string): Promise<{ project: Project; creatorMembership: { _id: string } }> {
    const result = await firstValueFrom(
      this.http.post<{ project: Project; creatorMembership: { _id: string } }>(this.apiUrl, { name, orgId, notes }, { withCredentials: true })
    );
    this.refreshAllResources();
    return result;
  }

  async updateProject(id: string, data: Partial<Pick<Project, 'name' | 'notes'>>): Promise<Project> {
    const result = await firstValueFrom(
      this.http.put<{ project: Project }>(`${this.apiUrl}/${id}`, data, { withCredentials: true })
    );
    this.refreshAllResources();
    return result.project;
  }

  async deleteProject(id: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/${id}`, { withCredentials: true }));
    this.refreshAllResources();
  }



  async addMember(projectId: string, userId: string, role: 'manager' | 'contributeur' = 'contributeur'): Promise<void> {
    await firstValueFrom(
      this.http.post(`${this.apiUrl}/${projectId}/members`, { userId, role }, { withCredentials: true })
    );
    this.projectMembersResource.reload();
  }

  async changeMemberRole(projectId: string, memberId: string, role: 'manager' | 'contributeur'): Promise<void> {
    await firstValueFrom(
      this.http.put(`${this.apiUrl}/${projectId}/members/${memberId}`, { role }, { withCredentials: true })
    );
    this.projectMembersResource.reload();
  }

  async removeMember(projectId: string, memberId: string): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${this.apiUrl}/${projectId}/members/${memberId}`, { withCredentials: true })
    );
    this.projectMembersResource.reload();
  }

  resetActiveProject(): void {
    this.activeProjectId.set(null);
  }

  public refreshAllResources(): void {
    this.myProjectsResource.reload();
  }
}
