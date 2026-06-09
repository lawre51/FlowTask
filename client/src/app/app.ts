import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DragDropComponent } from './components/drag-drop/drag-drop';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, DragDropComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('dragAndDropApp');
}
