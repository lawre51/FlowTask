import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NotificationService } from '../../services/NotificationService';
import { UserService } from '../../services/user.service';
import { passwordComplexityValidator } from '../../Validators/signup.validator';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './reset-password.html',
  styleUrls: ['./reset-password.css']
})
export class ChangePasswordComponent {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notification = inject(NotificationService);
  private userService = inject(UserService);

  readonly token = signal<string | null>(this.route.snapshot.paramMap.get('token'));

  showPassword = false;

  passwordForm = this.fb.group({
    password: ['', [Validators.required, Validators.minLength(8) , passwordComplexityValidator()]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: this.passwordMatchValidator });

  private passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
    const password = control.get('password')?.value;
    const confirmPassword = control.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  async onSubmit(): Promise<void> {
    const tokenValue = this.token();
    const passwordValue = this.passwordForm.value.password;

    if (this.passwordForm.valid && tokenValue && passwordValue) {
      try {
        await this.userService.resetPassword(tokenValue, passwordValue);
        this.notification.success('Mot de passe réinitialisé avec succès !');
        this.router.navigate(['/users/signin']);
      } catch (err: any) {
        this.notification.error(err.error?.message || 'Une erreur est survenue ou le lien a expiré.');
      }
    }
  }

  toggle() {
    this.showPassword = !this.showPassword;
  }
}


