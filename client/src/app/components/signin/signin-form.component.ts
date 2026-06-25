// user-form.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { HeaderComponent } from "../shared/header/header.component";

@Component({
  selector: 'app-signup-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, HeaderComponent],
  templateUrl: './signin-form.component.html',
  styleUrl: './signin-form.component.css'
})
export class SigninFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private authService = inject(AuthService);
  private router = inject(Router);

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
    this.userService.signin({ email, password }).subscribe({
      next: (response) => {
        this.successMessage = 'Utilisateur connecté';
        console.log('Utilisateur connecté:', response);
        this.authService.setUser(response);
        this.router.navigate(['/']);
      },
      error: (err) => {
        if (err.error.message == "Password or username is incorrect") {
          this.errorMessage = 'Email ou mot de passe incorrect';
        }
      }
    });
  }

  toggle(){
    this.showPassword = ! this.showPassword;
  }

}
