import { Injectable, signal,inject } from '@angular/core';
import { User } from '../models/user.model';
import { TaskService } from './task.service';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private taskService = inject(TaskService);

  currentUser = signal<User | null>(null);

  constructor() {
  this.taskService.resetOnLogout();// reset AVANT le nouveau user
  const stored = sessionStorage.getItem('user');
  if (stored) this.currentUser.set(JSON.parse(stored));
}

  setUser(user: User) {
    this.currentUser.set(user);
    sessionStorage.setItem('user', JSON.stringify(user));
  }

  clearUser() {
    this.taskService.resetOnLogout();
    this.currentUser.set(null);
    sessionStorage.removeItem('user');
  }
}
