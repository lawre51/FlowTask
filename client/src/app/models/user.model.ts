// src/app/models/user.model.ts
export interface User {
  _id: string;
  firstname: string;
  lastname: string;
  function: string;
  email: string;
  password?: string;
  confirmPassword?: string;
  invitationToken?: string; // présent uniquement lors d'une inscription via invitation
  createdAt?: Date;
  updatedAt?: Date;
  avatar?: string;
  timezone?: string; // fuseau horaire IANA (ex. 'Europe/Paris'), géré côté serveur. Facultatif dans ce model
  lang: 'fr' | 'en'; // langue de l'utilisateur, enregistrée à l'inscription et utilisée pour les e-mails et l'interface
}
