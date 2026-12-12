// user-form.component.ts
import { Component, OnInit, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../services/auth.service';
import { InvitationService } from '../../services/invitation.service';
import { NotificationService } from '../../services/NotificationService';
import { allowedImageTypeValidator, passwordComplexityValidator } from '../../Validators/signup.validator';
import { environment } from '../../../environments/environment';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-signup-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TranslocoPipe],
  providers: [provideTranslocoScope('signup')],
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
  private transloco = inject(TranslocoService);

  userForm: FormGroup;
  isEditMode = false;
  isInvitationMode = false; //Pour afficher le template rejoindre l'organisation
  userId: string | null = null;
  invitationToken: string | null = null;

  showPassword = false;

  invitedOrgName = signal<string | null>(null);
  emailAlreadyRegistered = signal<boolean>(false);
  invitationAlreadyAccepted = signal<boolean>(false);

  currentProfil = computed(() => this.userService.viewedProfile());

  avatarUrl = computed(() => {
    const path = this.currentProfil()?.avatar;
    return path ? `${environment.apiUrl}/${path}` : null;
  });


  //On affiche ce formulaire lors d'une invitation, si l'user existe déjà (pas de signup)
  loginForm: FormGroup = this.fb.group({
    email: [{ value: '', disabled: true }],
    password: ['', [Validators.required, Validators.minLength(8)]]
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

  /************************************************************************************************* */
  //Gestion de l'image avatar, la liaison bi-directionnelle sur un input type file ne fonctionne pas
  selectedFile: File | null = null;

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      this.selectedFile = file;

      // Met à jour la valeur et applique les validateurs
      this.userForm.patchValue({ avatar: file });
      this.userForm.get('avatar')?.markAsDirty();
      this.userForm.get('avatar')?.updateValueAndValidity();
      this.userForm.get('avatar')?.markAsTouched();
    }
  }
  /************************************************************************************************* */

  constructor() {
    this.userForm = this.fb.group({
      firstname: ['', [Validators.required, Validators.minLength(3)]],
      lastname: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: [''],
      confirmPassword: [''],
      function: ['', Validators.required],
      avatar: ['', [allowedImageTypeValidator()]]
    }, { validators: this.passwordMatch });

    effect(() => {
      const profile = this.currentProfil(); //currentProfil() émet user via this.userService.viewedProfile()
      if (profile && this.isEditMode) {
        // On retire "avatar" avant le patchValue. Un input type="file" refuse toute valeur non vide (InvalidStateError).
        // L'affichage de l'image passe par avatarUrl(), pas par le formulaire.
        const { avatar, ...profileSansAvatar } = profile;
        this.userForm.patchValue(profileSansAvatar, { emitEvent: false });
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
        // Le serveur envoie une clé (ex. 'errors.controllers.user.notFound')
        const key = err?.error?.message;
        this.notificationService.error(
          key ? this.notificationService.translateError(key)
            : this.transloco.translate('signup.messages.loadProfileError')
        );
      }
    });

    effect(() => {
      const invitation = this.invitationService.invitation();
      const status = this.invitationService.invitationStatus();

      //Pour les vraies erreurs du backend
      if (status === 'error' && this.isInvitationMode) {
        const key = (this.invitationService.invitationError() as any)?.error?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('signup.messages.invitationInvalid')
        );
        this.router.navigate(['/users/signup']);
        return;
      }

      //Cas où activeToken() est vide, donc pas invitation, on utilise un message en dur
      if (status === 'resolved' && this.isInvitationMode) {
        if (!invitation) {
          this.notificationService.error(this.transloco.translate('signup.messages.invitationInvalid'));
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

  /*
  Au moment où le formulaire est construit (dans le constructeur), on ne sait pas encore dans quel mode on est.
  Le mode vient de l'URL, lue dans ngOnInit. C'est pour cela que les validateurs de password sont ajoutés là,
  seulement quand ils servent.
  */
  ngOnInit(): void {
    this.userId = this.route.snapshot.paramMap.get('id');
    this.invitationToken = this.route.snapshot.paramMap.get('token');

    if (this.userId) {
      this.isEditMode = true;
      this.userService.getUserById(this.userId);
    } else if (this.invitationToken) {
      this.isInvitationMode = true;
      //On affiche le template dans la bonne langue selon que l'email d'invitation a été envoyé en fr ou en
      const lang = this.route.snapshot.queryParamMap.get('lang');
      if (lang === 'fr' || lang === 'en') {
        this.transloco.setActiveLang(lang);
      }
      this.invitationService.checkInvitation(this.invitationToken);
      this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(8), passwordComplexityValidator()]);
      this.userForm.get('confirmPassword')?.setValidators([Validators.required]);
      // Par défaut le champ password n'a pas de validateur: password: ['']. Donc ,si le champ est vide, pas d'erreur
      // Donc, on relance le calcul de validité, sinon les nouvelles règles ne sont pas appliquées tant que l'utilisateur
      // n'a pas tapé dans le champ.
      this.userForm.get('password')?.updateValueAndValidity();
      this.userForm.get('confirmPassword')?.updateValueAndValidity();
    } else {
      this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(8), passwordComplexityValidator()]);
      this.userForm.get('confirmPassword')?.setValidators([Validators.required]);
      // AJOUT : même raison que pour la branche invitation
      this.userForm.get('password')?.updateValueAndValidity();
      this.userForm.get('confirmPassword')?.updateValueAndValidity();
    }
  }


  passwordMatch(group: FormGroup) {
    const password = group.get('password')?.value;
    const confirm = group.get('confirmPassword')?.value;
    return password === confirm ? null : { mismatch: true };
  }

  async onSubmit(): Promise<void> {
    if (this.userForm.invalid) return;

    // Extraction propre des champs texte
    const userData = this.userForm.getRawValue();

    // Création du FormData pour le serveur
    const formData = new FormData();

    // Ajout des champs texte dans le FormData à partir de userData,
    // En mode création, le fichier avatar est déjà ajouté au userForm suite au patchValue de onFileSelected).
    // En mode edit sans nouveau fichier, avatar vaut ''.On ne l'envoie que si c'est un vrai File, pour ne pas écraser l'avatar existant.
    Object.keys(userData).forEach(key => {
      if (key === 'avatar' && !(userData[key] instanceof File)) return;
      if (userData[key] !== null && userData[key] !== undefined) {
        formData.append(key, userData[key]);
      }
    });


    //Envoi HTTP
    //Si on est en mode edition
    if (this.isEditMode && this.userId) {

      //On met à jour le document user via le service et on déconnecte l'user courant.
      try {
        await this.userService.updateUser(this.userId, formData);//dirtyData);
        // On invalide aussi la session côté serveur. Le profil est déjà modifié : si le serveur ne répond pas,
        // on ignore l'erreur (.catch) pour ne pas afficher un échec, et clearUser() ci-dessous vide quand même le client.
        await this.userService.signout().catch(() => { });
        this.authService.clearUser();
        this.notificationService.success(this.transloco.translate('signup.messages.updated'));
        this.router.navigate(['/']);
      } catch (err: any) {
        // Première fiche d'erreur du validator ({} si l'erreur vient d'un controller)
        const validatorError = Object.values(err?.error?.errors ?? {})[0] as any;
        const key = err?.error?.message ?? validatorError?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('signup.messages.updateError')
        );
      }
      //Si on est pas en mode edition, 2 cas: on crée un user (mode invit) ou un user (mode new)
    } else {
      //Ajoute invitationToken dans les données à transmettre si on est en mode invitation.
      if (this.isInvitationMode && this.invitationToken) {
        formData.append('invitationToken', this.invitationToken);
      }

      // Fuseau horaire du navigateur (ex. 'Europe/Paris', 'America/New_York')
      formData.append('timezone', Intl.DateTimeFormat().resolvedOptions().timeZone);
      formData.append('lang', this.transloco.getActiveLang());

      try {
        const result = await this.userService.createUser(formData);
        await this.authService.setUser(result.user);
        // setUser est appelé après la création, donc on attend le chargement de la langue de l'user connecté.
        const message = await firstValueFrom(
          this.transloco.selectTranslate('messages.created', {}, 'signup')
        );
        this.notificationService.success(message);
        this.router.navigate(['/']);
      } catch (err: any) {
        //Prend le première erreur possible du validator ou {}
        const validatorError = Object.values(err?.error?.errors ?? {})[0] as any;
        //erreur du validator ou controller
        const key = err?.error?.message ?? validatorError?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('signup.messages.createError')
        );
      }
    }
  }

  //Login si user existe en mode invite
  async onInlineLogin(): Promise<void> {
    if (this.loginForm.invalid) return;
    const { password } = this.loginForm.value;
    const email = this.loginForm.getRawValue().email;

    try {
      const user = await this.userService.signin({ email, password });
      await this.authService.setUser(user);
      // setUser est appelé après la connexion, donc on attend le chargement de la langue de l'user connecté.
      const message = await firstValueFrom(
        this.transloco.selectTranslate('messages.connected', {}, 'signup')
      );
      this.notificationService.success(message);
    } catch (err: any) {
      const key = err?.error?.message;
      this.notificationService.error(
        key
          ? this.notificationService.translateError(key)
          : this.transloco.translate('signup.messages.wrongCredentials')
      );
    }
  }

  async onJoinOrganization(): Promise<void> {
    if (!this.invitationToken) return;
    try {
      await this.invitationService.acceptInvitation(this.invitationToken);
      this.notificationService.success(this.transloco.translate('signup.messages.joined'));
      this.router.navigate(['/']);
    } catch (err: any) {
      const key = err?.error?.message;
      this.notificationService.error(
        key
          ? this.notificationService.translateError(key)
          : this.transloco.translate('signup.messages.joinError')
      );
    }
  }

  async delete(): Promise<void> {
    if (confirm(this.transloco.translate('signup.messages.deleteConfirm'))) {
      try {
        await this.userService.deleteUser(this.userId!);
        // Même principe que updateUser, le compte est supprimé : on invalide la session serveur sans bloquer en cas d'erreur
        await this.userService.signout().catch(() => { });
        this.authService.clearUser();
        this.notificationService.success(this.transloco.translate('signup.messages.deleted'));
        this.router.navigate(['/']);
      } catch (err: any) {
        const key = err?.error?.message;
        this.notificationService.error(
          key
            ? this.notificationService.translateError(key)
            : this.transloco.translate('signup.messages.deleteError')
        );
      }
    }
  }

  //Mot de passe en clair
  toggle() {
    this.showPassword = !this.showPassword;
  }


}
