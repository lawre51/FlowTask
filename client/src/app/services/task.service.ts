// src/app/services/task.service.ts
import { Injectable, WritableSignal, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom, of } from 'rxjs';
import { Task, CreateTaskPayload } from '../models/task.model';
import { environment } from '../../environments/environment';

export interface TaskProgress {
  completed: number;
  total: number;
  percentage: number;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  //private apiUrl = 'http://localhost:3000/api/tasks';
  //private apiUrl = 'https://0dxztn3r-3000.uks1.devtunnels.ms/api/tasks';
  private apiUrl = `${environment.apiUrl}/api/tasks`;

  // ─── FILTRES DE RECHERCHE PRIVÉS (SIGNALS) ───────────────────────────
  private activeProjectId = signal<string | null>(null);
  private activeUserId = signal<string | undefined>(undefined);


  // ─── LA RESSOURCE INTERNE PRIVÉE ──────────────────────────────────────

  // Mes tâches sur le projet actuellement consulté (vue Kanban)
  private myTasksResource = rxResource({
    params: () => this.activeProjectId(),
    stream: ({ params: id }: any) => {
      // Sécurité obligatoire : si id n'est pas une chaîne valide, on annule l'appel HTTP
      if (!id || id === 'null' || id === 'undefined') return of([] as Task[]);
      return this.http.get<Task[]>(`${this.apiUrl}/projects/${id}/tasks/mine`, { withCredentials: true })
    }
  });


  //Mes tâches tout projets confondus
  private myTasksFinishResource = rxResource({
    params: () => this.activeUserId(),
    // Valeur par défaut tant que le serveur n'a pas répondu (chargement, ou aucun utilisateur).
    // Sans elle, myTasksFinish() vaut undefined et `.length` (template) ou `for...of` (tasksByProjectMap) plantent.
    defaultValue: [] as Task[],
    stream: ({ params: id }: any) => {
      // Sécurité obligatoire : si id n'est pas une chaîne valide, on annule l'appel HTTP
      if (!id || id === 'null' || id === 'undefined') return of([] as Task[]);
      return this.http.get<Task[]>(`${this.apiUrl}/all`, { withCredentials: true })
    }
  });

  // ───Tâches que le manager crée pour quelqu'un d'autre ────────────────────────────────
  private tasksAssignedByManagerSignal = signal<Task[]>([]);
  public readonly tasksAssignedByManager = this.tasksAssignedByManagerSignal.asReadonly();
  private lastAssignedProjectId: string | null = null;
  public readonly taskCompleted = signal<number>(0);

  async getTasksAssignedByManager(projectId: string | null): Promise<Task[]> {
    this.lastAssignedProjectId = projectId;//On mémorise le dernier projectId.
    const result = await firstValueFrom(
      this.http.get<Task[]>(`${this.apiUrl}/projects/${projectId}/tasks/assigned-by-manager`, { withCredentials: true })
    );
    this.tasksAssignedByManagerSignal.set(result);
    return result;
  }

  // Rafraîchit la liste des tâches assignées par le manager pour le dernier projet consulté lors de createTask ou updateTask.
  private refreshAssignedByManager(): void {
    if (!this.lastAssignedProjectId) return;
    this.getTasksAssignedByManager(this.lastAssignedProjectId).catch(() => { });
  }

  // --------------------------------------------------------------------------------------------
  // ─── Vue manager : toutes les tâches du projet, avec la situation de chaque assigné ───
  private allProjectTasksSignal = signal<Task[]>([]);
  public readonly allProjectTasks = this.allProjectTasksSignal.asReadonly();
  private lastAllTasksProjectId: string | null = null;

  async getAllProjectTasks(projectId: string): Promise<Task[]> {
    this.lastAllTasksProjectId = projectId; // mémorisé pour les rafraîchissements
    const result = await firstValueFrom(
      this.http.get<Task[]>(`${this.apiUrl}/projects/${projectId}/tasks/all`, { withCredentials: true })
    );
    // Réponse ignorée si l'utilisateur a changé de projet ou s'est déconnecté pendant l'appel
    if (this.lastAllTasksProjectId === projectId) {
      this.allProjectTasksSignal.set(result);
    }
    return result;
  }

