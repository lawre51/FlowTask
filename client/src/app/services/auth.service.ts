import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthService {
  currentUser = signal<any | null>(null);

  constructor() {
  const stored = sessionStorage.getItem('user');
  if (stored) this.currentUser.set(JSON.parse(stored));
}

  setUser(user: any) {
    this.currentUser.set(user);
    sessionStorage.setItem('user', JSON.stringify(user));
  }

  clearUser() {
    this.currentUser.set(null);
    sessionStorage.removeItem('user');
  }
}
