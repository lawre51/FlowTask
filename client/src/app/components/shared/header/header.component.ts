import { Component, computed, inject } from '@angular/core';
import { RouterLink, Router } from "@angular/router";
import { AuthService } from '../../../services/auth.service';
import { environment } from '../../../../environments/environment.development';
import { UserService } from '../../../services/user.service';
// Service Transloco (changer de langue) et conversion d'un flux en signal
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import { SidebarService } from '../../../services/sidebar.service';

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
  user = this.authService.currentUser;



  private transloco = inject(TranslocoService);
  // Langue active sous forme de signal : il se met à jour à chaque changement de langue
  private activeLang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });
  // Langue proposée par le bouton : l'inverse de la langue active (fr → 'en', en → 'fr')
  targetLang = computed(() => this.activeLang() === 'fr' ? 'en' : 'fr');
  // Au clic : on bascule vers l'autre langue
  switchLang() {
    this.transloco.setActiveLang(this.targetLang());
  }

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
