import { AuthService } from './../../services/auth.service';
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MessageService, Message, MessageThread } from '../../services/message.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-messages-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './messages-list.html',
  styleUrl: './messages-list.css'
})
export class MessagesListComponent {
  public messageService = inject(MessageService);
  public authService = inject(AuthService);

  // Signal pour alimenter la liste (messages reçus du rxResource)
  readonly messages = this.messageService.receivedMessages;

  // Gestion de la modale
  isModalOpen = signal(false);
  isLoadingThread = signal(false);
  activeThread = signal<MessageThread | null>(null);

  // Ouvrir la modale et charger le fil complet
  async openMessageThread(message: Message) {
    this.isModalOpen.set(true);
    this.isLoadingThread.set(true);

    try {
      // 1. Chargement du fil de discussion
      const thread = await this.messageService.getMessageThread(message._id);
      this.activeThread.set(thread);

      // 2. Vérification si le message nécessite d'être marqué comme lu
      const currentUserId = this.authService.currentUser()?._id;
      const myReceiver = message.receivers.find(r => r.userId._id === currentUserId);

      if (myReceiver && !myReceiver.isRead) {
        await this.messageService.markAsRead(message._id);
      }
    } catch (err) {
      console.error('Erreur chargement fil:', err);
    } finally {
      this.isLoadingThread.set(false);
    }
  }

  // Fermer la modale
  closeModal() {
    this.isModalOpen.set(false);
    this.activeThread.set(null);
  }

  // Helper pour extraire le nom du projet (objet ou string)
  getProjectName(project: any): string {
    return typeof project === 'object' ? project?.name || 'Projet' : 'Projet';
  }

  //Badge sur la liste des messages
  isCurrentReceiverRead(message: Message): boolean {
  return message.receivers[0]?.isRead ?? false;
}
}
