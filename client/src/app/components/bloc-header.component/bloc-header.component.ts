import { Component, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';

@Component({
  selector: 'app-bloc-header',
  imports: [NgOptimizedImage],
  templateUrl: './bloc-header.component.html',
  styleUrl: './bloc-header.component.css',
})
export class BlocHeaderComponent {

  image = input<string>('');
  subtitle = input<string>('');
  title = input<string>('');
  content = input<string>('');

}
