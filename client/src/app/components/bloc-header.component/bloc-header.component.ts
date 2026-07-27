import { Component, input } from '@angular/core';

@Component({
  selector: 'app-bloc-header',
  imports: [],
  templateUrl: './bloc-header.component.html',
  styleUrl: './bloc-header.component.css',
})
export class BlocHeaderComponent {

  image = input<string>('');
  subtitle = input<string>('');
  title = input<string>('');
  content = input<string>('');

}
