/*
Auteur: Cyril BEAUDRON
Notes: Le FormArray assigned est synchronisé avec les checkboxes via toggleUser, isAssigned, getRole, setRole.
Ces méthodes restent inchangées — elles gèrent la cohérence entre l'affichage des users et le contenu réel du formulaire assigned.
*/

import { Component, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../services/user.service';
import { ProjectService } from '../../../services/project.service';
import { User } from '../../../models/user.model';
import { Location } from '@angular/common';
import { NotificationService } from '../../../services/NotificationService';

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


  users = signal<User[]>([]);
  /*errorMessage = signal<string>('');*/
  submitted = signal(false);
  projectId = signal<string | null>(null); //pour le titre du formulaire

  /* Vérifie si au moins un membre est manager sinon retourne une erreur formulaire invalide {noManager: true}*/
  atLeastOneManager = (control: AbstractControl) => {
    const array = control as FormArray;
    const hasManager = array.controls.some(c => c.get('role')?.value === 'manager');
    return hasManager ? null : { noManager: true };
  }


  projectForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    society: ['', [Validators.required, Validators.minLength(2)]],
    notes: [''],
    assigned: this.fb.array([], this.atLeastOneManager) //atLeastOneManager => validator
  });

  ngOnInit(): void {
    // Mode édition
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.projectId.set(id);
      this.projectService.getProjectById(id).subscribe({
        next: (project) => {
          this.projectForm.patchValue({
            name: project.name,
            society: project.society,
            notes: project.notes
          });
          this.userService.getUsersBySociety(project.society).subscribe({
            next: (users) => {
              this.users.set(users);//Affiche tous les users de society dans le form
              this.assigned.clear();
              project.assigned.forEach(member => { //contient uniquement les users réellement assignés
                this.assigned.push(this.fb.group({
                  user: [member.user._id, Validators.required],
                  role: [member.role, Validators.required]
                }));
              });
            }
          });
        },
        error: () => this.notificationService.error('Projet introuvable')
      });
    } else {
      // Rechargement des users si society change en mode création
      this.projectForm.get('society')?.valueChanges.subscribe(society => {
        if (society && society.length > 2) {
          this.loadUsers(society);
        }
      });
    }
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
      error: () => this.notificationService.error('Erreur lors du chargement des utilisateurs')
    });
  }

  //Vérifier si utilisateur est assigné dans le formGroup, si oui on coche la checkBox
  isAssigned(userId: string): boolean {
    return this.assigned.controls.some(c => c.get('user')?.value === userId);
  }

  /*Mécanisme de la checkbox, si assigned.controls contient l'user sur lequel on coche/decoche,
  on supprime de assigned.controls ou on l'ajoute */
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

  /*Select initial*/
  getRole(userId: string): string {
    const control = this.assigned.controls.find(c => c.get('user')?.value === userId);
    return control?.get('role')?.value ?? 'contributor';
  }

  /*Change le select => met à jour le control*/
  setRole(userId: string, role: string): void {
    const control = this.assigned.controls.find(c => c.get('user')?.value === userId);
    control?.get('role')?.setValue(role);
  }

  onSubmit(): void {
    this.submitted.set(true);
    if (this.projectForm.invalid) return;

    const id = this.projectId();

    if (id) {
      this.projectService.updateProject(id, this.projectForm.value).subscribe({
        next: () => {
          this.notificationService.success('Projet modifié avec succès !');
          this.router.navigate(['/'], { state: { refresh: true } });
        },
        error: (err) => this.notificationService.error(err.error?.message ?? "Une erreur est survenue, l'action n'a pas été réalisée!")
      });
    } else {
      this.projectService.createProject(this.projectForm.value).subscribe({
        next: () => {
          this.notificationService.success('Projet créé avec succès !');
          this.router.navigate(['/'], { state: { refresh: true } });
        },
        error: (err) => this.notificationService.error(err.error?.message ?? "Une erreur est survenue, l'action n'a pas été réalisée!")
      });
    }
  }

  goBack(): void {
    this.location.back();
  }


}
