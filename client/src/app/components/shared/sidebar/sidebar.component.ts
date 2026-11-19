import { Component, signal, inject, HostListener, effect, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { MessageService } from '../../../services/message.service';
import { environment } from '../../../../environments/environment.development';
import { UserService } from '../../../services/user.service';
import { TranslocoPipe } from '@jsverse/transloco';
import { SidebarService } from '../../../services/sidebar.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslocoPipe],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css'
})
export class SidebarComponent {
  private authService = inject(AuthService);
  private userService = inject(UserService);
  private router = inject(Router);
  private messageService = inject(MessageService);
  private sidebarService = inject(SidebarService);

  user = this.authService.currentUser;

  avatarUrl = computed(() => {
    const path = this.user()?.avatar;
    return path ? `${environment.apiUrl}/${path}` : null;
  });

  //isOpen = signal(false);

  /*toggle() {
    this.isOpen.set(!this.isOpen());
  }*/

  isOpen = this.sidebarService.isOpen;//false par défaut

  createProject() {
    this.router.navigate(['/project']);
  }

  //Gestion de la fermeture de la sidebar si on clic à l'extèrieur.
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;

    if (!this.isOpen()) return;

    // 2. Si on clique sur le bouton toggle, on laisse la méthode toggle() gérer l'ouverture/fermeture
    //if (target.closest('.toggle-btn')) return;
    if (target.closest('.hamburger-btn')) return;
    // 3. Si on clique à l'extérieur de la sidebar OU sur un élément de la liste (li)
    if (!target.closest('.sidebar') || target.closest('li')) {
      this.isOpen.set(false);
    }
  }

  async signout() {
    try {
      // 1. On invalide d'abord la session côté serveur (le cookie est encore envoyé par le navigateur).
      await this.userService.signout();
    } catch (err) {
      // Serveur injoignable ou en erreur : on ne bloque pas l'utilisateur, on le déconnecte quand même côté client.
      console.error('Échec de la déconnexion côté serveur', err);
    } finally {
      // 2. Dans tous les cas : on vide l'état du client et on retourne à l'accueil.
      this.authService.clearUser();
      this.router.navigate(['/']);
    }
  }

  // Total global des messages reçus NON LUS (tous projets confondus)
  totalUnreadReceived = computed(() => {
    const counts = this.messageService.unreadReceivedCountByProject();
    /*
    Object.values(counts), counts est un objet qui contient le nombre de messages par projet { "projet_A": 2, "projet_B": 3 }.
    reduce: parcours le tableau (2,3]) pour add les nombres
    3 params: acc: accumulateur, count et 0 valeur de départ.
    */
    return Object.values(counts).reduce((acc, count) => acc + count, 0);
  });

  // Total global des messages ENVOYÉS (tous projets confondus)
  totalSent = computed(() => {
    const counts = this.messageService.sentCountByProject();
    return Object.values(counts).reduce((acc, count) => acc + count, 0);
  });

  constructor() {
    // Rafraîchit les messages quand l'utilisateur est connecté
    effect(() => {
      if (this.user()) {
        this.messageService.reloadAll();
      }
    });
  }
}

