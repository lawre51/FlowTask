import { Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-bloc-header',
  standalone:true,
  imports: [TranslocoPipe],
  templateUrl: './bloc-header.component.html',
  styleUrl: './bloc-header.component.css',
})
export class BlocHeaderComponent {

  title= input<string>('');
  subtitle=input<any>('');

}
