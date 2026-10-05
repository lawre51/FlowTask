// src/app/services/project.service.ts
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom, of, catchError } from 'rxjs';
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
  private triggerMine = signal<number>(0);
  private activeProjectId = signal<string | null>(null);

  // ─── LES 3 RESSOURCES INTERNES PRIVÉES ───────────────────────────────

  // [1] Mes projets (tous rôles, toutes organisations confondues)
  private myProjectsResource = rxResource({
    //params: () => ({ trigger: this.triggerMine() }),
    // Pas d'utilisateur connecté côté client => params vaut undefined => la ressource reste 'idle' :
    // aucune requête GET /mine n'est envoyée (donc pas de 401) et projects() renvoie undefined sans exception.
    // Dès qu'un utilisateur se connecte, currentUser() change, les params se recalculent et la requête part.
    params: () => this.authService.currentUser() ? { trigger: this.triggerMine() } : undefined,
    stream: () => this.http.get<Project[]>(`${this.apiUrl}/mine`, { withCredentials: true })
  });

  // [2] Le projet actuellement consulté
  private currentProjectResource = rxResource({
    params: () => this.activeProjectId(),
    stream: ({ params: id }) => {
      //console.log('TEST', id, typeof id)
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
    //this.triggerMine.update(n => n + 1);
    /*
    À la connexion : la ressource est déjà en chargement (triggerMine(0) à l'instance du service),
    donc reload() est ignoré. Home réutilise la requête en cours, ce qui donne une seule requête mine et plus d'annulation.
    */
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
