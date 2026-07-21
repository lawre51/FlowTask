import { AuthService } from './../../../services/auth.service';
import { Component, inject, input, signal, computed, effect } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ProjectService } from '../../../services/project.service';
import { Router } from '@angular/router';
import { RouterLink } from '@angular/router';
import { User } from '../../../models/user.model';
import { Project } from '../../../models/project.model';
import { NotificationService } from '../../../services/NotificationService';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './project-list.component.html',
  styleUrls: ['./project-list.component.css']
})
export class ProjectListComponent {
  private projectService = inject(ProjectService);
  private notificationService = inject(NotificationService);
  private authService = inject(AuthService);
  private router = inject(Router);

  // 1. On récupère le signal réactif des projets de l'user directement depuis le service
  projects = this.projectService.myProjects;

  // L'utilisateur connecté requis, passé par le composant parent
  //user = input.required<User>();
  user = signal<User | null>(this.authService.currentUser());

  // État interne pour la gestion de la modale
  selectedProject = signal<Project | null>(null);

  // Index calculé automatiquement dès que le projet sélectionné ou la liste change
  selectedIndex = computed(() => {
    const current = this.selectedProject();
    const list = this.projects() || []; // Sécurité si rxResource renvoie undefined au premier rendu
    return current ? list.findIndex(p => p._id === current._id) : -1;
  });

  // Le rôle de l'utilisateur connecté est déjà fourni par le backend (myRole),
  isManagerOfCurrentProject = computed(() => {
    return this.selectedProject()?.myRole === 'manager';
  });

  // Les membres du projet actuellement ouvert dans la modale (chargés à la demande)
  projectMembers = this.projectService.projectMembers;
  //notificationService: any;


  constructor() {
    // 2. Déclencheur automatique : dès que l'user change ou est disponible,
    // on met à jour le filtre dans le service, ce qui lance la requête.
    // getMyProjects() utilise la session côté serveur (req.user._id)
    effect(() => {
      const currentUser = this.user();
      if (currentUser && currentUser._id) {
        this.projectService.getMyProjects();
      }
    });

  }

  viewProject(projectId: string) {
    const list = this.projects() || [];
    const project = list.find(p => p._id === projectId);
    if (project) {
      this.selectedProject.set(project);
      this.projectService.getProjectById(projectId); // charge aussi les membres (même activeProjectId)
    }
  }

  closeModal() {
    this.selectedProject.set(null);
  }

  nextProject() {
    const list = this.projects() || [];
    const nextIdx = this.selectedIndex() + 1;
    if (nextIdx < list.length) {
      this.selectedProject.set(list[nextIdx]);
      this.projectService.getProjectById(list[nextIdx]._id);
    }
  }

  prevProject() {
    const list = this.projects() || [];
    const prevIdx = this.selectedIndex() - 1;
    if (prevIdx >= 0) {
      this.selectedProject.set(list[prevIdx]);
      this.projectService.getProjectById(list[prevIdx]._id);
    }
  }

  // 3. Passage en asynchrone pour attendre la confirmation de suppression de l'API
  async deleteProject(id: string) {
    try {
      await this.projectService.deleteProject(id);
      this.closeModal(); // Ferme la modale uniquement après la réussite de la suppression
    } catch (err: any) {
      const backendMessage = err?.error?.message || err?.message;
      this.notificationService.error(
        backendMessage ?? "Le projet n'a pu être supprimé, une erreur interne a été détectée!"
      );
    }
  }

  editProject(id: string) {
    // C'est l'enfant qui gère directement la redirection maintenant !
    this.router.navigate(['/project', id, 'edit']);
  }

  createProject() {
    if (!this.user()) {
        this.notificationService.error("Veuillez vous connecter ou créer un compte pour créer un projet.");
      return;
    }
    this.router.navigate(['/project']);
  }
}
