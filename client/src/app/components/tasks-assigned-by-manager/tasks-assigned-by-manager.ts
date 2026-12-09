import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { TaskService } from '../../services/task.service';
import { NotificationService } from '../../services/NotificationService';
import { BlocHeaderComponent } from '../bloc-header.component/bloc-header.component';
import { Task } from '../../models/task.model';
import { BlocHeaderMainComponent } from '../bloc-header-main.component/bloc-header-main.component';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';


@Component({
  selector: 'app-tasks-assigned-by-manager',
  standalone: true,
  imports: [DatePipe, RouterLink, BlocHeaderComponent, BlocHeaderMainComponent, TranslocoPipe],
  providers: [provideTranslocoScope('tasksAssigned')],
  templateUrl: './tasks-assigned-by-manager.html',
  styleUrl: './tasks-assigned-by-manager.css',
})
export class TasksAssignedByManagerComponent {
  private route = inject(ActivatedRoute);
  private notificationService = inject(NotificationService);
  public taskService = inject(TaskService);
  private transloco = inject(TranslocoService);
  public tasksAssignedByManager: Task[] = [];
  projectId: string | null = null;

  constructor() {
    this.projectId = this.route.snapshot.params['projectId'];
    if (this.projectId) {
      this.taskService.getTasksAssignedByManager(this.projectId).then((tasks: Task[]) => {
        this.tasksAssignedByManager = tasks;
      }).catch((err: any) => {
        const key = err?.error?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('tasksAssigned.messages.loadError')
        );
      });
    }
  }
}
