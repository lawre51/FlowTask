// kanban.component.ts
import { Component, computed, effect, inject, signal  } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { moveItemInArray, transferArrayItem, CdkDrag, CdkDropList, CdkDropListGroup, CdkDragDrop } from '@angular/cdk/drag-drop';
import { TaskService } from '../../services/task.service';
import { Task, TaskStatus, TaskUserRef } from '../../models/task.model';
import { Dialog } from '@angular/cdk/dialog';
import { TaskCreateModalComponent } from '../tasks/task-create-modal/task-create-modal';
import { DatePipe } from '@angular/common';
import { BlocHeaderComponent } from '../bloc-header.component/bloc-header.component';
import { BlocHeaderMainComponent } from '../bloc-header-main.component/bloc-header-main.component';
import { AuthService } from '../../services/auth.service';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';
import { NotificationService } from '../../services/NotificationService';
import { ProjectService } from '../../services/project.service';
import { TaskFilterService } from "../../services/task-filter.service";

@Component({
  selector: 'app-kanban',
  imports: [CdkDrag, CdkDropList, CdkDropListGroup,
    DatePipe, BlocHeaderComponent, BlocHeaderMainComponent, RouterLink, TranslocoPipe],
  providers: [provideTranslocoScope('kanban')],
  templateUrl: './kanban.html',
  styleUrl: './kanban.css',
})
export class KanbanComponent {
  public taskService = inject(TaskService);
  private route = inject(ActivatedRoute);
  private dialog = inject(Dialog);
  private authService = inject(AuthService); // Sert à donner l'id de l'utilisateur à getAllTasks
  private notificationService = inject(NotificationService); // affiche l'erreur à l'écran
  private transloco = inject(TranslocoService);              // traduit le texte de secours
  private projectService = inject(ProjectService);
  public filterService = inject(TaskFilterService);

  public projectId: string | null = null;


  //Badge pour les tâches assignées par le manager
  tasksAssignedByManager = computed(() => this.taskService.tasksAssignedByManager() ?? [])

  isManager = computed(() => this.projectService.currentProject()?.myRole === 'manager');

  // --------------------------------------------------------
  // ─── Vue manager : toutes les tâches du projet ───
  viewMode = signal<'board' | 'all'>('board');
  // La vue n'est affichée que si l'utilisateur est (encore) manager
  showAllView = computed(() => this.isManager() && this.viewMode() === 'all');//Bascule entre la vue manager et la vue personnelle
  selectedCollaborator = signal(''); // '' = tous les collaborateurs
  selectedStatus = signal('');       // '' = tous les statuts
  readonly statuses: TaskStatus[] = ['to do', 'in progress', 'completed', 'on hold'];

  // Un collaborateur par assigné présent dans la vue, trié par nom
  collaborators = computed(() => {
    const byId = new Map<string, TaskUserRef>();
    for (const t of this.taskService.allProjectTasks()) byId.set(t.assigned[0]._id, t.assigned[0]);
    return [...byId.values()].sort((a, b) => (a.lastname + a.firstname).localeCompare(b.lastname + b.firstname));
  });

  // Tâches de la vue après application des deux filtres
  filteredTasks = computed(() =>
    this.taskService.allProjectTasks().filter(t =>
      (!this.selectedCollaborator() || t.assigned[0]._id === this.selectedCollaborator()) &&
      (!this.selectedStatus() || t.status === this.selectedStatus())
    )
  );
  // --------------------------------------------------------

  //Délai de drag pour les écrans tactiles (évite le conflit avec le scroll natif)
  dragDelay = window.matchMedia('(pointer: coarse)').matches ? 200 : 0;

  constructor() {

    // Évite d'afficher les tâches d'un autre projet consulté avant
    this.taskService.clearAllProjectTasks();

    // Si le collaborateur filtré n'a plus de tâche (suppression), on remet le filtre sur "tous"
    effect(() => {
      const id = this.selectedCollaborator();
      if (id && !this.collaborators().some(c => c._id === id)) this.selectedCollaborator.set('');
    });

    // Lecture SYNCHRONE au moment précis où le composant est créé
    this.projectId = this.route.snapshot.params['projectId'];
    if (this.projectId) {
      this.taskService.getTasksByProject(this.projectId);
      this.projectService.getProjectById(this.projectId);//Permet de définir currentProject() et donc isManager() et déclenche l'effet ci-dessous
    }

    //L'appel ne part que lorsque le projet est chargé et que l'utilisateur est manager
    effect(() => {
      if (this.isManager() && this.projectId) {
        this.taskService.getTasksAssignedByManager(this.projectId);
      }
    });

    // Charge les tâches à échéance (même liste que project-list).
    // Sans cet appel, un rafraîchissement direct de la page Kanban donnerait une liste vide.
    this.taskService.getAllTasks(this.authService.currentUser()?._id);
  }

  // Ids des tâches qui arrivent à échéance (règle des 24h calculée uniquement par le serveur).
  // Un Set permet de tester "cette tâche est-elle dedans ?" instantanément, sans calcul de date.
  // Se recalcule tout seul quand myTasksFinish() est rechargé.
  tasksFinishIds = computed(() =>
    new Set((this.taskService.myTasksFinish() ?? []).map(t => t._id))
  );

  //Dit si la tâche est en retard (échéance avant aujourd'hui)
  isOverdue(task: Task): boolean {
    // Pas d'échéance → pas de retard
    if (!task?.dueAt) return false;

    // On transforme dueAt en vraie date (et non en texte)
    const due = new Date(task.dueAt);

    // Aujourd'hui
    const today = new Date();

    // On remet les deux à 00:00 pour ne comparer que les jours, pas les heures
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);

