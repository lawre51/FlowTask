// models/task.model.ts

export type TaskPriority = 'high' | 'medium' | 'low';

export type TaskStatus = 'to do' | 'in progress' | 'completed' | 'on hold' |'scheduled';

// Situation de l'assigné d'une tâche, renvoyée uniquement par la vue manager. null = assigné actif (tâche non orpheline).
export type AssigneeSituation = 'deleted' | 'revoked' | 'removed' | null;

export type TaskType =
  | 'tâche'
  | 'code'
  | 'test'
  | 'bug'
  | 'amélioration'
  | 'depoiement'
  | 'devis'
  | 'relance'
  | 'facturation'
  | 'suivi commande'
  | 'commande'
  | 'étude technique'
  | 'maintenance prédictive'
  | 'maintenance préventive'
  | 'maintenance curative'

// Reflète le populate('assigned', 'firstName lastName email') du back :
// jamais un id brut une fois la tâche renvoyée par l'API.
export interface TaskUserRef {
  //userId: string;
  _id: string;
  firstname: string;
  lastname: string;
  email: string;
}

export interface Task {
  _id: string;
  name: string;
  type: TaskType;
  priority: TaskPriority;
  status: TaskStatus;
  assigned: TaskUserRef[];
  project: string;
  order: number;
  createdBy: TaskUserRef;
  completedAt: string | null;
  startAt: string;
  dueAt: string;
  duration?: number;
  progress: number;
  approvedBy: TaskUserRef | null;
  approvedAt: string | null;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  recurrence?: { frequency: string; endDate: string } | null;
  recurrenceParentId?: string;
  assigneeSituation?: AssigneeSituation; // absent hors vue manager
}

// Payload d'envoi pour createTask : status absent (forcé côté back à 'to do'),
// assigned optionnel (le back l'infère si non fourni), les refs user sont
// des id string à l'envoi, pas des objets populés.
export interface CreateTaskPayload {
  name: string;
  type: TaskType;
  priority: TaskPriority;
  assigned?: string;
  startAt: string;
  dueAt: string;
  duration?: number;
  notes?: string;
  recurrence?: { frequency: string; endDate: string } | null;
}
