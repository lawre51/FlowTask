import { Component, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { UserService } from '../../services/user.service'; // Ajuste le chemin selon ton projet
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule,RouterLink], // Pas besoin de CommonModule grâce au nouveau flow @if
  templateUrl: './forgot-password.html',
  styleUrls: ['./forgot-password.css'] // Optionnel si tu as du style
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private router = inject(Router);

  forgotForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  errorMessage: string = '';
  successMessage: string = '';
  isLoading: boolean = false;

  onSubmit(): void {
    if (this.forgotForm.invalid) return;

    this.isLoading = true;

    const email = this.forgotForm.value.email;

    this.userService.forgotPassword(email).subscribe({
      next: () => {
        this.successMessage = "Un email de réinitialisation vous a été envoyé.";
        this.isLoading = false;
        this.forgotForm.reset();
        setTimeout(() => this.router.navigate(['/signin']), 4000);
      },
      error: (err:any) => {
        this.errorMessage = err.error?.message || "Une erreur est survenue lors de la demande.";
        this.isLoading = false;
      }
    });
  }
}
