// src/app/app.routes.ts
import { Routes } from '@angular/router';
import { OrganizationListComponent } from './components/organization-list/organization-list.component';
import { OrganizationMembersComponent } from './components/organization-members/organization-members.component';
import { SignupFormComponent } from './components/signup/signup-form.component';
import { KanbanComponent } from './components/kanban/kanban';
import { HomeComponent } from './components/home/home.component';
import { SigninFormComponent } from './components/signin/signin-form.component';
import { ProjectFormComponent } from './components/project/project-form.component/project-form.component';
import { authGuard } from './guards/auth.guard';
import { ProjectListComponent } from './components/project/project-list.component/project-list.component';
import { TasksAssignedByManagerComponent } from './components/tasks-assigned-by-manager/tasks-assigned-by-manager';
import { CalendarComponent } from './components/calendar/calendar';
import { MessageForm } from './components/message/message-form';
import { MessagesListComponent } from './components/message/messages-list';
//import { AboutComponent } from './components/about/about';
import { TasksScheduled } from './components/tasks-scheduled/tasks-scheduled';
import { NotFoundComponent } from './components/not-found/not-found';
import { MaintenanceComponent } from './components/maintenance/maintenance';
import { LegalNoticeComponent } from './components/legal-notice/legal-notice';
import { Contact } from './components/contact/contact';


export const routes: Routes = [
  { path: '', component: HomeComponent },

  { path: 'users/signin', component: SigninFormComponent },
  { path: 'users/signup', component: SignupFormComponent },
  { path: 'users/:id/edit', component: SignupFormComponent },
  { path: 'users/accept-invitation/:token', component: SignupFormComponent },

  { path: 'organizations/mine', canActivate: [authGuard], component: OrganizationListComponent },
  { path: 'organizations/:orgId/members', canActivate: [authGuard], component: OrganizationMembersComponent },

  { path: 'project', component: ProjectFormComponent },
  { path: 'project/:id/edit', canActivate: [authGuard], component: ProjectFormComponent },

  { path: 'project_list', component: ProjectListComponent },

  { path: 'message', canActivate: [authGuard], component: MessageForm },
  { path: 'message/:id/edit', canActivate: [authGuard], component: MessageForm },

  { path: 'kanban/:projectId', canActivate: [authGuard], component: KanbanComponent },
  { path: 'tasks-assigned-by-manager/:projectId', canActivate: [authGuard], component: TasksAssignedByManagerComponent },
  { path: 'tasks-scheduled/:projectId', canActivate: [authGuard], component: TasksScheduled },

  { path: 'calendar/:projectId', component: CalendarComponent },

  {
    path: 'users/forgot-password',
    loadComponent: () => import('./components/forgot-password/forgot-password').then(m => m.ForgotPasswordComponent)
  },
  {
    path: 'change-password/:token',
    loadComponent: () => import('./components/reset-password/reset-password').then(m => m.ChangePasswordComponent)
  },

  { path: 'messages', component: MessagesListComponent },
  {
    path: 'faq',
    loadComponent: () => import('./components/faq/faq').then(m => m.FaqComponent),
  },

  {path: 'contact', component: Contact},
  {path: '404', component: NotFoundComponent },
  {path: 'maintenance', component: MaintenanceComponent },
  {path: 'legal-notice', component: LegalNoticeComponent },
];
