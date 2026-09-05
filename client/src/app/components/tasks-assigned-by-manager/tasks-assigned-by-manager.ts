import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { TaskService } from '../../services/task.service';
import { NotificationService } from '../../services/NotificationService';

@Component({
  selector: 'app-tasks-assigned-by-manager',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './tasks-assigned-by-manager.html',
  styleUrl: './tasks-assigned-by-manager.css',
})
export class TasksAssignedByManagerComponent {
  private route = inject(ActivatedRoute);
  private notificationService = inject(NotificationService);
  public taskService = inject(TaskService);

  projectId: string | null = null;

  constructor() {
    this.projectId = this.route.snapshot.params['projectId'];
    if (this.projectId) {
      this.taskService.getTasksAssignedByManager(this.projectId).catch((err: any) => {
        this.notificationService.error(err?.error?.message ?? 'Impossible de récupérer les tâches.');
      });
    }
  }
}
