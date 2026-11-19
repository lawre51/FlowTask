import { AuthService } from './../../services/auth.service';
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MessageService, Message, MessageThread } from '../../services/message.service';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';
import { NotificationService } from '../../services/NotificationService';

@Component({
  selector: 'app-messages-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslocoPipe],
  providers: [provideTranslocoScope('messageList')],
  templateUrl: './messages-list.html',
  styleUrl: './messages-list.css'
})
export class MessagesListComponent {
  public messageService = inject(MessageService);
  public authService = inject(AuthService);
  private router = inject(Router);
  private transloco = inject(TranslocoService);
  private notificationService = inject(NotificationService);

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
    } catch (err: any) {
      console.error('Erreur chargement fil:', err);
      // Le serveur envoie une clé : on la traduit ; sinon texte par défaut
      const key = err?.error?.message;
      this.notificationService.error(
        key
          ? this.notificationService.translateError(key)
          : this.transloco.translate('messageList.messages.loadThreadError')
      );
    } finally {
      this.isLoadingThread.set(false);
    }
  }

  // Fermer la modale
  closeModal() {
    this.isModalOpen.set(false);
    this.activeThread.set(null);
  }

  // Répondre : calcule les infos du fil, ferme la modale, ouvre le formulaire d'envoi
  replyToThread(thread: MessageThread | null): void {
    if (!thread) return;

    this.messageService.prepareReply(thread);
    this.closeModal();
    this.router.navigate(['/message']);
  }

  // Helper pour extraire le nom du projet (objet ou string)
  getProjectName(project: any): string {
    // Si le projet n'a pas de nom, on affiche le mot "Projet" dans la langue active
    const defaultName = this.transloco.translate('common.project');
    return typeof project === 'object' ? project?.name || defaultName : defaultName;
  }

  //Badge sur la liste des messages
  isCurrentReceiverRead(message: Message): boolean {
    const currentUserId = this.authService.currentUser()?._id;
    return message.receivers.find(r => r.userId._id === currentUserId)?.isRead ?? false;
  }


}