    // En retard seulement si l'échéance est strictement avant aujourd'hui
    return due < today;
  }

  // Clé de traduction du badge "situation de l'assigné" (null = assigné actif, pas de badge)
  situationKey(task: Task): string | null {
    return task.assigneeSituation ? `kanban.manager.situation.${task.assigneeSituation}` : null;
  }


  // ─── LISTES DÉRIVÉES PAR COLONNE ──────────────────────────────────────
  // Chaque colonne se recalcule automatiquement quand myTasks() change
  // (après un reload suite à create/update/delete/move).
  toDoTasks = computed(() =>
    (this.taskService.myTasks() ?? [])//Au démarrage, myTasks() peut être null avant le premier chargement
      .filter(t => t.status === 'to do')
      .sort((a, b) => a.order - b.order)
  );

  inProgressTasks = computed(() =>
    (this.taskService.myTasks() ?? [])
      .filter(t => t.status === 'in progress')
      .sort((a, b) => a.order - b.order)
  );

  completedTasks = computed(() =>
    (this.taskService.myTasks() ?? [])
      .filter(t => t.status === 'completed')
      .sort((a, b) => a.order - b.order)
  );

  onHoldTasks = computed(() =>
    (this.taskService.myTasks() ?? [])
      .filter(t => t.status === 'on hold')
      .sort((a, b) => a.order - b.order)
  );

  public scheduledTasks = computed(() => {
    const tasks = this.taskService.myTasks() ?? [];
    return tasks.filter(t => !!t.recurrence);
  });

  // Méthode appelée quand une tâche est déposée dans une colonne
  /*
  Le CDK gère le visuel pendant le glissé, et déclenche drop au relâchement.
  Les utilitaires (moveItemInArray/transferArrayItem) réordonnent le tableau local (toDoTasks() affiché) à cette nouvelle position
  — mais les objets tâches dedans gardent encore leur ancien order/status, rien n'a été recalculé à cet instant.
  Le service envoie la requête, le back calcule le vrai nouvel order, répond, puis update() remplace l'objet tâche dans myTasks()
  avec ces nouvelles valeurs.
  Le recalcul des computed() se déclenche à cause de update() — toDoTasks() se reconstruit à partir de myTasks()
  (donc avec le nouvel order), retrie, et retombe exactement sur la position où les utilitaires l'avaient déjà mise à l'étape 2.
  D'où l'absence de saut.
  */
  async drop(event: CdkDragDrop<Task[]>) {
    const targetStatus = event.container.id as TaskStatus;

    // Déplacement dans la même colonne ou entre colonnes
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      transferArrayItem(event.previousContainer.data, event.container.data, event.previousIndex, event.currentIndex);
    }

    const targetList = event.container.data;
    const task = targetList[event.currentIndex];
    const prevTask = targetList[event.currentIndex - 1] ?? null;
    const nextTask = targetList[event.currentIndex + 1] ?? null;

    try {
      await this.taskService.moveTask(task._id, targetStatus, prevTask ? prevTask._id : null, nextTask ? nextTask._id : null);
    } catch (err: any) {
      // Première fiche d'erreur du validator ({} si l'erreur vient d'un controller)
      const validatorError = Object.values(err?.error?.errors ?? {})[0] as any;
      // 1) clé d'un controller, 2) sinon clé du validator
      const key = err?.error?.message ?? validatorError?.message;
      // clé trouvée : on la traduit, sinon texte de secours
      this.notificationService.error(
        key
          ? this.notificationService.translateError(key)
          : this.transloco.translate('errors.validators.moveError')
      );
      this.taskService.reloadMyTasks(); // remet la carte à sa place d'origine
    }

  }

  // ----------------------Gestion de la vue manager (toutes les tâches du projet) ----------------------
  // Texte d'erreur : clé du serveur traduite, sinon message générique
  private errorText(err: any): string {
    const key = err?.error?.message;
    return key ? this.notificationService.translateError(key) : this.transloco.translate('errors.server.internal');
  }

  // Ouvre la vue manager et charge les tâches du projet
  async openAllView() {
    if (!this.projectId) return;
    this.viewMode.set('all');
    try {
      await this.taskService.getAllProjectTasks(this.projectId);
    } catch (err: any) {
      this.notificationService.error(this.errorText(err));
    }
  }

  openBoardView() {
    this.viewMode.set('board');
  }

  // Supprime une tâche orpheline, après confirmation (le serveur revérifie tout)
  async deleteOrphan(task: Task) {
    if (!confirm(this.transloco.translate('kanban.manager.deleteConfirm', { name: task.name }))) return;
    try {
      await this.taskService.deleteOrphanTask(task._id);
      this.notificationService.success(this.transloco.translate('success.controllers.task.deleted'));
    } catch (err: any) {
      this.notificationService.error(this.errorText(err));
      // La situation a pu changer entre-temps : on recharge pour afficher l'état réel
      if (this.projectId) this.taskService.getAllProjectTasks(this.projectId).catch(() => { });
    }
  }

  // --------------------------------------------------------------------------------------------

  addItem() {
    // Ouvre la modale de création
    if (!this.projectId) return;

    this.dialog.open(TaskCreateModalComponent, {
      data: { projectId: this.projectId }
    });
  }

  editItem(task: Task) {
    // Ouvre la même modale, en mode édition (taskId fourni via DIALOG_DATA)
    if (!this.projectId) return;

    this.dialog.open(TaskCreateModalComponent, {
      data: { projectId: this.projectId, taskId: task._id }
    });
  }

}
