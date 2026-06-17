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
  { path: 'signin', component: SigninFormComponent },
  { path: 'users', component: UserListComponent },
  { path: 'users/new', component: SignupFormComponent },
  { path: 'users/:id', component: SignupFormComponent },
  { path: 'users/:id/edit', component: SignupFormComponent },
  { path: '', redirectTo: '/', pathMatch: 'full' },

  { path: 'kaban', component: DragDropComponent },
  { path: 'project', component: ProjectFormComponent },
  { path: 'project/:id/edit', component: ProjectFormComponent }
];
