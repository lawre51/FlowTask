// user-form.component.ts
import { Component, OnInit, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { InvitationService } from '../../services/invitation.service';
import { NotificationService } from '../../services/NotificationService';
import { HttpErrorResponse } from '@angular/common/http';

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
  private authService = inject(AuthService);
  private invitationService = inject(InvitationService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private notificationService = inject(NotificationService);

  userForm: FormGroup;
  isEditMode = false;
  isInvitationMode = false;
  userId: string | null = null;
  invitationToken: string | null = null;

  invitedOrgName = signal<string | null>(null);
  emailAlreadyRegistered = signal<boolean>(false);

  loginForm: FormGroup = this.fb.group({
    email: [{ value: '', disabled: true }],
    password: ['', Validators.required]
  });

  isMatchingLoggedInUser = computed(() => {
    const current = this.authService.currentUser();
    const invitation = this.invitationService.invitation();
    return !!current && !!invitation && current.email === invitation.email;
  });

  isWrongLoggedInUser = computed(() => {
    const current = this.authService.currentUser();
    const invitation = this.invitationService.invitation();
    return !!current && !!invitation && current.email !== invitation.email;
  });

  constructor() {
    this.userForm = this.fb.group({
      firstname: ['', [Validators.required, Validators.minLength(3)]],
      lastname: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: [''],
      confirmPassword: [''],
      function: ['', Validators.required]
    }, { validators: this.passwordMatch });

    effect(() => {
      const profile = this.userService.viewedProfile();
      if (profile && this.isEditMode) {
        this.userForm.patchValue(profile);
        this.userForm.get('password')?.clearValidators();
        this.userForm.get('confirmPassword')?.clearValidators();
      }
    });

    effect(() => {
      const invitation = this.invitationService.invitation();
      const status = this.invitationService.invitationStatus();

      if (status === 'resolved' && this.isInvitationMode) {
        if (!invitation) {
          this.notificationService.error("Cette invitation est invalide ou a expiré.");
          this.router.navigate(['/users/signup']);
          return;
        }

        const org = invitation.orgId as { name: string };
        this.invitedOrgName.set(org?.name ?? null);
        this.emailAlreadyRegistered.set(invitation.emailAlreadyRegistered);

        if (invitation.emailAlreadyRegistered) {
          this.loginForm.patchValue({ email: invitation.email });
        } else {
          this.userForm.patchValue({ email: invitation.email });
          this.userForm.get('email')?.disable();
        }
      }
    });
  }

  ngOnInit(): void {
    this.userId = this.route.snapshot.paramMap.get('id');
    this.invitationToken = this.route.snapshot.paramMap.get('token');

    if (this.userId) {
      this.isEditMode = true;
      this.userService.getUserById(this.userId);
    } else if (this.invitationToken) {
      this.isInvitationMode = true;
      this.invitationService.checkInvitation(this.invitationToken);
      this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
      this.userForm.get('confirmPassword')?.setValidators([Validators.required]);
    } else {
      this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
      this.userForm.get('confirmPassword')?.setValidators([Validators.required]);
    }
  }

  passwordMatch(group: FormGroup) {
    const password = group.get('password')?.value;
    const confirm = group.get('confirmPassword')?.value;
    return password === confirm ? null : { mismatch: true };
  }

  async onSubmit(): Promise<void> {
    if (this.userForm.invalid) return;
    const { confirmPassword, ...userData } = this.userForm.getRawValue();

    if (this.isEditMode && this.userId) {
      const dirtyData: any = {};
      Object.keys(this.userForm.controls).forEach(key => {
        if (this.userForm.get(key)?.dirty) {
          dirtyData[key] = this.userForm.get(key)?.value;
        }
      });

      try {
        await this.userService.updateUser(this.userId, dirtyData);
        this.authService.clearUser();
        this.notificationService.success('Compte modifié avec succès ! Veuillez-vous reconnecter');
        this.router.navigate(['/']);
      } catch {
        this.notificationService.error("Le compte n'a pu être mis à jour, une erreur interne a été détectée!");
      }
    } else {
      const payload = this.isInvitationMode
        ? { ...userData, invitationToken: this.invitationToken }
        : userData;

      try {
        const result = await this.userService.createUser(payload);
        this.authService.setUser(result.user);
        this.notificationService.success('Compte créé avec succès !');
        this.router.navigate(['/']);
      } catch {
        this.notificationService.error("Le compte n'a pu être créé, une erreur interne a été détectée!");
      }
    }
  }

  async onInlineLogin(): Promise<void> {
    if (this.loginForm.invalid) return;
    const { password } = this.loginForm.value;
    const email = this.loginForm.getRawValue().email;

    try {
      const user = await this.userService.signin({ email, password });
      this.authService.setUser(user);
      this.notificationService.success('Connecté avec succès');
    } catch {
      this.notificationService.error('Email ou mot de passe incorrect');
    }
  }

  async onJoinOrganization(): Promise<void> {
    if (!this.invitationToken) return;
    try {
      await this.invitationService.acceptInvitation(this.invitationToken);
      this.notificationService.success('Organisation rejointe avec succès !');
      this.router.navigate(['/']);
    } catch (err: any) {
      this.notificationService.error(err.error?.message ?? "Impossible de rejoindre l'organisation, une erreur interne a été détectée!");
    }
  }

  async delete(): Promise<void> {
    if (confirm('Cette action est irreversible. Voulez-vous vraiment supprimer votre compte ?')) {
      try {
        await this.userService.deleteUser(this.userId!);
        this.authService.clearUser();
        this.notificationService.success('Compte supprimé avec succès');
        this.router.navigate(['/']);
      } catch (err) {
        const backendMessage = err instanceof HttpErrorResponse ? err.error?.message : undefined;
        this.notificationService.error(
          backendMessage ?? "Le compte n'a pu être supprimé, une erreur interne a été détectée!"
        );
      }
    }
  }
}
