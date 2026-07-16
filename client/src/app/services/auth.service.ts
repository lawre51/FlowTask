import { Injectable, signal } from '@angular/core';
import { User } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  currentUser = signal<User | null>(null);

  constructor() {
  const stored = sessionStorage.getItem('user');
  if (stored) this.currentUser.set(JSON.parse(stored));
}

  setUser(user: User) {
    this.currentUser.set(user);
    sessionStorage.setItem('user', JSON.stringify(user));
  }

  clearUser() {
    this.currentUser.set(null);
    sessionStorage.removeItem('user');
  }
}
