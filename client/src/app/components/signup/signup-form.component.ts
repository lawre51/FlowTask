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
  isInvitationMode = false; //Pour afficher le template rejoindre l'organisation
  userId: string | null = null;
  invitationToken: string | null = null;

  invitedOrgName = signal<string | null>(null);
  emailAlreadyRegistered = signal<boolean>(false);
  invitationAlreadyAccepted = signal<boolean>(false);

  //On affiche ce formulaire lors d'une invitation, si luser existe déjà (pas de signup)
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
      const err = this.userService.viewedProfileError() as any;
      //isEditMode:garantit que la notification d'erreur ne s'affiche que lorsqu'on essaie de charger un profil existant à modifier.
      //Elle évite d'afficher une fausse alerte si l'utilisateur est en mode création ou s'il quitte le composant
      // (quand activeUserId repasse à null).
      if (err && this.isEditMode) {
      const message = err.error?.message || err.message || "Impossible de charger le profil de l'utilisateur.";
      this.notificationService.error(message);
  }
    });

    effect(() => {
      const invitation = this.invitationService.invitation();
      const status = this.invitationService.invitationStatus();

      //Pour les vraies erreurs du backend
      if (status === 'error' && this.isInvitationMode) {
        const message = (this.invitationService.invitationError() as any)?.error?.message
          ?? "Cette invitation est invalide ou a expiré.";
        this.notificationService.error(message);
        this.router.navigate(['/users/signup']);
        return;
      }

      //Cas où activeToken() est vide, donc pas invitation, on utilise un message en dur
      if (status === 'resolved' && this.isInvitationMode) {
        if (!invitation) {
          this.notificationService.error("Cette invitation est invalide ou a expiré.");
          this.router.navigate(['/users/signup']);
          return;
        }

        const org = invitation.orgId as { name: string };
        this.invitedOrgName.set(org?.name ?? null); //utilisé par le template
        this.emailAlreadyRegistered.set(invitation.emailAlreadyRegistered);//Utilisé par le template

        //Si l'user invité a déjà un compte actif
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

    //Si on est en mode edition
    if (this.isEditMode && this.userId) {
      //On enregistre les champs qui ont été touchés
      const dirtyData: any = {};
      Object.keys(this.userForm.controls).forEach(key => {
        if (this.userForm.get(key)?.dirty) {
          dirtyData[key] = this.userForm.get(key)?.value;
        }
      });

      //On met à jour le document user via le service et on déconnecte l'user courant.
      try {
        await this.userService.updateUser(this.userId, dirtyData);
        this.authService.clearUser();
        this.notificationService.success('Compte modifié avec succès ! Veuillez-vous reconnecter');
        this.router.navigate(['/']);
      } catch (err:any) {
        this.notificationService.error(err?.error?.message ?? "Le compte n'a pu être mis à jour, une erreur interne a été détectée!");
      }
    //Si on est pas en mode edition, 2 cas: on crée un user (mode invit) ou un user (mode new)
    } else {
      const payload = this.isInvitationMode
        ? { ...userData, invitationToken: this.invitationToken }//this.invitationToken = param token  de la route.
        : userData; //userData = données du formulaire.

      try {
        const result = await this.userService.createUser(payload);
        this.authService.setUser(result.user);
        this.notificationService.success('Compte créé avec succès !');
        this.router.navigate(['/']);
      } catch (err:any) {
        this.notificationService.error(err?.error?.message ?? "Le compte n'a pu être créé, une erreur interne a été détectée!");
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
    } catch (err:any) {
      this.notificationService.error(err?.error?.message ?? 'Email ou mot de passe incorrect');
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
      } catch (err:any) {
        this.notificationService.error(
          err?.error?.message ?? "Le compte n'a pu être supprimé, une erreur interne a été détectée!"
        );
      }
    }
  }
}
