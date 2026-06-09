import { Component, ElementRef, viewChild } from '@angular/core';
import { HeaderComponent } from "../shared/header/header.component";
import { User } from '../../models/user.model';

@Component({
  selector: 'app-home',
  imports: [ HeaderComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {

  user: User | null = null;
  message = viewChild<ElementRef>('message');
  CreateProject() {
    if (!this.user ) {
      this.message()!.nativeElement.textContent = "Veuillez vous connecter pour créer un projet.";
    }
  }
}


