import { Component, inject, computed, OnInit, Input, AfterViewInit, OnDestroy } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { FullCalendarModule, CalendarOptions, EventInput } from "@fullcalendar/angular";
import themePlugin from "@fullcalendar/angular/themes/monarch";
import { TaskService } from "../../services/task.service";
import { BlocHeaderMainComponent } from "../bloc-header-main.component/bloc-header-main.component";

import dayGridPlugin from "@fullcalendar/angular/daygrid";
import timeGridPlugin from "@fullcalendar/angular/timegrid";
import multiMonthPlugin from "@fullcalendar/angular/multimonth";
import interactionPlugin from "@fullcalendar/angular/interaction";
import { TaskCreateModalComponent } from '../tasks/task-create-modal/task-create-modal';
import { Task } from "../../models/task.model";
import { Dialog } from '@angular/cdk/dialog';
import { TranslocoPipe, TranslocoService, provideTranslocoScope } from '@jsverse/transloco';
import { toSignal } from '@angular/core/rxjs-interop';
import { TaskFilterService } from "../../services/task-filter.service";


@Component({
  selector: "app-calendar",
  standalone: true,
  imports: [CommonModule, FullCalendarModule, RouterLink, BlocHeaderMainComponent, TranslocoPipe],
  providers: [provideTranslocoScope('calendar')],
  templateUrl: "./calendar.html",
  styleUrls: ["./calendar.css"],
})
export class CalendarComponent implements OnInit, AfterViewInit, OnDestroy {
  private taskService = inject(TaskService);
  private route = inject(ActivatedRoute);
  public filterService = inject(TaskFilterService);
  private observer!: MutationObserver;

  private dialog = inject(Dialog);

  private transloco = inject(TranslocoService);
  // Langue active en signal : les calculs qui la lisent se refont quand on change de langue
  private lang = toSignal(this.transloco.langChanges$, { initialValue: this.transloco.getActiveLang() });


  // Angular injecte directement le paramètre :id de l'URL ici dès l'initialisation
  @Input() projectId!: string;

  ngOnInit(): void {
    this.projectId = this.route.snapshot.paramMap.get('projectId')!;//non null.

    if (this.projectId) {
      this.taskService.getTasksByProject(this.projectId);
    }
  }

  ngAfterViewInit(): void {
    this.observer = new MutationObserver(() => {
      const popover = document.querySelector(
        '.my-calendar-popover'
      ) as HTMLElement | null;

      if (popover) {
        popover.style.top = '125%';
        popover.style.left = '17%';
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  // Helper pour retourner la couleur selon le status
  private getTaskColor(status: string): { bg: string; border: string; text: string } {
    switch (status) {
      case 'to do':
        return { bg: '#ffc107', border: '#d39e00', text: '#d39e00' }; // Jaune
      case 'in progress':
        return { bg: '#ff4800', border: '#ff4800', text: '#ff4800' }; // Orange
      case 'completed':
        return { bg: '#28a745', border: '#1e7e34', text: '#1e7e34' }; // Vert
      case 'on hold':
        return { bg: '#aa35dc', border: '#aa35dc', text: '#aa35dc' }; // Rouge
      default:
        return { bg: '#6c757d', border: '#545b62', text: '#545b62' }; // Gris
    }
  }

  // 1. Découpage propre des dates YYYY-MM-DD
  events = computed<EventInput[]>(() => {
    this.lang(); // relance le calcul au changement de langue
    const tasks = this.taskService.myTasks() ?? [];

    return tasks.map((task) => {
      const colors = this.getTaskColor(task.status);

      return {
        id: task._id,
        title: task.name || this.transloco.translate('common.untitled'),
        status: task.status,
        priority: task.priority,
        start: task.startAt,
        end: task.dueAt,
        allDay: false,

        // Attributs natifs de FullCalendar pour la couleur :
        backgroundColor: colors.bg,
        borderColor: colors.border,
        textColor: colors.text,

        // Propriétés custom transmises au template HTML
        extendedProps: {
          bgColor: colors.bg,
          borderColor: colors.border,
          textColor: colors.text,
          task: task //On transmet la tâche complète
        }
      };
    });
  });

  // 2. Options réactives via computed()
  calendarOptions = computed<CalendarOptions>(() => ({
    initialView: "dayGridMonth",
    plugins: [themePlugin, dayGridPlugin, timeGridPlugin, multiMonthPlugin, interactionPlugin],
    headerToolbar: {
      left: "prev,next today",
      center: "title",
      right: "multiMonthYear,dayGridMonth,timeGridDay",//timeGridWeek,
    },
    locale: this.lang(),
    editable: true,
    popoverClass: 'my-calendar-popover',
    events: this.events(), // Liaison réactive du signal: tasks[]
    eventDrop: (info) => this.onEventDrop(info),
    eventResize: (info) => this.onEventDrop(info),
  }));

  onEventDrop = (info: any) => {
    this.taskService
      .updateTask(info.event.id, {
        startAt: info.event.start.toISOString(),
        dueAt: info.event.end.toISOString(),
      })
      .catch(() => {
        info.revert();
      });
  };

  editItem(task: Task) {
    // Ouvre la même modale, en mode édition (taskId fourni via DIALOG_DATA)
    if (!this.projectId) return;
    console.log('RESULT', task)
    this.dialog.open(TaskCreateModalComponent, {
      data: { projectId: this.projectId, taskId: task._id }
    });
  }
}
