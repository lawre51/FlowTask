import { Injectable, signal } from '@angular/core';

export type TaskFilterType =
  | 'all'
  | 'high'
  | 'due-soon'
  | 'to do'
  | 'in progress'
  | 'completed'
  | 'on hold'
  | 'completed-at';

@Injectable({
  providedIn: 'root',
})
export class TaskFilterService {
  activeFilter = signal<TaskFilterType>('all');

  setFilter(filter: string): void {
    this.activeFilter.set(filter as TaskFilterType);
  }

  isDueSoon(dueAt: string | Date | undefined | null, status?: string): boolean {
    if (!dueAt || status === 'completed') return false;
    const dueTime = new Date(dueAt).getTime();
    const now = Date.now();
    const in24Hours = now + 24 * 60 * 60 * 1000;
    return dueTime >= now && dueTime <= in24Hours;
  }

  isCompletedAt(dueAt: string | Date | undefined | null, status?: string): boolean {
    if (!dueAt || status === 'completed') return false;
    const dueTime = new Date(dueAt).getTime();
    const now = Date.now();
    return dueTime < now;
  }
}
