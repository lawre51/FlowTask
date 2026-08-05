// kanban.component.ts
import { Component, OnInit, computed, effect, inject, input } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CdkDrag, CdkDropList, CdkDropListGroup, CdkDragDrop } from '@angular/cdk/drag-drop';
import { TaskService } from '../../services/task.service';
import { Task, TaskStatus } from '../../models/task.model';
import { Dialog } from '@angular/cdk/dialog';
import { TaskCreateModalComponent } from '../task-create-modal/task-create-modal';
import { ProjectService } from '../../services/project.service';

@Component({
  selector: 'app-kanban',
  imports: [CdkDrag, CdkDropList, CdkDropListGroup],
  templateUrl: './kanban.html',
  styleUrl: './kanban.css',
})
export class KanbanComponent {
  private projectService = inject(ProjectService);
  private taskService = inject(TaskService);
  private route = inject(ActivatedRoute);
  private dialog = inject(Dialog);

  private projectId: string | null = null;

  // Fourni par la route /kanban/:projectId
  //projectId = input.required<string>();


constructor() {
  // Lecture SYNCHRONE au moment précis où le composant est créé
  //this.projectId = this.route.snapshot.paramMap.get('id');
  this.projectId = this.route.snapshot.params['projectId'];
  console.log('KanbanComponent : projectId =', this.projectId);
  if (this.projectId) {
    this.taskService.getTasksByProject(this.projectId);
    //this.projectService.getProjectById(this.projectId);
  }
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

  /*ngOnInit(): void {
    const projectId = this.route.snapshot.paramMap.get('projectId');
    if (!projectId) {
      console.error('projectId absent de l\'URL.');
      return;
    }
    this.taskService.getTasksByProject(projectId);
    console.log("KanbanComponent initialized with projectId:", projectId);
  }*/

  // Méthode appelée quand une tâche est déposée dans une colonne
  async drop(event: CdkDragDrop<Task[]>) {
  const targetStatus = event.container.id as TaskStatus;
  const targetList = event.container.data;
  const task = event.previousContainer.data[event.previousIndex];

  // La liste cible affichée par le CDK au moment du drop ne contient pas
  // encore la tâche déplacée (elle vient de la liste précédente) :
  // currentIndex désigne donc directement la position d'insertion.
  const prevTask = targetList[event.currentIndex - 1] ?? null;
  const nextTask = targetList[event.currentIndex] ?? null;

  await this.taskService.moveTask(
    task._id,
    targetStatus,
    prevTask ? prevTask._id : null,
    nextTask ? nextTask._id : null
  );
}

addItem() {
  // Ouvre la modale de création
  if (!this.projectId) return;

  this.dialog.open(TaskCreateModalComponent, {
    data: { projectId: this.projectId }
  });
}

}