  // Rafraîchit la vue manager si elle a été chargée. 403 = l'utilisateur n'est plus manager : on vide la liste.
  private refreshAllProjectTasks(): void {
    if (!this.lastAllTasksProjectId) return;
    this.getAllProjectTasks(this.lastAllTasksProjectId).catch((err: any) => {
      if (err?.status === 403) this.allProjectTasksSignal.set([]);
    });
  }
  // -----------------------------------------------------------------------------------------------

  // Vide la vue manager (à l'ouverture d'un Kanban, pour ne pas afficher les tâches d'un autre projet)
  clearAllProjectTasks(): void {
    this.lastAllTasksProjectId = null;
    this.allProjectTasksSignal.set([]);
  }

  /************************Comptage pour progress barre****************** */
  // Une Map de Signals stockant les progrès par ID de projet. Car lors de chaque appel pour chaque projet on recalcule
  // le signal qui pourrait être unique pour tous.Afin d'éviter cela, on utilise une map qui associe le signal au projet.
  private projectProgressMap = new Map<string, WritableSignal<TaskProgress>>();

  getProjectProgressSignal(projectId: string): WritableSignal<TaskProgress> {

    if (!this.projectProgressMap.has(projectId)) {
      // 1. Initialisation par défaut
      this.projectProgressMap.set(
        projectId,
        signal<TaskProgress>({ completed: 0, total: 0, percentage: 0 })
      );
      // 2. Appel asynchrone unique
      this.fetchProjectProgress(projectId);
    }
    return this.projectProgressMap.get(projectId)!;
  }

  private async fetchProjectProgress(projectId: string): Promise<void> {
    try {
      // Appel à votre endpoint (qui peut renvoyer { completed, total })
      const data = await firstValueFrom(
        this.http.get<{ completed: number; total: number }>(
          `${this.apiUrl}/projects/${projectId}/tasks/stats`, { withCredentials: true }
        )
      );

      // Calcul du pourcentage sécurisé (évite la division par zéro)
      const percentage = data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0;

      // Mise à jour du Signal spécifique à ce projet
      this.projectProgressMap.get(projectId)?.set({
        completed: data.completed,
        total: data.total,
        percentage
      });
    } catch (error) {
      console.error(`Progression du projet ${projectId} indisponible :`, error);
    }
  }

  // Relance la requête pour tous les projets déjà connus
  refreshAllProjectsProgress(): void {
    for (const projectId of this.projectProgressMap.keys()) {
      this.fetchProjectProgress(projectId);
    }
  }

  // ─── SIGNAUX PUBLICS EN LECTURE SEULE ────────────────────────────────
  public readonly myTasks = this.myTasksResource.value;
  public readonly myTasksStatus = this.myTasksResource.status;
  public readonly myTasksError = this.myTasksResource.error;

  public readonly myTasksFinish = this.myTasksFinishResource.value;


  // ─── LES MÉTHODES OFFICIELLES DU SERVICE ─────────────────────────────

  getTasksByProject(projectId: string): void {
    this.activeProjectId.set(projectId);
  }

  getAllTasks(userId: string | undefined): void {
    if (this.activeUserId() === userId) {
      // Même utilisateur que la dernière fois : les params de la ressource ne changent pas, donc rien ne se recharge tout seul.
      // On force le rechargement, pour que la liste affiche les échéances à jour après des changements faits dans le Kanban.
      // reload() ne fait rien si la ressource est au repos (pas d'utilisateur) ou déjà en cours de chargement : c'est voulu.
      this.myTasksFinishResource.reload();
    } else {
      // Nouvel utilisateur (première ouverture, ou autre compte) : le changement de params déclenche déjà le chargement.
      // Appeler reload() en plus provoquerait une deuxième requête inutile.
      this.activeUserId.set(userId);
    }
  }

  async createTask(projectId: string, data: CreateTaskPayload): Promise<Task> {
    //console.log('createTask : projectId =', projectId, 'data =', data);
    const result = await firstValueFrom(
      this.http.post<Task>(`${this.apiUrl}/projects/${projectId}/tasks`, data, { withCredentials: true })
    );
    this.myTasksResource.reload();
    // Une nouvelle tâche peut arriver à échéance dans les 24h : on rafraîchit les badges
    this.myTasksFinishResource.reload();
    this.refreshAssignedByManager();// On rafraîchit la liste des tâches assignées par le manager.
    return result;
  }

