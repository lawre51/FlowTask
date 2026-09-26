import { Component, computed, inject } from '@angular/core';
import { RouterLink, Router } from "@angular/router";
import { AuthService } from '../../../services/auth.service';
import { environment } from '../../../../environments/environment.development';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  private authService = inject(AuthService);
  private route = inject(Router);
  user = this.authService.currentUser;

  avatarUrl = computed(() => {
    const path = this.user()?.avatar;
    return path ? `${environment.apiUrl}/${path}` : null;
  });

  signout() {
    this.authService.clearUser();
    this.route.navigate(['/'])
  }
}
