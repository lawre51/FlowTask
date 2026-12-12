import { Component, computed, inject } from '@angular/core';
import { RouterLink, Router } from "@angular/router";
import { AuthService } from '../../../services/auth.service';
import { environment } from '../../../../environments/environment.development';
import { UserService } from '../../../services/user.service';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import { SidebarService } from '../../../services/sidebar.service';
import { NotificationService } from '../../../services/NotificationService';

@Component({
  selector: 'app-header',
  imports: [RouterLink, TranslocoPipe],
  providers: [provideTranslocoScope('header')],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  private authService = inject(AuthService);
  private userService = inject(UserService);
  private route = inject(Router);
  private sidebarService = inject(SidebarService);
  private notificationService = inject(NotificationService);
  user = this.authService.currentUser;
  private transloco = inject(TranslocoService);

  /************************Gestion des langues*********************/
  // Langue active sous forme de signal : il se met à jour à chaque changement de langue
  private activeLang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });
  // Langue proposée par le bouton : l'inverse de la langue active (fr → 'en', en → 'fr')
  targetLang = computed(() => this.activeLang() === 'fr' ? 'en' : 'fr');

  // Au clic : on bascule vers l'autre langue
  // Empêche deux enregistrements en même temps (double clic rapide)
  private langSaving = false;

  async switchLang() {
    // Un enregistrement est déjà en cours (l51) : on ignore ce clic
    if (this.langSaving) return;

    // Langue demandée par le clic (l'inverse de la langue active)
    const lang = this.targetLang();
    // Utilisateur tel qu'il est AVANT le changement (null si personne n'est connecté)
    const user = this.user();

    // L'écran change tout de suite, sans attendre le serveur
    this.transloco.setActiveLang(lang);

    // Visiteur non connecté : pas de compte où enregistrer, on s'arrête là
    if (!user) return;

    this.langSaving = true;
    try {
      // Enregistre la langue sur le compte en base (PUT /users/:id avec { lang })
      await this.userService.updateUser(user._id, { lang });
      // Met à jour l'utilisateur de l'appli (signal + sessionStorage) : copie de user avec la nouvelle langue
      this.authService.setUser({ ...user, lang });
    } catch (err: any) {
      // Session expirée : l'intercepteur gère déjà le message et la redirection
      if (err?.status === 401) return;
      // Le serveur a refusé : on remet l'ancienne langue à l'écran
      this.transloco.setActiveLang(user.lang);
      // Message du serveur s'il existe, sinon erreur générique
      const key = err?.error?.message ?? 'errors.server.internal';
      this.notificationService.error(this.notificationService.translateError(key));
    } finally {
      // Dans tous les cas (succès ou erreur) : on débloque les clics suivants
      this.langSaving = false;
    }
  }
  /*****************************************************************/


  toggleSidebar() {
    this.sidebarService.toggle();
  }

  avatarUrl = computed(() => {
    const path = this.user()?.avatar;
    return path ? `${environment.apiUrl}/${path}` : null;
  });

  async signout() {
    try {
      // 1. On invalide d'abord la session côté serveur (le cookie est encore envoyé par le navigateur).
      await this.userService.signout();
    } catch (err) {
      // Si le serveur est injoignable ou répond en erreur, on ne bloque pas l'utilisateur :
      // on trace l'erreur et on le déconnecte quand même côté client.
      console.error('Échec de la déconnexion côté serveur', err);
    } finally {
      // 2. Dans tous les cas : on vide l'état du client et on retourne à l'accueil.
      this.authService.clearUser();
      this.route.navigate(['/']);
    }
  }
}
