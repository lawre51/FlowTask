// user-form.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/NotificationService';
import { passwordComplexityValidator } from '../../Validators/signup.validator';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-signup-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TranslocoPipe],
  providers: [provideTranslocoScope('signin')],
  templateUrl: './signin-form.component.html',
  styleUrl: './signin-form.component.css'
})
export class SigninFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);
  private authService = inject(AuthService);
  private router = inject(Router);
  private notificationService = inject(NotificationService);
  private transloco = inject(TranslocoService);

  userForm: FormGroup;
  errorMessage: string = '';
  successMessage: string = '';
  showPassword = false;

  constructor() {
    this.userForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8), passwordComplexityValidator()]],
    });
  }

  ngOnInit(): void { }

  async onSubmit(): Promise<void> {
    if (this.userForm.invalid) return;
    const { email, password } = this.userForm.value;

    try {
      const response = await this.userService.signin({ email, password });
      await this.authService.setUser(response);
      // setUser est appelé après la connexion, donc on attend le chargement de la langue de l'user connecté.
      const message = await firstValueFrom(
        //Ici la clé s'écrit messages.connected sans le préfixe signin. :
        // c'est le troisième paramètre ('signin') qui indique le scope, et Transloco ajoute le préfixe tout seul.
        this.transloco.selectTranslate('messages.connected', {}, 'signin')
      );
      this.notificationService.success(message);
      this.router.navigate(['/']);
    } catch (err: any) {
      // Le serveur envoie une clé (ex. 'errors.controllers.user.invalidCredentials')
      const key = err?.error?.message;
      this.notificationService.error(key ? this.notificationService.translateError(key)
        : this.transloco.translate('signin.messages.genericError')
      );
    }
  }

  toggle() {
    this.showPassword = !this.showPassword;
  }

}
