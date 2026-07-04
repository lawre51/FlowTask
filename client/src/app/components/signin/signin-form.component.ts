// user-form.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/NotificationService';

@Component({
  selector: 'app-signup-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './signin-form.component.html',
  styleUrl: './signin-form.component.css'
})
export class SigninFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private notificationService = inject(NotificationService);

  userForm: FormGroup;
  errorMessage: string = '';
  successMessage: string = '';
  showPassword =false;

  constructor() {
    this.userForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required,Validators.minLength(6)]],
    });
  }

  ngOnInit(): void { }

  onSubmit(): void {
    if (this.userForm.invalid) return;
    const { email, password } = this.userForm.value;
      //console.log('🔍 Envoi de la requête signin');
    this.userService.signin({ email, password }).subscribe({
      next: (response) => {
        //console.log('✅ Réponse reçue :', response);
        this.notificationService.success('Utilisateur connecté');
        this.authService.setUser(response);
        this.router.navigate(['/']);
      },
      error: (err) => {
        //console.log('❌ Erreur :', err);
        if (err.error.message == "Password or username is incorrect") {
          this.notificationService.error('Email ou mot de passe incorrect');
        }
      }
    });
  }

  toggle(){
    this.showPassword = ! this.showPassword;
  }

}
