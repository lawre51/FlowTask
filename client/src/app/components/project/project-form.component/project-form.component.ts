import { Component, inject, signal, OnInit, effect, DestroyRef } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../services/user.service';
import { ProjectService } from '../../../services/project.service';
import { User } from '../../../models/user.model';
import { Location } from '@angular/common';
import { NotificationService } from '../../../services/NotificationService';
import { firstValueFrom } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-project-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './project-form.component.html',
  styleUrl: './project-form.component.css'
})
export class ProjectFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private projectService = inject(ProjectService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private location = inject(Location);
  private notificationService = inject(NotificationService);
  private destroyRef = inject(DestroyRef);

  users = signal<User[]>([]);
  submitted = signal(false);
  projectId = signal<string | null>(null);

  //Validateur personnalisé pour s'assurer qu'au moins un manager est assigné au projet
  atLeastOneManager = (control: AbstractControl) => {
    const array = control as FormArray;
    const hasManager = array.controls.some(c => c.get('role')?.value === 'manager');
    return hasManager ? null : { noManager: true };
  }

  projectForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    society: ['', [Validators.required, Validators.minLength(2)]],
    notes: [''],
    assigned: this.fb.array([], this.atLeastOneManager)
  });

  constructor() {
    effect(() => {
      const project = this.projectService.currentProject();
      if (!project) return;

      this.projectForm.patchValue({
        name: project.name,
        society: project.society,
        notes: project.notes
      });

      this.userService.getUsersBySociety(project.society)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (users) => {
            this.users.set(users);// On met à jour la liste des utilisateurs disponibles dans le formulaire
            this.assigned.clear();
            project.assigned.forEach(member => {
              this.assigned.push(this.fb.group({
                user: [member.user._id, Validators.required],
                role: [member.role, Validators.required]
              }));
            });
          },
          error: () => this.notificationService.error('Erreur lors de la récupération des utilisateurs du projet')
        });
    })
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.projectId.set(id); //Gère le titre du formulaire
      //Provoque l'emission du signal currentProject, ce qui déclenche l'effet ci-dessus pour remplir le formulaire
      this.projectService.getProjectById(id);
    } else {
      //Ajout indispensable pour vider le signal currentProject si on vient d'un formulaire d'édition vers un formulaire de création
      this.projectService.resetCurrentProject();
      this.projectForm.reset(); // <-- utile aussi pour repartir sur un form vierge
      this.projectForm.get('society')?.valueChanges.subscribe(async (society) => {
        if (society && society.length > 1) {
          await this.loadUsers(society);
        }
      });
    }
  }

  get assigned(): FormArray {
    return this.projectForm.get('assigned') as FormArray;
  }

  async loadUsers(society: string): Promise<void> {
    try {
      const users = await firstValueFrom(this.userService.getUsersBySociety(society));
      this.users.set(users);
      this.assigned.clear();
    } catch {
      this.notificationService.error('Erreur lors du chargement des utilisateurs');
    }
  }

  /*
  Vérifie si un utilisateur est déjà assigné au projet. Avec users() lu dans le template,
  à chaque tour de boucle dans le template, on appelle cette fonction isAssignedpour déterminer si la checkbox doit être cochée ou non.
  Pour cela, on compare l'ID de l'utilisateur avec les IDs des utilisateurs assignés dans le FormArray assigned qui est remplie depuis
  le currentProject.
  */
  isAssigned(userId: string): boolean {
    return this.assigned.controls.some(c => c.get('user')?.value === userId);
  }

  toggleUser(user: User): void {
    const index = this.assigned.controls.findIndex(c => c.get('user')?.value === user._id);
    if (index === -1) {
      this.assigned.push(this.fb.group({
        user: [user._id, Validators.required],
        role: ['contributor', Validators.required]
      }));
    } else {
      this.assigned.removeAt(index);
    }
  }

  getRole(userId: string): string {
    const control = this.assigned.controls.find(c => c.get('user')?.value === userId);
    return control?.get('role')?.value ?? 'contributor';
  }

  setRole(userId: string, role: string): void {
    const control = this.assigned.controls.find(c => c.get('user')?.value === userId);
    control?.get('role')?.setValue(role);
  }

  async onSubmit(): Promise<void> {
    this.submitted.set(true);
    if (this.projectForm.invalid) return;

    const id = this.projectId();

    try {
      if (id) {
        await this.projectService.updateProject(id, this.projectForm.value);
        this.notificationService.success('Projet modifié avec succès !');
      } else {
        await this.projectService.createProject(this.projectForm.value);
        this.notificationService.success('Projet créé avec succès !');
      }
      this.router.navigate(['/']);
    } catch (err: any) {
      this.notificationService.error(err.error?.message ?? "Une erreur est survenue, l'action n'a pas été réalisée!");
    }
  }

  goBack(): void {
    this.location.back();
  }
}
