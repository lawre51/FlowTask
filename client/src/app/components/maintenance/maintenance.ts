
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, provideTranslocoScope } from '@jsverse/transloco';


@Component({
  selector: 'app-maintenance',
  standalone: true,
  imports: [RouterLink, TranslocoPipe],
  providers:[provideTranslocoScope('maintenance')],
  templateUrl: './maintenance.html',
  styleUrl: './maintenance.css'
})
export class MaintenanceComponent {}
