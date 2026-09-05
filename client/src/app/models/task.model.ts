// models/task.model.ts

export type TaskPriority = 'high' | 'medium' | 'low';

export type TaskStatus = 'to do' | 'in progress' | 'completed' | 'on hold';

export type TaskType =
  | 'tâche'
  | 'bug'
  | 'amélioration'
  | 'depoiement'
  | 'relance'
  | 'facturation'
  | 'suivi commande';

// Reflète le populate('assigned', 'firstName lastName email') du back :
// jamais un id brut une fois la tâche renvoyée par l'API.
export interface TaskUserRef {
  userId: string;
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
  dependencies: string[];
  createdAt: string;
  updatedAt: string;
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
  dependencies?: string[];
}
