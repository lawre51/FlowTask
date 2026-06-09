// src/app/models/user.model.ts
export interface User {
  _id?: string;
  firstname: string;
  lastname: string;
  function: string;
  service: string;
  role: 'admin' | 'manager' | 'user' | 'viewer';
  email: string;
  password?: string;
  confirmPassword?: string;
  createdAt?: Date;
  updatedAt?: Date;
}
