import { Project } from '../../models/project.model';
import { Component, inject, input } from '@angular/core';
import { Task } from '../../models/task.model';

@Component({
  selector: 'app-bloc-header',
  standalone:true,
  imports: [],
  templateUrl: './bloc-header.component.html',
  styleUrl: './bloc-header.component.css',
})
export class BlocHeaderComponent {

  title= input<string>('');
  subtitle=input<any>('');
  //items = input<Task[] | Project[] | undefined>([]);

}