  async updateTask(taskId: string, data: Partial<CreateTaskPayload>): Promise<Task> {
    const result = await firstValueFrom(
      this.http.put<Task>(`${this.apiUrl}/tasks/${taskId}`, data, { withCredentials: true })
    );
    this.myTasksResource.reload();
    // Si la date d'échéance change, le badge doit apparaître ou disparaître
    this.myTasksFinishResource.reload();
    this.refreshAssignedByManager();// On rafraîchit la liste des tâches assignées par le manager.
    this.refreshAllProjectTasks(); // On rafraîchit la vue manager si elle est chargée (la situation de l'assigné peut changer)
    return result;
  }

  async deleteTask(taskId: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/tasks/${taskId}`, { withCredentials: true }));
    this.myTasksResource.reload();
    // Une tâche supprimée ne doit plus compter dans les échéances
    this.myTasksFinishResource.reload();
    this.refreshAssignedByManager();// On rafraîchit la liste des tâches assignées par le manager.
    this.refreshAllProjectTasks(); // On rafraîchit la vue manager si elle est chargée (la situation de l'assigné peut changer)
  }

  // Suppression d'une tâche orpheline (le serveur revérifie l'orphelinat et le rôle)
  async deleteOrphanTask(taskId: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/tasks/${taskId}/orphan`, { withCredentials: true }));
    this.refreshAllProjectTasks();// On rafraîchit la vue manager si elle est chargée (la situation de l'assigné peut changer)
    this.refreshAssignedByManager(); // la tâche peut figurer dans « tâches assignées »
    this.refreshAllProjectsProgress(); // le total du projet change : la barre de progression aussi
  }


  async moveTask(taskId: string, status: string, prevTaskId: string | null, nextTaskId: string | null): Promise<Task> {
    const result = await firstValueFrom(
      this.http.patch<Task>(`${this.apiUrl}/tasks/${taskId}/move`, { status, prevTaskId, nextTaskId }, { withCredentials: true })
    );
    //this.myTasksResource.reload();
    // Mise à jour optimiste : on remplace juste la tâche modifiée dans le
    // tableau déjà en mémoire, pas de re-fetch complet (évite le clignotement).
    this.myTasksResource.update(tasks =>
      (tasks ?? []).map(t => t._id === result._id ? result : t)
    );
    // Déplacer vers "completed" doit retirer le badge (le controller exclut ce statut)
    this.myTasksFinishResource.reload();
    this.refreshAllProjectTasks(); // le statut affiché dans la vue manager change, on rafraîchit donc la vue manager.
    return result;
  }

  // Recharge la liste des tâches du projet depuis le serveur
  // (remet l'affichage dans l'état réel après un déplacement refusé car le CDK déplace visuelement la tâche mais le server a eu une erreur )
  reloadMyTasks(): void {
    this.myTasksResource.reload();
  }

  async approveTask(taskId: string): Promise<Task> {
    const result = await firstValueFrom(
      this.http.patch<Task>(`${this.apiUrl}/tasks/${taskId}/approve`, {}, { withCredentials: true })
    );
    this.myTasksResource.reload();
    this.refreshAllProjectTasks();
    return result;
  }

  resetActiveProject(): void {
    this.activeProjectId.set(null);
  }

  public refreshAllResources(): void {
    this.myTasksResource.reload();
  }

  public resetOnLogout(): void {
    this.activeProjectId.set(null);
    // On remet aussi l'utilisateur à zéro. params vaut alors undefined, la ressource myTasksFinishResource repasse
    // au repos et myTasksFinish() retombe sur sa valeur de départ []. Les tâches à échéance de l'ancien utilisateur
    // ne restent plus en mémoire après la déconnexion.
    this.activeUserId.set(undefined);
    // Vider la Map des progressions au logout et évite l'erreur 403 du guard isProjectMember sur la route /tasks/stats
    // car le service singleton conserve projectProgressMap (donc les keys projectId) de l'ancien user.
    this.projectProgressMap.clear();
    // On remet à zéro le dernier projectId , et on vide la liste en mémoire des tâches qu'un manager a créées pour quelqu'un d'autre.
    this.lastAssignedProjectId = null;
    this.tasksAssignedByManagerSignal.set([]);
    this.clearAllProjectTasks(); // la vue manager de l'ancien utilisateur ne reste pas en mémoire
  }
}
