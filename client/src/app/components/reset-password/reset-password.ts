import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NotificationService } from '../../services/NotificationService';
import { UserService } from '../../services/user.service';
import { passwordComplexityValidator } from '../../Validators/signup.validator';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [ReactiveFormsModule, TranslocoPipe],
  providers: [provideTranslocoScope('resetPassword')],
  templateUrl: './reset-password.html',
  styleUrls: ['./reset-password.css']
})
export class ChangePasswordComponent {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notification = inject(NotificationService);
  private userService = inject(UserService);
  private transloco = inject(TranslocoService);

  readonly token = signal<string | null>(this.route.snapshot.paramMap.get('token'));

  //Dans ce constructeur, on récupère la langue passée en paramètre de l'url et on définit la langue du template
  constructor() {
    const lang = this.route.snapshot.queryParamMap.get('lang');
    if (lang === 'fr' || lang === 'en') {
      this.transloco.setActiveLang(lang);
    }
  }

  showPassword = false;

  passwordForm = this.fb.group({
    password: ['', [Validators.required, Validators.minLength(8), passwordComplexityValidator()]],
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
        this.notification.success(this.transloco.translate('resetPassword.messages.success'));
        this.router.navigate(['/users/signin']);
      } catch (err: any) {
        // Première fiche d'erreur du validator ({} si l'erreur vient d'un controller)
        const validatorError = Object.values(err?.error?.errors ?? {})[0] as any;
        const key = err?.error?.message ?? validatorError?.message;
        this.notification.error(
          key
            ? this.notification.translateError(key)
            : this.transloco.translate('resetPassword.messages.error')
        );
      }
    }
  }

  toggle() {
    this.showPassword = !this.showPassword;
  }
}


