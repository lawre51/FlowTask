import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom, of } from 'rxjs';
import { Project } from '../models/project.model';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api/projects';

  // ─── FILTRES DE RECHERCHE PRIVÉS (SIGNALS) ───────────────────────────
  private userFilter = signal<{ userId: string; society: string } | null>(null);
  private activeProjectId = signal<string | null>(null);
  private triggerAll = signal<number>(0);

  // ─── LES 3 RESSOURCES INTERNES PRIVÉES ───────────────────────────────

  // [1] Tous les projets
  private allProjectsResource = rxResource({
    params: () => ({ trigger: this.triggerAll() }),
    stream: () => this.http.get<Project[]>(this.apiUrl, { withCredentials: true })
  });

  // [2] Les projets de l'utilisateur connecté
  private userProjectsResource = rxResource({
    params: () => this.userFilter(),
    stream: ({ params: filter }) => {
      if (!filter) return of([] as Project[]);
      return this.http.get<Project[]>(`${this.apiUrl}/user/${filter.userId}/${filter.society}`, { withCredentials: true });
    }
  });

  // [3] Le détail d'un seul projet par son ID
  private singleProjectResource = rxResource({
    params: () => this.activeProjectId(),
    stream: ({ params: id }) => {
      if (!id) return of(null);
      return this.http.get<Project>(`${this.apiUrl}/${id}`, { withCredentials: true });
    }
  });

  // ─── SIGNAUX PUBLICS EN LECTURE SEULE ────────────────────────────────
  // Les composants liront ces signaux sans pouvoir tricher avec .set() ou .update()
  public readonly allProjects = this.allProjectsResource.value;
  public readonly projects = this.userProjectsResource.value;
  public readonly currentProject = this.singleProjectResource.value;

  // Pratique pour afficher des spinners/loaders dans tes templates HTML si besoin :
  public readonly currentProjectStatus = this.singleProjectResource.status;
  public readonly projectsStatus = this.userProjectsResource.status;

  // ─── LES 6 MÉTHODES OFFICIELLES DU SERVICE ─────────────────────────────

  // 1. Récupérer tous les projets
  getProjects(): void {
    this.triggerAll.update(n => n + 1);
  }

  // 2. Déclencher la récupération des projets d'un utilisateur spécifique
  getProjectsByUser(userId: string, society: string): void {
    this.userFilter.set({ userId, society });
  }

  // 3. Déclencher la récupération d'un projet par son ID
  getProjectById(id: string): void {
    this.activeProjectId.set(id);
  }

  // 4. Créer un projet
  async createProject(project: Partial<Project>): Promise<Project> {
    const newProject = await firstValueFrom(this.http.post<Project>(this.apiUrl, project, { withCredentials: true }));
    this.refreshAllResources();
    return newProject;
  }

  // 5. Modifier un projet
  async updateProject(id: string, project: Partial<Project>): Promise<Project> {
    const updated = await firstValueFrom(this.http.put<Project>(`${this.apiUrl}/${id}`, project, { withCredentials: true }));
    this.refreshAllResources();
    return updated;
  }

  // 6. Supprimer un projet
  async deleteProject(id: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/${id}`, { withCredentials: true }));
    this.refreshAllResources();
  }

  /*Réinitialiser explicitement activeProjectId (donc currentProject) quand on ouvre le formulaire en mode création afin d'éviter
  que currentProject contienne encore l'ancien projet sélectionné (service singleton qui persiste même si le précédent formulaire
  a été detruit). Cela permet d'éviter que le formulaire de création soit pré-rempli avec les données de l'ancien projet.*/
  resetCurrentProject(): void {
    this.activeProjectId.set(null);
  }
  // ─── RECHARGEMENT DES DONNÉES ─────────────────────────────────────────

  // Recharge l'intégralité des ressources de l'application
  public refreshAllResources(): void {
    this.userProjectsResource.reload(); // Pour que la Home se mette à jour après create/edit
    /*this.allProjectsResource.reload();
    this.singleProjectResource.reload();*/
  }

}
