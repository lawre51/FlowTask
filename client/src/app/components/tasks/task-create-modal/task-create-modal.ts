import { Component, inject, OnInit, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { TaskService } from '../../../services/task.service';
import { ProjectService } from '../../../services/project.service';
import { AuthService } from '../../../services/auth.service';
import { CreateTaskPayload, TaskPriority, TaskType } from '../../../models/task.model';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';


@Component({
  selector: 'app-task-create-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, TranslocoPipe],
  templateUrl: './task-create-modal.html',
  styleUrl: './task-create-modal.css'
})
export class TaskCreateModalComponent implements OnInit {
  private fb = inject(FormBuilder);
  public taskService = inject(TaskService);
  public projectService = inject(ProjectService);
  private authService = inject(AuthService);
  private dialogRef = inject(DialogRef<boolean>);
  public data = inject<{ projectId: string; taskId?: string }>(DIALOG_DATA); // taskId optionnel : présent uniquement en mode édition
  private transloco = inject(TranslocoService);

  // Mode édition si un taskId a été fourni via DIALOG_DATA (même pattern que project-form)
  isEditMode = !!this.data.taskId;

  types: TaskType[] = ['tâche', 'bug', 'amélioration', 'depoiement', 'relance', 'facturation', 'suivi commande'];
  priorities: TaskPriority[] = ['low', 'medium', 'high'];

  //ON utilise un signal calculé, car projectMembers() peut être null avant le premier chargement
  members = computed(() => this.projectService.projectMembers() ?? []);
  existingTasks = computed(() => this.taskService.myTasks() ?? []);

  // Tâche à éditer, retrouvée dans myTasks() déjà chargé par le Kanban — undefined en mode création
  taskToEdit = computed(() => this.existingTasks().find(t => t._id === this.data.taskId));

  errorMessage = signal<string | null>(null);

  isManager = computed(() => {
    const currentUserId = this.authService.currentUser()?._id;
    if (!currentUserId) return false;

    const myMembership = this.members().find(m => m.userId._id === currentUserId);
    return myMembership?.role === 'manager';
  });

  //Bloc de code pour déterminer si l'utilisateur peut choisir un assigné. Toujours si manager, sinon uniquement si on édite une tâche créée par quelqu'un d'autre.
  // Liste des membres assignables : tous si manager, sinon uniquement les managers du projet
  assignableMembers = computed(() =>
    this.isManager() ? this.members() : this.members().filter(m => m.role === 'manager')
  );
  // Détermine si l'utilisateur peut choisir un assigné : toujours si manager, sinon uniquement si on édite une tâche créée
  // par quelqu'un d'autre
  canChooseAssigned = computed(() => {
    if (this.isManager()) return true;
    if (!this.isEditMode) return false;
    const task = this.taskToEdit();
    return !!task && task.createdBy._id !== this.authService.currentUser()?._id;
  });


  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
    type: ['tâche' as TaskType, Validators.required],
    priority: ['medium' as TaskPriority, Validators.required],
    startAt: ['', Validators.required],
    dueAt: ['', Validators.required],
    duration: [null as number | null],
    notes: ['', Validators.maxLength(5000)],
    assigned: [''],
    isRecurring: [false],
    recurrenceFrequency: ['monthly'],
    recurrenceEndDate: [''],
  }, { validators: [this.dueAfterStartValidator, this.recurrenceEndRequiredValidator] });

  // Validateur de groupe : dueAt strictement postérieur à startAt (même règle que validateDates)
  private dueAfterStartValidator(group: AbstractControl) {
    const start = group.get('startAt')?.value;
    const due = group.get('dueAt')?.value;
    if (!start || !due) return null;
    return new Date(due) > new Date(start) ? null : { dueBeforeStart: true };
  }

  // Validateur de groupe : recurrenceEndDate requis uniquement si isRecurring est coché
  private recurrenceEndRequiredValidator(group: AbstractControl) {
    const isRecurring = group.get('isRecurring')?.value;
    const endDate = group.get('recurrenceEndDate')?.value;
    if (isRecurring && !endDate) return { recurrenceEndRequired: true };
    return null;
  }

  // AJOUT : convertit une date ISO (UTC, celle en BDD) en 'yyyy-MM-ddTHH:mm' en heure LOCALE.
  // C'est le format attendu par <input type="datetime-local">, qui affiche et lit toujours l'heure locale.
  private toLocalInput(iso: string): string {
    const d = new Date(iso); // l'instant exact, converti dans le fuseau du navigateur par les getters ci-dessous
    const pad = (n: number) => String(n).padStart(2, '0'); // 5 => '05'
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  constructor() {
    // Quand la tâche à éditer arrive (déjà chargée par le Kanban), on préremplit le formulaire — même pattern que project-form
    effect(() => {
      const task = this.taskToEdit();
      if (!task || !this.isEditMode) return;

      this.form.patchValue({
        name: task.name,
        type: task.type,
        priority: task.priority,
        startAt: this.toLocalInput(task.startAt),
        dueAt: this.toLocalInput(task.dueAt),
        duration: task.duration ?? null,
        notes: task.notes ?? '',
        //assigned: task.assigned[0]?.userId ?? '',
        assigned: task.assigned[0]?._id ?? '',
        isRecurring: !!task.recurrence,
        recurrenceFrequency: task.recurrence?.frequency ?? 'monthly',
        recurrenceEndDate: task.recurrence?.endDate ? this.toLocalInput(task.recurrence.endDate) : '',
      });
    });
  }

  ngOnInit(): void {
    this.projectService.getProjectById(this.data.projectId);
    this.taskService.getTasksByProject(this.data.projectId);
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid) return;

    this.errorMessage.set(null);

    const rawValue = this.form.value;
    const payload: CreateTaskPayload = {
      name: rawValue.name!,
      type: rawValue.type!,
      priority: rawValue.priority!,
      startAt: new Date(rawValue.startAt!).toISOString(),
      dueAt: new Date(rawValue.dueAt!).toISOString(),
      duration: rawValue.duration ?? undefined,
      notes: rawValue.notes || undefined,
      assigned: rawValue.assigned ? rawValue.assigned : undefined,
      // null (pas undefined) : en édition, décocher doit explicitement effacer la récurrence via { $set: { recurrence: null } }
      recurrence: rawValue.isRecurring
        ? { frequency: rawValue.recurrenceFrequency!, endDate: new Date(rawValue.recurrenceEndDate!).toISOString() }
        : null,
    };

    try {
      if (this.isEditMode) {
        // ─── ÉDITION ─────────────────────────────────────────────
        await this.taskService.updateTask(this.data.taskId!, payload);
      } else {
        // ─── CRÉATION ────────────────────────────────────────────
        await this.taskService.createTask(this.data.projectId, payload);
      }
      this.dialogRef.close(true);
    } catch (err: any) {
      console.error(`Erreur ${this.isEditMode ? 'modification' : 'création'} tâche:`, err);
      // Potentielement plusieurs erreurs du validator.
      // On prend la première fiche d'erreur du validator ({} si l'erreur vient d'un controller)
      const validatorError = Object.values(err?.error?.errors ?? {})[0] as any;
      // 1) clé d'un controller : err.error.message
      // 2) sinon clé du validator : message de la première fiche
      const key = err?.error?.message ?? validatorError?.message;
      // clé trouvée : on la traduit, sinon texte de secours du composant
      this.errorMessage.set(this.transloco.translate(key ?? 'taskModal.messages.genericError'));
    }
  }

  // Suppression directe de la tâche (cas simple, hors cascade compte/projet)
  async onDelete(): Promise<void> {
    if (!this.data.taskId) return;
    if (!confirm(this.transloco.translate('taskModal.messages.deleteConfirm'))) return;

    try {
      await this.taskService.deleteTask(this.data.taskId);
      this.dialogRef.close(true);
    } catch (err: any) {
      console.error('Erreur suppression tâche:', err);
      // Affiche l'erreur dans la modale, comme pour la création (clé du serveur, sinon texte de secours)
      this.errorMessage.set(
        this.transloco.translate(err?.error?.message ?? 'taskModal.messages.genericError')
      );
    }
  }

  close(): void {
    this.dialogRef.close(false);
  }
}
