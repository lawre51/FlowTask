import { User } from './user.model';

export interface ProjectMember {
  user: User;
  role: 'manager' | 'contributor';
}

export interface Project {
  _id: string;
  name: string;
  society: string;
  notes: string;
  assigned: ProjectMember[];
  createdAt: Date;
  updatedAt: Date;
}
