import { Component, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { UserService } from '../../services/user.service';
import { Router, RouterLink } from '@angular/router';
import { NotificationService } from '../../services/NotificationService';


@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule,RouterLink],
  templateUrl: './forgot-password.html',
  styleUrls: ['./forgot-password.css']
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private router = inject(Router);
  private notification = inject(NotificationService);

  forgotForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  errorMessage: string = '';
  successMessage: string = '';
  isLoading: boolean = false;

  async onSubmit(): Promise<void> {
    if (this.forgotForm.invalid) return;

    this.isLoading = true;

    const email = this.forgotForm.value.email;

    try {
      await this.userService.forgotPassword(email);
      this.successMessage = "Un email de réinitialisation vous a été envoyé.";
      this.isLoading = false;
      this.forgotForm.reset();
      setTimeout(() => this.router.navigate(['/users/signin']), 4000);
    } catch (err: any) {
      this.isLoading = false;
      this.notification.error(err.error?.message || "Une erreur est survenue lors de la demande.");
    }
  }
}
