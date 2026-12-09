import { Organization } from "./organization.model";
export interface Project {
  _id: string;
  name: string;
  //orgId: string | Organization; //orgId peut être l'ID brut (string) OU l'objet peuplé
  orgId: any
  notes: string;
  myRole?: 'manager' | 'contributeur'; // ajouté par le backend dans getMyProjects/getProjectById
  createdAt: Date;
  updatedAt: Date;
}

//ProjectMember.userId est un sous-ensemble minimal, comme côté backend (populate restreint).
export interface ProjectMember {
  _id: string;
  projectId: string;
  userId: {
    _id: string;
    firstname: string;
    lastname: string;
    email: string;
    function: string;
  };
  role: 'manager' | 'contributeur';
  isRemoved: boolean;
  createdAt?: Date;
}
