import { Component, signal, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css'
})
export class SidebarComponent {
  private authService = inject(AuthService);
  private router = inject(Router);
  user = this.authService.currentUser;
  isOpen = signal(false);

  toggle() {
    this.isOpen.set(!this.isOpen());
  }

  createProject() {
    this.router.navigate(['/project']);
  }

  //Gestion de la fermeture de la sidebar si on clic à l'extèrieur.
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    const target = event.target as HTMLElement;

    if (!this.isOpen()) return;

    // 2. Si on clique sur le bouton toggle, on laisse la méthode toggle() gérer l'ouverture/fermeture
    if (target.closest('.toggle-btn')) return;

    // 3. Si on clique à l'extérieur de la sidebar OU sur un élément de la liste (li)
    if (!target.closest('.sidebar') || target.closest('li')) {
      this.isOpen.set(false);
    }
  }

  signout() {
    this.authService.clearUser();
    this.router.navigate(['/'])
  }
}

