import { Component, signal, inject } from '@angular/core';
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

  signout() {
    this.authService.clearUser();
  }

  createProject() {
    this.router.navigate(['/project']);
  }
}
