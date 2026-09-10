import { Component, inject, computed, OnInit, Input } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { FullCalendarModule, CalendarOptions, EventInput } from "@fullcalendar/angular";
import themePlugin from "@fullcalendar/angular/themes/monarch";
import { TaskService } from "../../services/task.service";
import {BlocHeaderMainComponent} from "../bloc-header-main.component/bloc-header-main.component";

import dayGridPlugin from "@fullcalendar/angular/daygrid";
import timeGridPlugin from "@fullcalendar/angular/timegrid";
import multiMonthPlugin from "@fullcalendar/angular/multimonth";
import interactionPlugin from "@fullcalendar/angular/interaction";

@Component({
  selector: "app-calendar",
  standalone: true,
  imports: [CommonModule, FullCalendarModule, RouterLink, BlocHeaderMainComponent],
  templateUrl: "./calendar.html",
  styleUrls: ["./calendar.css"],
})
export class CalendarComponent implements OnInit {
  private taskService = inject(TaskService);
  private route = inject(ActivatedRoute);

  // Angular injecte directement le paramètre :id de l'URL ici dès l'initialisation
  @Input() projectId!: string;

  ngOnInit(): void {
    this.projectId = this.route.snapshot.paramMap.get('projectId')!;//non null.

    if (this.projectId) {
      this.taskService.getTasksByProject(this.projectId);
    }
  }

  // Helper pour retourner la couleur selon le status
  private getTaskColor(status: string): { bg: string; border: string; text: string } {
    switch (status) {
      case 'to do':
        return { bg: '#ffc107', border: '#d39e00', text: '#ffffff' }; // Jaune
        case 'in progress':
        return { bg: '#ff4800', border: '#ff4800', text: '#ffffff' }; // Orange
      case 'completed':
        return { bg: '#28a745', border: '#1e7e34', text: '#ffffff' }; // Vert
      case 'on hold':
        return { bg: '#aa35dc', border: '#aa35dc', text: '#ffffff' }; // Rouge
      default:
        return { bg: '#6c757d', border: '#545b62', text: '#ffffff' }; // Gris
    }
  }

  // 1. Découpage propre des dates YYYY-MM-DD
  events = computed<EventInput[]>(() => {
    const tasks = this.taskService.myTasks() ?? [];

    return tasks.map((task) => {
      const colors = this.getTaskColor(task.status);

      return {
        id: task._id,
        title: task.name || "Sans titre",
        status: task.status,
        start: task.startAt/*startDate.toISOString().split('T')[0], // Format YYYY-MM-DD*/,
        end: task.dueAt/*endDate.toISOString().split('T')[0]*/,
        allDay: false,

        // Attributs natifs de FullCalendar pour la couleur :
        backgroundColor: colors.bg,
        borderColor: colors.border,
        textColor: colors.text,

        // Propriétés custom transmises au template HTML
        extendedProps: {
          bgColor: colors.bg,
          borderColor: colors.border,
          textColor: colors.text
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
      right: "multiMonthYear,dayGridMonth,timeGridWeek,timeGridDay",
    },
    locale: "fr",
    editable: true,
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
}
