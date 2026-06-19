import { User } from './../../models/user.model';
import { Component, ElementRef, inject, signal, viewChild, OnInit, effect, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from "../shared/header/header.component";
import { Router } from '@angular/router';
import { Project } from '../../models/project.model';
import { AuthService } from '../../services/auth.service';
import { ProjectService } from '../../services/project.service';
import { SidebarComponent } from '../shared/sidebar/sidebar.component';
import { FooterComponent } from '../shared/footer/footer.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, HeaderComponent, SidebarComponent, FooterComponent],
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
  refresh = signal(0);
  selectedProject = signal<Project | null>(null);
  selectedIndex = signal<number>(0);

  /****On filtre les projets dont le user connecté est manager dans le projet */
  managerProjectIds = computed(() => {
    const currentUser = this.user();
    if (!currentUser) return [];
    return this.projects()
      .filter(project => {
        const member = project.assigned.find(m => m.user._id === currentUser._id);
        return member?.role === 'manager';
      })
      .map(p => p._id);
  });


  constructor() {
    effect(() => {
      //2 conditions de déclenchement: un user se connecte ou un projet est crée
      this.refresh();
      const currentUser = this.user();
      if (currentUser) {
        this.projectService.getProjectsByUser(currentUser._id).subscribe({
          next: (projects) => {
            this.projects.set(projects);
          },
          error: () => this.projects.set([])
        });
      } else {
        this.projects.set([]);
      }
    })
  };

  ngOnInit(): void {
    /***On rafraîchie la liste des projets après la création d'un new project */
    if (history.state?.refresh) {
      this.refresh.set(this.refresh() + 1);
    }
  }

  createProject() {
    if (!this.user()) {
      this.message()!.nativeElement.textContent = "Veuillez vous connecter pour créer un projet.";
      return;
    }
    this.router.navigate(['/project']);
  }

  deleteProject(id: string): void {
    this.projectService.deleteProject(id).subscribe({
      next: () => this.projects.set(this.projects().filter(p => p._id !== id)),
      error: (err) => console.error(err)
    });
  }

  editProject(id: string): void {
    this.router.navigate(['/project', id, 'edit']);
  }

  viewProject(id: string): void {
    const index = this.projects().findIndex(p => p._id === id);
    this.selectedIndex.set(index);
    this.selectedProject.set(this.projects()[index]);
  }

  closeModal(): void {
    this.selectedProject.set(null);
  }

  nextProject(): void {
  const next = this.selectedIndex() + 1;
  if (next < this.projects().length) {
    this.selectedIndex.set(next);
    this.selectedProject.set(this.projects()[next]);
  }
}

prevProject(): void {
  const prev = this.selectedIndex() - 1;
  if (prev >= 0) {
    this.selectedIndex.set(prev);
    this.selectedProject.set(this.projects()[prev]);
  }
}

}


