import { AuthService } from './../../../services/auth.service';
import { Component, inject, signal, computed, effect } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ProjectService } from '../../../services/project.service';
import { MessageService } from '../../../services/message.service';
import { TaskService } from './../../../services/task.service';
import { Router, RouterLink } from '@angular/router';
import { Project } from '../../../models/project.model';
import { NotificationService } from '../../../services/NotificationService';
import { BlocHeaderComponent } from '../../bloc-header.component/bloc-header.component';
import { BlocHeaderMainComponent } from '../../bloc-header-main.component/bloc-header-main.component';
import { Task } from '../../../models/task.model';
import { NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';


@Component({
  selector: 'app-project-list',
  standalone: true,
  imports: [DatePipe, RouterLink, BlocHeaderComponent, BlocHeaderMainComponent, TranslocoPipe],
  providers: [provideTranslocoScope('projectList')],
  templateUrl: './project-list.component.html',
  styleUrls: ['./project-list.component.css']
})
export class ProjectListComponent {
  public projectService = inject(ProjectService);
  public messageService = inject(MessageService);
  public taskService = inject(TaskService);
  private notificationService = inject(NotificationService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private transloco = inject(TranslocoService);


  // 1. On récupère le signal réactif des projets de l'user directement depuis le service ou l'erreur
  projects = this.projectService.myProjects;

  //On récupère les tâches qui arrivent à échéance
  tasksFinish = this.taskService.myTasksFinish;
  //On map par projet les tâches arrivant à échéance
  tasksByProjectMap = computed(() => {
    const map = new Map<string, Task[]>();

    for (const task of this.tasksFinish()!) {
      const projectId = typeof task.project === 'object' ? task.project : task.project;
      if (projectId) {
        const list = map.get(projectId) ?? [];
        list.push(task);
        map.set(projectId, list);
      }
    }
    return map;
  });

  // L'utilisateur connecté requis
  //user = signal<User | null>(this.authService.currentUser());
  //userId = signal<string | undefined>(this.authService.currentUser()?._id);
  user = this.authService.currentUser;
  userId = computed(() => this.authService.currentUser()?._id);

  // État interne pour la gestion de la modale
  selectedProject = signal<Project | null>(null);

  //lecture du signal du service: les messages non lus.
  public unreadCounts = this.messageService.unreadReceivedCountByProject;
  //Totalise
  totalUnread = computed(() => {
    const counts = this.unreadCounts();
    return Object.values(counts).reduce((acc, count) => acc + count, 0);
  });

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

  // Les membres du projet actuellement ouvert dans la modale (chargés à la demande) ou l'erreur
  projectMembers = this.projectService.projectMembers;//Utilisé dans le html


  constructor() {

    /*On détecte la navigation vers la page project_list pour rafraîchir les progress bar de tous les projets.*/
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed()) // se désabonne à la destruction du composant
      .subscribe(e => {
        if (e.urlAfterRedirects.startsWith('/project_list')) {
          this.taskService.refreshAllProjectsProgress();
        }
      });


    // Gestion automatique des erreurs HTTP remontées par rxResource

    //Erreur de rxRessource en cas de recherche des projets de l'user
    effect(() => {
      const err = this.projectService.myProjectsError() as any;
      if (err) {
        // Le serveur envoie une clé : on la traduit ; sinon texte par défaut
        const key = err.error?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('projectList.messages.loadProjectsError')
        );
      }
    });

    //Erreur de rxRessource en cas de recherche de membres du projet selectionné
    effect(() => {
      const err = this.projectService.projectMembersError() as any;
      // On n'affiche l'erreur QUE si un projet est toujours sélectionné dans la modale,
      // lorsque l'on modifie un projet, on quitte la modale et on charge un autre composant: project-form.
      // Le composant project-list est détruit, à ce moment activeProjectId est null -> on relance rxRessource qui renvoie une erreur
      //Pour éviter d'afficher cette erreur on conditionne.
      if (err && this.selectedProject()) {
        // Le serveur envoie une clé : on la traduit ; sinon texte par défaut
        const key = err.error?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('projectList.messages.loadMembersError')
        );
      }
    });

    // projectService.getMyProjects(): Déclenche le chargement des projets quand l'user est disponible.
    // Redondant avec le param de la ressource (qui recharge si l'user change),
    // mais nécessaire au retour sur le composant : si un projet a été créé/supprimé ailleurs, on force un reload()
    // pour rafraîchir la liste même si l'user est identique (rxRessource garde son état).
    // getMyProjects() utilise la session côté serveur (req.user._id)
    effect(() => {
      const currentUser = this.authService.currentUser();;
      if (currentUser && currentUser._id) {
        this.projectService.getMyProjects();
        this.messageService.reloadAll();
      }
    });

    //Appel pour déclencher la ressource myTasksFinish
    this.taskService.getAllTasks(this.userId())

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
    if (!confirm(this.transloco.translate('projectList.messages.deleteConfirm'))) {
      return;
    }
    try {
      await this.projectService.deleteProject(id);
      this.closeModal(); // Ferme la modale uniquement après la réussite de la suppression
    } catch (err: any) {
      // Le serveur envoie une clé : on la traduit ; sinon texte par défaut
      const key = err?.error?.message;
      this.notificationService.error(
        key
          ? this.notificationService.translateError(key)
          : this.transloco.translate('projectList.messages.deleteError')
      );
    }
  }

  editProject(id: string) {
    // 1. On ferme proprement la modale d'abord
    this.closeModal();
    // C'est l'enfant (modale) qui gère directement la redirection maintenant !
    this.router.navigate(['/project', id, 'edit']);
  }

  createProject() {
    if (!this.user()) {
      this.notificationService.error(this.transloco.translate('projectList.messages.loginRequired'));
      return;
    }
    this.router.navigate(['/project']);
  }

}
