
import { Component, OnDestroy, afterNextRender, inject, signal } from '@angular/core';
import {
  FormBuilder,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';

import {
  TranslocoPipe,
  TranslocoService,
  provideTranslocoScope
} from '@jsverse/transloco';

import { ContactService } from '../../services/contact.service';
import { NotificationService } from '../../services/NotificationService';
import { environment } from '../../../environments/environment';

//Tant que le script de index.html n'est pas chargé, turnstile n'existe pas ;
// c'est pour ça qu'on le déclare avec declare const turnstile: any;
declare const turnstile: any;

@Component({
  selector: 'app-contact',
  imports: [
    TranslocoPipe,
    ReactiveFormsModule
  ],
  providers: [
    provideTranslocoScope('contact')
  ],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact implements OnDestroy {

  private readonly fb = inject(FormBuilder);
  private readonly contactService = inject(ContactService);
  private readonly notificationService = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  // États du formulaire
  isSubmitting = false;

  turnstileToken = signal<string | null>(null);
  private widgetId: string | undefined;

  constructor() {
    afterNextRender(() => this.renderTurnstile());
  }

  private renderTurnstile(): void {
    // turnstile est crée par le script de index.html. au chargement de la page,
    // Après le rendu du composant,
    //    - sa méthode render() renvoie un identifiant (string) pour le widget crée qui sert au reset et remove.
    //    - sa méthode render() crée un widget: un iframe avec la case Cloudflare insérée dans la page
    //    : elle vérifie que le visiteur est un humain et le remet un token qui le prouve.
    // Le 2e argument (l'objet) est la liste de réglages que Cloudflare garde : la sitekey (quel widget) et 3 fonctions qu'il appellera lui-même.
    // Quand la vérification réussit, Cloudflare génère le token et appelle callback(token), qui le range dans le signal : le bouton se dégrise.
    // Si le token expire ou si le widget a une erreur, le signal repasse à null : le bouton se grise.
    this.widgetId = turnstile.render('#turnstile-container', {
      sitekey: environment.turnstileSiteKey,
      callback: (token: string) => this.turnstileToken.set(token),
      'expired-callback': () => this.turnstileToken.set(null),
      'error-callback': () => this.turnstileToken.set(null)
    });
  }

  ngOnDestroy(): void {
    if (this.widgetId) turnstile.remove(this.widgetId);
  }

  // Formulaire réactif
  contactForm = this.fb.group({
    name: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(100)
      ]
    ],

    email: [
      '',
      [
        Validators.required,
        Validators.email
      ]
    ],

    subject: [
      '',
      Validators.required
    ],

    message: [
      '',
      [
        Validators.required,
        Validators.minLength(10),
        Validators.maxLength(3000)
      ]
    ]
  });


  // Soumission du formulaire
  async onSubmit(): Promise<void> {
    if (this.contactForm.invalid || this.isSubmitting) return;

    this.isSubmitting = true;

    try {
      await this.contactService.sendMessage({
        ...this.contactForm.getRawValue(),
        turnstileToken: this.turnstileToken()
      });
      this.notificationService.success(this.transloco.translate('contact.success'));
      this.contactForm.reset();
    } catch (err: any) {
      const validatorError = Object.values(err?.error?.errors ?? {})[0] as any; //Le validateur peut renvoyer plusieurs erreurs
      const key = err?.error?.message ?? validatorError?.message;
      this.notificationService.error(
        key
          ? this.notificationService.translateError(key)
          : this.transloco.translate('contact.error')
      );
    } finally {
      this.turnstileToken.set(null);
      turnstile.reset(this.widgetId);
      this.isSubmitting = false;
    }
  }
}
