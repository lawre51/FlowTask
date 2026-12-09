// src/app/services/notification.service.ts
import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoService } from '@jsverse/transloco';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private snackBar = inject(MatSnackBar);
  private transloco = inject(TranslocoService);


  success(message: string): void {
    this.snackBar.open(message, this.transloco.translate('common.close'), {
      duration: 3000,
      panelClass: ['snackbar-success'],
      horizontalPosition: 'center',
      verticalPosition: 'bottom'
    });
  }

  error(message: string): void {
    this.snackBar.open(message, this.transloco.translate('common.close'), {
      duration: 4000,
      panelClass: ['snackbar-error'],
      horizontalPosition: 'center',
      verticalPosition: 'bottom'
    });
  }

    /**
   * Traduit une clé d'erreur envoyée par le serveur.
   * - key    : la clé reçue, ex. 'errors.guards.notManager'
   * - params : les valeurs variables si le serveur en envoie, ex. { minutes: 15 }
   * Retourne la phrase dans la langue active (fr ou en).
   * Si la clé n'existe pas dans le JSON, Transloco renvoie la clé elle-même :
   */
  translateError(key: string, params?: Record<string, unknown>): string {
    return this.transloco.translate(key, params);
  }
}
