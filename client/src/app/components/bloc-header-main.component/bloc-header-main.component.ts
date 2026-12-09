import { Component, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { TranslocoPipe, provideTranslocoScope } from '@jsverse/transloco';


@Component({
  selector: 'app-bloc-header-main',
  imports: [NgOptimizedImage, TranslocoPipe],
  providers: [provideTranslocoScope('blocHeaderMain')],
  templateUrl: './bloc-header-main.component.html',
  styleUrl: './bloc-header-main.component.css',
})
export class BlocHeaderMainComponent {

  image = input<string>('');
  subtitle = input<string>('');
  title = input<string>('');
  content = input<string>('');

}
