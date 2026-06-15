import { Component, ElementRef, inject, signal, viewChild, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from "../shared/header/header.component";
import { Router } from '@angular/router';
import { User } from '../../models/user.model';
import { Project } from '../../models/project.model';
import { AuthService } from '../../services/auth.service';
import { ProjectService } from '../../services/project.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, HeaderComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  private authService = inject(AuthService);
  private projectService = inject(ProjectService);
  private router = inject(Router);

  user = this.authService.currentUser;
  projects = signal<Project[]>([]);
  message = viewChild<ElementRef>('message');

  constructor() {
    effect(() => {
      const currentUser = this.user();
      if (currentUser) {
        this.projectService.getProjectsByUser(currentUser._id).subscribe({
          next: (projects) => this.projects.set(projects),
          error: () => this.projects.set([])
        });
      }
    });
  }
  ngOnInit(): void {}

  createProject() {
    if (!this.user()) {
      this.message()!.nativeElement.textContent = "Veuillez vous connecter pour créer un projet.";
      return;
    }
    this.router.navigate(['/project']);
  }
}


