import { Component, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { UserService } from '../../../services/user.service';
import { ProjectService } from '../../../services/project.service';
import { User } from '../../../models/user.model';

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

  users = signal<User[]>([]);
  errorMessage = signal<string>('');

  projectForm: FormGroup = this.fb.group({
    name: ['', [Validators.required,Validators.minLength(3)]],
    society: ['', [Validators.required,Validators.minLength(3)]],
    notes: [''],
    assigned: this.fb.array([])
  });

  ngOnInit(): void {
    this.projectForm.get('society')?.valueChanges.subscribe(society => {
      if (society && society.length > 2) {
        this.loadUsers(society);
      }
    });
  }

  get assigned(): FormArray {
    return this.projectForm.get('assigned') as FormArray;
  }

  loadUsers(society: string): void {
    this.userService.getUsersBySociety(society).subscribe({
      next: (users) => {
        this.users.set(users);
        this.assigned.clear();
      },
      error: () => this.errorMessage.set('Erreur lors du chargement des utilisateurs')
    });
  }

  //Vérifier si utilisateur est assigné dans le formGroup
  isAssigned(userId: string): boolean {
    return this.assigned.controls.some(c => c.get('user')?.value === userId);
  }

  //Mécanisme de la checkbox
  toggleUser(user: User): void {
    const index = this.assigned.controls.findIndex(c => c.get('user')?.value === user._id);
    //Si user n'est pas assigné, on l'ajoute avec le rôle contributor par défaut.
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

  onSubmit(): void {
    if (this.projectForm.invalid) return;
    this.projectService.createProject(this.projectForm.value).subscribe({
      next: () => this.router.navigate(['/']),
      error: (err) => this.errorMessage.set(err.error.message)
    });
  }
}
