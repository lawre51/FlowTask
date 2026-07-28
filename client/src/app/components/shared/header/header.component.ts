import { Component, inject } from '@angular/core';
import { RouterLink, Router } from "@angular/router";
import { AuthService } from '../../../services/auth.service';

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


  signout() {
    this.authService.clearUser();
    this.route.navigate(['/'])
  }
}
