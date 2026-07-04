// user-form.component.ts
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/NotificationService';
@Component({
  selector: 'app-signup-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './signup-form.component.html',
  styleUrl: './signup-form.component.css'
})
export class SignupFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private authService = inject(AuthService)
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notificationService = inject(NotificationService)

  userForm: FormGroup;
  isEditMode = false;
  userId: string | null = null;
  successMessage = signal<string>('');
  canEditRole = false;

  constructor() {
    this.userForm = this.fb.group({
      firstname: ['', [Validators.required, Validators.minLength(3)]],
      lastname: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: [''],
      confirmPassword: [''],
      function: ['', Validators.required],
      society: ['', Validators.required],
      role: ['contributeur', Validators.required]
    }, { validators: this.passwordMatch });
  }

  ngOnInit(): void {
    this.userId = this.route.snapshot.paramMap.get('id');
    if (this.userId) {
      this.isEditMode = true;
      const currentUser = this.authService.currentUser();
      //Si l'utilisateur connecté est admin et que l'id édité n'est pas le sien
      // — donc jamais en création, jamais quand on édite son propre profil
      this.canEditRole = currentUser?.role === 'admin' && currentUser?._id !== this.userId;
      this.userService.getUserById(this.userId).subscribe({
        next: (data) => {
          this.userForm.patchValue(data);
          this.userForm.get('password')?.clearValidators();
          this.userForm.get('confirmPassword')?.clearValidators();
        }
      });
    } else {
      //En mode création on doit fixer les validateurs.
      this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
      this.userForm.get('confirmPassword')?.setValidators([Validators.required]);
    }
  }

  passwordMatch(group: FormGroup) {
    const password = group.get('password')?.value;
    const confirm = group.get('confirmPassword')?.value;
    return password === confirm ? null : { mismatch: true };
  }

  onSubmit(): void {
    if (this.userForm.invalid) return;
    const { confirmPassword, ...userData } = this.userForm.value;

    if (this.isEditMode && this.userId) {
      //On crée un objet vide qui contient les champs de formulaire.
      const dirtyData: any = {};
      //Retourne la liste des noms des champs et on boucle.
      Object.keys(this.userForm.controls).forEach(key => {
        //pour chaque champ, on vérifie si dirty est true (champ modifié)
        if (this.userForm.get(key)?.dirty) {
          //Si le champ a été modifié, on l'ajoute dans dirtyData
          dirtyData[key] = this.userForm.get(key)?.value;
        }
      });

      if (dirtyData.society) {
        const updateProjects = confirm('Voulez-vous mettre à jour vos projets existants avec la nouvelle société ?');//true ou false
        dirtyData.updateProjects = updateProjects;
      }

      this.userService.updateUser(this.userId, dirtyData).subscribe({
        next: () => {
          this.authService.clearUser()
          this.notificationService.success('Compte modifié avec succès ! Veuillez-vous reconnecter')
          this.router.navigate(['/'])
        },
        error: (err) => this.notificationService.error("Le compte n'a pu être mis à jour, une erreur interne a été détectée!")
      });
    } else {
      this.userService.createUser(userData).subscribe({
        next: () => {
          this.notificationService.success('Compte crée avec succès ! Veuillez-vous reconnecter')
          this.router.navigate(['/'])
        },
        error: (err) => this.notificationService.error("Le compte n'a pu être crée, une erreur interne a été détectée!")
      });
    }
  }

  delete(): void {
    if (confirm('Cette action est irreversible. Voulez-vous vraiment supprimer votre compte ?')) {
      this.userService.deleteUser(this.userId!).subscribe({
        next: () => {
          this.authService.clearUser()
          this.notificationService.success('Compte supprimé avec succès');
          this.router.navigate(['/'])
        },
        error: () => this.notificationService.error("Le compte n'a pu être supprimé, une erreur interne a été détectée!")
      });
    }
  }
}


