/*
effect() : Plus besoin de cycle de vie ngOnInit. L'utilisation d'un effect d'Angular surveille l'input user().
Dès qu'il est alimenté par l'application, il appelle le service pour charger les données.

Sécurité || [] : rxResource renvoie undefined pendant la toute première micro-seconde où la requête HTTP charge.
Ajouter || [] évite que .findIndex() ou .length ne fassent planter l'affichage au démarrage.

Mise à jour visuelle magique : Grâce à this.projectService.deleteProject(id), la ressource se recharge en tâche de fond
dans le service. Le signal projects() se met à jour tout seul, retirant instantanément le projet supprimé
dans le tableau HTML sans aucun code supplémentaire !
*/

import { Component, inject, input, signal, computed, effect } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ProjectService } from '../../../services/project.service'; // Ajuste le chemin si besoin
import { Router } from '@angular/router';
import { User } from '../../../models/user.model';

@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './project-list.component.html',
  styleUrls: ['./project-list.component.css']
})
export class ProjectListComponent {
  private projectService = inject(ProjectService);
  private router = inject(Router);

  // 1. On récupère le signal réactif des projets de l'user directement depuis le service
  projects = this.projectService.projects;

  // L'utilisateur connecté requis, passé par le composant parent
  user = input.required<User>();

  // État interne pour la gestion de la modale
  selectedProject = signal<any | null>(null);

  // Index calculé automatiquement dès que le projet sélectionné ou la liste change
  selectedIndex = computed(() => {
    const current = this.selectedProject();
    const list = this.projects() || []; // Sécurité si rxResource renvoie undefined au premier rendu
    return current ? list.findIndex(p => p._id === current._id) : -1;
  });

  // Détermine dynamiquement si l'utilisateur connecté a le rôle de 'Manager' dans le projet sélectionné
  isManagerOfCurrentProject = computed(() => {
    const current = this.selectedProject();
    const currentUser = this.user();
    if (!current || !currentUser) return false;

    // On cherche l'utilisateur connecté dans la liste des membres assignés au projet
    const userInProject = current.assigned?.find((member: any) => member.user._id === currentUser._id);
    return userInProject?.role === 'manager';
  });

  constructor() {
    // 2. Déclencheur automatique : dès que l'user change ou est disponible,
    // on met à jour le filtre dans le service, ce qui lance la requête.
    effect(() => {
      const currentUser = this.user();
      if (currentUser && currentUser._id && currentUser.society) {
        this.projectService.getProjectsByUser(currentUser._id, currentUser.society);
      }
    });
  }

  viewProject(projectId: string) {
    const list = this.projects() || [];
    const project = list.find(p => p._id === projectId);
    if (project) this.selectedProject.set(project);
  }

  closeModal() {
    this.selectedProject.set(null);
  }

  nextProject() {
    const list = this.projects() || [];
    const nextIdx = this.selectedIndex() + 1;
    if (nextIdx < list.length) {
      this.selectedProject.set(list[nextIdx]);
    }
  }

  prevProject() {
    const list = this.projects() || [];
    const prevIdx = this.selectedIndex() - 1;
    if (prevIdx >= 0) {
      this.selectedProject.set(list[prevIdx]);
    }
  }

  // 3. Passage en asynchrone pour attendre la confirmation de suppression de l'API
  async deleteProject(id: string) {
    try {
      await this.projectService.deleteProject(id);
      this.closeModal(); // Ferme la modale uniquement après la réussite de la suppression
    } catch (err) {
      console.error('Erreur lors de la suppression du projet', err);
    }
  }

  editProject(id: string) {
    // C'est l'enfant qui gère directement la redirection maintenant !
    this.router.navigate(['/project', id, 'edit']);
  }
}
