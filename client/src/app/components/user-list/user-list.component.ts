import { AuthService } from './../../services/auth.service';
// src/app/components/user-list/user-list.component.ts
import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { UserService } from '../../services/user.service';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './user-list.component.html',
  styleUrl: './user-list.component.css',
})
export class UserListComponent implements OnInit {

  private userService = inject(UserService);
  private AuthService = inject(AuthService)

  users: User[] = [];
  selectedUser = signal<User | null>(null);
  isAuthorized = signal<boolean>(false);
  user = this.AuthService.currentUser;

  viewUser(user: User): void {
    this.selectedUser.set(user);
  }

  closeModal(): void {
    this.selectedUser.set(null);
  }

  ngOnInit(): void {
    if (this.user()) {
      this.isAuthorized.set(true);
      this.loadUsers();
    }

  }

  loadUsers(): void {
    this.userService.getUsers().subscribe({
      next: (data) => this.users = data,
      error: (err) => console.error('Erreur:', err)
    });
  }

  deleteUser(id: string): void {
    if (confirm('Supprimer cet utilisateur ?')) {
      this.userService.deleteUser(id).subscribe({
        next: () => this.loadUsers(),
        error: (err) => console.error('Erreur:', err)
      });
    }
  }
}
