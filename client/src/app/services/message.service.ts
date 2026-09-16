import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, catchError, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { rxResource } from '@angular/core/rxjs-interop';
import { AuthService } from '../services/auth.service';

export interface MessageUserRef {
  _id: string;
  firstname: string;
  lastname: string;
}

export interface ReceiverEntry {
  userId: MessageUserRef;
  isRead: boolean;
  readAt: string | null;
}

export interface Message {
  _id: string;
  sender: MessageUserRef;
  receivers: ReceiverEntry[];
  content: string;
  project: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class MessageService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private apiUrl = `${environment.apiUrl}/api/messages`;

  async createMessage(projectId: string, payload: { content: string; receivers: string[] }): Promise<Message> {
    const res = await firstValueFrom(
      this.http.post<Message>(`${this.apiUrl}/projects/${projectId}/messages`, payload, { withCredentials: true })
    );
    this.receivedResource.reload();
    this.sentResource.reload();
    return res;
  }

  // 1. Ressource pour les messages reçus
  readonly receivedResource = rxResource({
    stream: () => this.http.get<Message[]>(`${this.apiUrl}/messages/received`, { withCredentials: true }).pipe(
      catchError(err => {
        console.error('Erreur rxResource messages reçus:', err);
        return of([]);
      })
    )
  });

  // 2. Ressource pour les messages envoyés
  readonly sentResource = rxResource({
    stream: () => this.http.get<Message[]>(`${this.apiUrl}/messages/sent`, { withCredentials: true }).pipe(
      catchError(err => {
        console.error('Erreur rxResource messages envoyés:', err);
        return of([]);
      })
    )
  });

  // Signals raccourcis pour accéder directement aux données (tableau vide par défaut)
  readonly receivedMessages = computed(() => this.receivedResource.value() ?? []);
  readonly sentMessages = computed(() => this.sentResource.value() ?? []);

  // Signal dérivé : Dictionnaire des messages reçus NON LUS groupés par projet { [projectId]: count }
  readonly unreadReceivedCountByProject = computed(() => {
    const messages = this.receivedMessages();
    const currentUserId = this.authService.currentUser()?._id;
    const counts: Record<string, number> = {};

    if (!currentUserId) return counts;

    for (const msg of messages) {
      // 1. Extraction propre de l'ID du projet (qu'il soit populé ou non)
      const projectId = typeof msg.project === 'object' ? (msg.project as any)._id : msg.project;

      if (!projectId) continue;

      // Un message est non lu si l'entrée receiver de l'utilisateur connecté a isRead === false
      const myReceiver = msg.receivers.find(r => r.userId._id === currentUserId);
      if (myReceiver && !myReceiver.isRead) {
        counts[projectId] = (counts[projectId] || 0) + 1;
      }
    }
    console.log('COUNT', counts)
    return counts;
  });

  // Signal dérivé : Dictionnaire du TOTAL des messages envoyés groupés par projet { [projectId]: count }
  readonly sentCountByProject = computed(() => {
    const messages = this.sentMessages();
    const counts: Record<string, number> = {};

    for (const msg of messages) {
      counts[msg.project] = (counts[msg.project] || 0) + 1;
    }
    return counts;
  });

  // Méthode pour forcer le rafraîchissement des données (après envoi ou lecture)
  reloadAll(): void {
    this.receivedResource.reload();
    this.sentResource.reload();
  }

}
