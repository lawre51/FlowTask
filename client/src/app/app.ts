import { Component, AfterViewInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './components/shared/header/header.component';
import { SidebarComponent } from './components/shared/sidebar/sidebar.component';
import { FooterComponent } from './components/shared/footer/footer.component';
import { ActivityService } from './services/activity.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, HeaderComponent, SidebarComponent, FooterComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements AfterViewInit, OnDestroy {
  //On crée une instance du service afin d'executer son constructeur qui permet le calcul du signal effect()
  //private activity = inject(ActivityService);

  @ViewChild('headerMenu', { read: ElementRef })
  headerMenu!: ElementRef;

  private observer!: ResizeObserver;

  ngAfterViewInit(): void {
    const header = this.headerMenu.nativeElement;

    const updateHeight = () => {
      const menu = header.querySelector('.menu');
      const height = menu.getBoundingClientRect().height;

      //Ajoute une variable CSS à <html> avec sa valeur qui sera lue par .menu
      document.documentElement.style.setProperty(
        '--header-height',
        `${height}px`
      );

    };

    /*
    ResizeObserver est une API JavaScript qui permet de surveiller les changements de dimensions d'un élément HTML.
    Son constructeur attend une fonction à exécuter lorsqu'un changement de dimensions est détecté.
    */
    this.observer = new ResizeObserver(updateHeight);
    this.observer.observe(header.querySelector('.menu'));

    updateHeight(); //Premier appel après l'initialisation

  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

}

