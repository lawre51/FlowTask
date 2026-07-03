// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { UserListComponent } from './components/user-list/user-list.component';
import { SignupFormComponent } from './components/signup/signup-form.component';
import { DragDropComponent } from './components/drag-drop/drag-drop';
import { HomeComponent } from './components/home/home.component';
import { SigninFormComponent } from './components/signin/signin-form.component';
import { ProjectFormComponent } from './components/project/project-form.component/project-form.component';


export const routes: Routes = [
  { path: '', component: HomeComponent },

  { path: 'users/signin', component: SigninFormComponent },
  { path: 'users/list', component: UserListComponent },
  { path: 'users/signup', component: SignupFormComponent },
  { path: 'users/:id/edit', component: SignupFormComponent },

  { path: 'project', component: ProjectFormComponent },
  { path: 'project/:id/edit', component: ProjectFormComponent },

  { path: 'kanban', component: DragDropComponent },

  {
    path: 'users/forgot-password',
    loadComponent: () => import('./components/forgot-password/forgot-password').then(m => m.ForgotPasswordComponent)
  },
  {
    path: 'change-password/:token',
    loadComponent: () => import('./components/reset-password/reset-password').then(m => m.ChangePasswordComponent)
  }
];




