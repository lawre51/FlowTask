// src/app/models/organization.model.ts
export interface Organization {
  _id: string;
  name: string;
  createdBy: string;
  myRole?: 'admin' | 'membre'; // ajouté par le backend dans getMyOrganizations
  membersCount?: number; // ajouté par le backend dans getMyOrganizations
  createdAt?: Date;
  updatedAt?: Date;
}

export interface Membership {
  _id: string;
  userId: {
    _id: string;
    firstname: string;
    lastname: string;
    email: string;
    function: string;
    avatar: string;
  };
  orgId: string;
  role: 'admin' | 'membre';
  createdAt?: Date;
}
