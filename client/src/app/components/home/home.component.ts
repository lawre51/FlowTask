import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { HeaderComponent } from "../shared/header/header.component";
import { User } from '../../models/user.model';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-home',
  imports: [ HeaderComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {

  private authService = inject(AuthService);
  user= this.authService.currentUser;
  message = viewChild<ElementRef>('message');

  CreateProject() {
    if (!this.user() ) {
      this.message()!.nativeElement.textContent = "Veuillez vous connecter pour créer un projet.";
    }
  }
}


