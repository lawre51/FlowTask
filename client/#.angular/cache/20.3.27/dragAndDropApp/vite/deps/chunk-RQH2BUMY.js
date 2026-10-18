import {
  DayGridLayout
} from "./chunk-WASIKQHB.js";
import {
  TableDateProfileGenerator
} from "./chunk-4KW52UMB.js";
import {
  BaseComponent,
  DayTableSlicer,
  NowTimer,
  buildDateRowConfigs,
  buildDayTableModel,
  createDayHeaderFormatter,
  memoize
} from "./chunk-EUK7ARAP.js";
import {
  u
} from "./chunk-GOSSR2CB.js";

// node_modules/fullcalendar/chunks/d7bcc98b.js
var DayGridView = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.buildDayTableModel = memoize(buildDayTableModel);
    this.buildDateRowConfigs = memoize(buildDateRowConfigs);
    this.createDayHeaderFormatter = memoize(createDayHeaderFormatter);
    this.slicer = new DayTableSlicer();
  }
  render() {
    const { props, context } = this;
    const { dateProfile } = props;
    const { options, dateEnv } = context;
    const dayTableModel = this.buildDayTableModel(dateProfile, context.dateProfileGenerator, dateEnv);
    const datesRepDistinctDays = dayTableModel.rowCount === 1;
    const dayHeaderFormat = this.createDayHeaderFormatter(context.options.dayHeaderFormat, datesRepDistinctDays, dayTableModel.colCount);
    const slicedProps = this.slicer.sliceProps(props, dateProfile, options.nextDayThreshold, context, dayTableModel);
    return u(NowTimer, { unit: "day", children: (nowDate, todayRange) => {
      const headerTiers = this.buildDateRowConfigs(dayTableModel.headerDates, datesRepDistinctDays, dateProfile, todayRange, dayHeaderFormat, context);
      return u(DayGridLayout, {
        labelId: props.labelId,
        labelStr: props.labelStr,
        dateProfile,
        todayRange,
        cellRows: dayTableModel.cellRows,
        forPrint: props.forPrint,
        className: props.className,
        // header content
        headerTiers,
        // body content
        fgEventSegs: slicedProps.fgEventSegs,
        bgEventSegs: slicedProps.bgEventSegs,
        businessHourSegs: slicedProps.businessHourSegs,
        dateSelectionSegs: slicedProps.dateSelectionSegs,
        eventDrag: slicedProps.eventDrag,
        eventResize: slicedProps.eventResize,
        eventSelection: slicedProps.eventSelection
      });
    } });
  }
};
var dayGridPlugin = {
  name: "daygrid",
  initialView: "dayGridMonth",
  views: {
    dayGrid: {
      component: DayGridView,
      dateProfileGeneratorClass: TableDateProfileGenerator
    },
    dayGridDay: {
      type: "dayGrid",
      duration: { days: 1 }
    },
    dayGridWeek: {
      type: "dayGrid",
      duration: { weeks: 1 }
    },
    dayGridMonth: {
      type: "dayGrid",
      duration: { months: 1 },
      fixedWeekCount: true
    },
    dayGridYear: {
      type: "dayGrid",
      duration: { years: 1 }
    }
  }
};

export {
  dayGridPlugin
};
//# sourceMappingURL=chunk-RQH2BUMY.js.map
