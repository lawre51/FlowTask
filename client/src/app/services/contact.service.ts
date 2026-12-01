import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ContactService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/contact`;

  async sendMessage(payload: object): Promise<void> {
    await firstValueFrom(
      this.http.post<{ message: string }>(this.apiUrl, payload)
    );
  }
}
