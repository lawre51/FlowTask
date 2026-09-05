// src/app/services/task.service.ts
import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom, of } from 'rxjs';
import { Task, CreateTaskPayload } from '../models/task.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private http = inject(HttpClient);
  //private apiUrl = 'http://localhost:3000/api/tasks';
  //private apiUrl = 'https://0dxztn3r-3000.uks1.devtunnels.ms/api/tasks';
  private apiUrl = `${environment.apiUrl}/api/tasks`;

  // ─── FILTRES DE RECHERCHE PRIVÉS (SIGNALS) ───────────────────────────
  private activeProjectId = signal<string | null>(null);

  // ─── LA RESSOURCE INTERNE PRIVÉE ──────────────────────────────────────

  // Mes tâches sur le projet actuellement consulté (vue Kanban)
  private myTasksResource = rxResource({
    params: () => this.activeProjectId(),
    stream: ({ params: id }: any) => {
      //console.log('myTasksResource : projectId =', id);
      // Sécurité obligatoire : si id n'est pas une chaîne valide, on annule l'appel HTTP
      if (!id || id === 'null' || id === 'undefined') return of([] as Task[]);
      //if (!id || typeof id !== 'string') return of(null);
      return this.http.get<Task[]>(`${this.apiUrl}/projects/${id}/tasks/mine`, { withCredentials: true })
    }
  });

  // ───Tâches que le manager crée pour quelqu'un d'autre ────────────────────────────────
  private tasksAssignedByManagerSignal = signal<Task[]>([]);
  public readonly tasksAssignedByManager = this.tasksAssignedByManagerSignal.asReadonly();

  async getTasksAssignedByManager(projectId: string): Promise<Task[]> {
    const result = await firstValueFrom(
      this.http.get<Task[]>(`${this.apiUrl}/projects/${projectId}/tasks/assigned-by-manager`, { withCredentials: true })
    );
    this.tasksAssignedByManagerSignal.set(result);
    return result;
  }


  // ─── SIGNAUX PUBLICS EN LECTURE SEULE ────────────────────────────────
  public readonly myTasks = this.myTasksResource.value;
  public readonly myTasksStatus = this.myTasksResource.status;
  public readonly myTasksError = this.myTasksResource.error;

  // ─── LES MÉTHODES OFFICIELLES DU SERVICE ─────────────────────────────

  getTasksByProject(projectId: string): void {
    this.activeProjectId.set(projectId);
  }

  async createTask(projectId: string, data: CreateTaskPayload): Promise<Task> {
    //console.log('createTask : projectId =', projectId, 'data =', data);
    const result = await firstValueFrom(
      this.http.post<Task>(`${this.apiUrl}/projects/${projectId}/tasks`, data, { withCredentials: true })
    );
    this.myTasksResource.reload();
    return result;
  }

  async updateTask(taskId: string, data: Partial<CreateTaskPayload>): Promise<Task> {
    const result = await firstValueFrom(
      this.http.put<Task>(`${this.apiUrl}/tasks/${taskId}`, data, { withCredentials: true })
    );
    this.myTasksResource.reload();
    return result;
  }

  async deleteTask(taskId: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/tasks/${taskId}`, { withCredentials: true }));
    this.myTasksResource.reload();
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
    return result;
  }

  async approveTask(taskId: string): Promise<Task> {
    const result = await firstValueFrom(
      this.http.patch<Task>(`${this.apiUrl}/tasks/${taskId}/approve`, {}, { withCredentials: true })
    );
    this.myTasksResource.reload();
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
  }
}
