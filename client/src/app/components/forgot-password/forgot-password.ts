import { Component, inject } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { UserService } from '../../services/user.service';
import { Router, RouterLink } from '@angular/router';
import { NotificationService } from '../../services/NotificationService';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';


@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslocoPipe],
  providers: [provideTranslocoScope('forgotPassword')],
  templateUrl: './forgot-password.html',
  styleUrls: ['./forgot-password.css']
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private router = inject(Router);
  private notification = inject(NotificationService);
  private transloco = inject(TranslocoService);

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
      this.successMessage = this.transloco.translate('forgotPassword.messages.emailSent');
      this.isLoading = false;
      this.forgotForm.reset();
      setTimeout(() => this.router.navigate(['/users/signin']), 4000);
    } catch (err: any) {
      this.isLoading = false;
      // 1) erreur d'un controller : err.error.message
      // 2) sinon erreur du validator : err.error.errors.email.message
      const key = err.error?.message ?? err.error?.errors?.email?.message;
      this.notification.error(
        key
          ? this.notification.translateError(key)
          : this.transloco.translate('forgotPassword.messages.requestError')
      );
    }
  }
}
