import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { TaskService } from '../../services/task.service';
import { NotificationService } from '../../services/NotificationService';
import { BlocHeaderComponent } from '../bloc-header.component/bloc-header.component';
import { Task } from '../../models/task.model';
import { BlocHeaderMainComponent } from '../bloc-header-main.component/bloc-header-main.component';
import { Dialog } from '@angular/cdk/dialog';
import { TaskCreateModalComponent } from '../tasks/task-create-modal/task-create-modal';
import { TranslocoPipe, provideTranslocoScope } from '@jsverse/transloco';

@Component({
  selector: 'app-tasks-scheduled',
  standalone: true,
  imports: [DatePipe, RouterLink, BlocHeaderComponent, BlocHeaderMainComponent, TranslocoPipe],
  providers: [provideTranslocoScope('tasksScheduled')],
  templateUrl: './tasks-scheduled.html',
  styleUrl: './tasks-scheduled.css',
})
export class TasksScheduled {
  private route = inject(ActivatedRoute);
  public taskService = inject(TaskService);
  private dialog = inject(Dialog);

  projectId: string | null = null;

  // Signal dérivé qui filtre automatiquement les tâches au statut 'scheduled'
  public scheduledTasks = computed(() => {
    const tasks = this.taskService.myTasks() ?? [];
    return tasks.filter(t => !!t.recurrence);
  });

  constructor() {
    this.projectId = this.route.snapshot.params['projectId'];
    if (this.projectId) {
      // Déclenche le chargement des tâches pour ce projet via rxResource
      this.taskService.getTasksByProject(this.projectId);
    }
  }

  editItem(task: Task) {
    // Ouvre la même modale, en mode édition (taskId fourni via DIALOG_DATA)
    if (!this.projectId) return;

    this.dialog.open(TaskCreateModalComponent, {
      data: { projectId: this.projectId, taskId: task._id }
    });
  }
}
