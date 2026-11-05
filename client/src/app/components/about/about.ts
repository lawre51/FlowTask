import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, provideTranslocoScope } from '@jsverse/transloco';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [RouterLink, TranslocoPipe],
  providers: [provideTranslocoScope('about')],
  templateUrl: './about.html',
  styleUrl: './about.css',
})
export class AboutComponent {}
