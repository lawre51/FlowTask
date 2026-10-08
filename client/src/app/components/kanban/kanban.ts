// kanban.component.ts
import { Component, OnInit, computed, effect, inject, input } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { moveItemInArray, transferArrayItem, CdkDrag, CdkDropList, CdkDropListGroup, CdkDragDrop } from '@angular/cdk/drag-drop';
import { TaskService } from '../../services/task.service';
import { Task, TaskStatus } from '../../models/task.model';
import { Dialog } from '@angular/cdk/dialog';
import { TaskCreateModalComponent } from '../tasks/task-create-modal/task-create-modal';
import { ProjectService } from '../../services/project.service';
import { DatePipe } from '@angular/common';
import { BlocHeaderComponent } from '../bloc-header.component/bloc-header.component';
import { BlocHeaderMainComponent } from '../bloc-header-main.component/bloc-header-main.component';


@Component({
  selector: 'app-kanban',
  imports: [CdkDrag, CdkDropList, CdkDropListGroup,
    DatePipe, BlocHeaderComponent, BlocHeaderMainComponent, RouterLink,
  ],
  templateUrl: './kanban.html',
  styleUrl: './kanban.css',
})
export class KanbanComponent {
  private projectService = inject(ProjectService);
  public taskService = inject(TaskService);
  private route = inject(ActivatedRoute);
  private dialog = inject(Dialog);

  public projectId: string | null = null;

  /*Utilisé pour les notifications  de tâches expirées ou arrivant à l'échéance*/
  targetDate = new Date();
  dayNow = new Date();

  //Badge pour les tâches assignées par le manager
  tasksAssignedByManager = computed(() => this.taskService.tasksAssignedByManager() ?? [])

  //Délai de drag pour les écrans tactiles (évite le conflit avec le scroll natif)
  dragDelay = window.matchMedia('(pointer: coarse)').matches ? 200 : 0;

constructor() {

  // On ajoute 24h directement
  this.targetDate.setDate(this.targetDate.getDate() + 1);


  // Lecture SYNCHRONE au moment précis où le composant est créé
  //this.projectId = this.route.snapshot.paramMap.get('id');
  this.projectId = this.route.snapshot.params['projectId'];
  if (this.projectId) {
    this.taskService.getTasksByProject(this.projectId);
    //this.projectService.getProjectById(this.projectId);
  }

  this.taskService.getTasksAssignedByManager(this.projectId);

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

  await this.taskService.moveTask(task._id, targetStatus, prevTask ? prevTask._id : null, nextTask ? nextTask._id : null);
}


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
