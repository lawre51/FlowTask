import { Component, ElementRef, inject, signal, viewChild, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProjectService } from '../../services/project.service';
import { ProjectListComponent } from '../project/project-list.component/project-list.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, ProjectListComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent {
  private authService = inject(AuthService);
  private projectService = inject(ProjectService);
  private router = inject(Router);

  // L'utilisateur connecté (Signal)
  user = this.authService.currentUser;

  message = viewChild<ElementRef>('message');
  stateMessage = signal<string>(history.state?.message ?? '');

  createProject() {
    if (!this.user()) {
      if (this.message()?.nativeElement) {
        this.message()!.nativeElement.textContent = "Veuillez vous connecter pour créer un projet.";
      }
      return;
    }
    this.router.navigate(['/project']);
  }

}
