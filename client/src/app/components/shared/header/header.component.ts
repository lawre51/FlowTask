import { Component, computed, inject } from '@angular/core';
import { RouterLink, Router } from "@angular/router";
import { AuthService } from '../../../services/auth.service';
import { environment } from '../../../../environments/environment.development';
import { UserService } from '../../../services/user.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  private authService = inject(AuthService);
  private userService = inject(UserService);
  private route = inject(Router);
  user = this.authService.currentUser;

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
