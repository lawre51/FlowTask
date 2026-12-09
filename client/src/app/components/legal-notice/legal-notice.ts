import { Component } from '@angular/core';
import { TranslocoPipe, provideTranslocoScope } from '@jsverse/transloco';

@Component({
  selector: 'app-legal-notice',
  standalone: true,
  imports: [TranslocoPipe],
  providers:[provideTranslocoScope('legal')],
  templateUrl: './legal-notice.html',
  styleUrl: './legal-notice.css'
})
export class LegalNoticeComponent {

}
