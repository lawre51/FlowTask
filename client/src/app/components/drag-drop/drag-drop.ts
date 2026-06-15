import { Component } from '@angular/core';
import { CdkDrag, CdkDropList, CdkDragDrop, CdkDropListGroup, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { HeaderComponent } from "../shared/header/header.component";

@Component({
  selector: 'app-drag-drop',
  imports: [CdkDrag, CdkDropList, CdkDropListGroup, HeaderComponent],
  templateUrl: './drag-drop.html',
  styleUrl: './drag-drop.css',
})
export class DragDropComponent {
  // Les données de la première liste
  listOne : string[]= ['Item 1', 'Item 2', 'Item 3', 'Item 4'];

  // Les données de la deuxième liste
  listTwo : string[]= [];

  listThree: string[] = [];
  listFour: string[] = [];

  // Méthode appelée quand un élément est déposé
  drop(event: CdkDragDrop<string[]>) {
    if (event.previousContainer === event.container) {
      // Déplacement dans la même liste
      moveItemInArray(
        event.container.data,
        event.previousIndex,
        event.currentIndex
      );
    } else {
      // Transfert entre listes différentes
      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );
    }
    const listId = event.container.id
    const listPreviousId = event.previousContainer.id
    const value = event.container.data
    const previousValue = event.previousContainer.data

    if (listId === 'list-one') {
      this.listOne = value
    }
    if (listId === 'list-two') {
      this.listTwo = value
    }
    if (listId === 'list-three') {
      this.listThree = value
    }
    if (listId === 'list-four') {
      this.listFour = value
    }

    if (listPreviousId === 'list-one') {
      this.listOne = previousValue
    }
    if (listPreviousId === 'list-two') {
      this.listTwo = previousValue
    }
    if (listPreviousId === 'list-three') {
      this.listThree = previousValue
    }
    if (listPreviousId === 'list-four') {
      this.listFour = previousValue
    }

    console.log(this.listOne, this.listTwo, this.listThree, this.listFour)

  }
}
