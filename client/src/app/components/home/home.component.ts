import { Component, ElementRef, inject,  viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NotificationService} from '../../services/NotificationService';
import { NgOptimizedImage } from '@angular/common';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, NgOptimizedImage],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent {
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);

  // L'utilisateur connecté (Signal)
  user = this.authService.currentUser;

 viewProject() {
    if (!this.user()) {
        this.notificationService.error("Veuillez vous connecter ou créer un compte pour accéder à vos projets.");
      return;
    }
    this.router.navigate(['/project_list']);
  }

}


