import { Component, ElementRef } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FullCalendarModule, CalendarOptions } from "@fullcalendar/angular";
import themePlugin from "@fullcalendar/angular/themes/monarch";

import dayGridPlugin from "@fullcalendar/angular/daygrid";
import timeGridPlugin from "@fullcalendar/angular/timegrid";
import multiMonthPlugin from "@fullcalendar/angular/multimonth";

@Component({
  selector: "app-calendar",
  standalone: true,
  imports: [CommonModule, FullCalendarModule],
  templateUrl: "./calendar.html",
  styleUrls: ["./calendar.css"],
})
export class CalendarComponent {


  calendarOptions: CalendarOptions = {
    initialView: "dayGridMonth",
    plugins: [themePlugin, dayGridPlugin, timeGridPlugin, multiMonthPlugin],
    headerToolbar: {
      left: "prev,next today",
      center: "title",
      right: "multiMonthYear,dayGridMonth,timeGridWeek,timeGridDay",
    },
    locale: "fr",
  };
}
