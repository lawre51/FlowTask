import { Component, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { TaskService } from '../../../services/task.service';
import { ProjectService } from '../../../services/project.service';
import { AuthService } from '../../../services/auth.service';
import { CreateTaskPayload, TaskPriority, TaskType } from '../../../models/task.model';

@Component({
  selector: 'app-task-create-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './task-create-modal.html',
  styleUrl: './task-create-modal.css'
})
export class TaskCreateModalComponent implements OnInit {
  private fb = inject(FormBuilder);
  public taskService = inject(TaskService);
  public projectService = inject(ProjectService);
  private authService = inject(AuthService);
  private dialogRef = inject(DialogRef<boolean>);
  public data = inject<{ projectId: string }>(DIALOG_DATA);

  types: TaskType[] = ['tâche', 'bug', 'amélioration', 'depoiement', 'relance', 'facturation', 'suivi commande'];
  priorities: TaskPriority[] = ['low', 'medium', 'high'];

  //ON utilise un signal calculé, car projectMembers() peut être null avant le premier chargement
  members = computed(() => this.projectService.projectMembers() ?? []);
  existingTasks = computed(() => this.taskService.myTasks() ?? []);

  isManager = computed(() => {
    const currentUserId = this.authService.currentUser()?._id;
    if (!currentUserId) return false;

    const myMembership = this.members().find(m => m.userId._id === currentUserId);
    return myMembership?.role === 'manager';
  });

  form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    type: ['tâche' as TaskType, Validators.required],
    priority: ['medium' as TaskPriority, Validators.required],
    startAt: ['', Validators.required],
    dueAt: ['', Validators.required],
    duration: [null as number | null],
    notes: [''],
    assigned: [''],
    dependencies: [[] as string[]]
  });

  ngOnInit(): void {
    this.projectService.getProjectById(this.data.projectId);
    this.taskService.getTasksByProject(this.data.projectId);
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) return;

    const rawValue = this.form.value;
    const payload: CreateTaskPayload = {
      name: rawValue.name!,
      type: rawValue.type!,
      priority: rawValue.priority!,
      startAt: new Date(rawValue.startAt!).toISOString(),
      dueAt: new Date(rawValue.dueAt!).toISOString(),
      duration: rawValue.duration ?? undefined,
      notes: rawValue.notes || undefined,
      assigned: this.isManager() && rawValue.assigned ? rawValue.assigned : undefined,
      dependencies: rawValue.dependencies?.length ? rawValue.dependencies : undefined
    };

    try {
      await this.taskService.createTask(this.data.projectId, payload);
      this.dialogRef.close(true);
    } catch (err) {
      console.error('Erreur création tâche:', err);
    }
  }

  close(): void {
    this.dialogRef.close(false);
  }
}
