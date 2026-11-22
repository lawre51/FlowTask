import { Component, computed, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/NotificationService';
import { NgOptimizedImage } from '@angular/common';
import { ProjectService } from '../../services/project.service';
import { TranslocoPipe, provideTranslocoScope  } from '@jsverse/transloco';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, NgOptimizedImage, RouterLink, TranslocoPipe],
  providers: [provideTranslocoScope('home')],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);

  // L'utilisateur connecté (Signal)
  user = this.authService.currentUser;

  projectService = inject(ProjectService);
  projects = this.projectService.myProjects;
  isLoading = this.projectService.myProjectsStatus;

  btnName = computed(() => {
    //return this.projects() && this.projects()!.length > 0 ? "Voir mes projets" : "Créer mon premier projet"
    return this.projects() && this.projects()!.length > 0 ? 'home.hero.buttonProject.view' : 'home.hero.buttonProject.create'
  });

  ngOnInit() {
  this.projectService.getMyProjects();
  }


  viewProject() {
    if (!this.user()) {
      this.notificationService.error("Veuillez vous connecter ou créer un compte pour accéder à vos projets.");
      return;
    }
    this.router.navigate(['/project_list']);
  }

}


