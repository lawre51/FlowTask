import "./chunk-KSTBJIF3.js";
import "./chunk-WASIKQHB.js";
import {
  BaseComponent,
  ContentContainer,
  DateProfileGenerator,
  DelayedRunner,
  NowTimerRunner,
  PureComponent,
  RenderId,
  ViewContextType,
  bn,
  buildViewContext,
  flushSyncWithSizeBatching,
  generateClassName,
  getIsHeightAuto,
  isMergedPropsEqual,
  memoize,
  memoizeObjArg,
  mergeCalendarOptions,
  mergeViewOptionsMap,
  nn,
  pn
} from "./chunk-EUK7ARAP.js";
import {
  Interaction,
  interactionSettingsStore,
  parseInteractionSettings,
  reduceEventStore,
  rezoneEventStoreDates
} from "./chunk-PDETLGH3.js";
import {
  BASE_OPTION_DEFAULTS,
  BASE_OPTION_REFINERS,
  CALENDAR_LISTENER_REFINERS,
  CALENDAR_ONLY_OPTION_REFINERS,
  COMPLEX_OPTION_COMPARATORS,
  DateEnv,
  EVENT_UI_REFINERS,
  Emitter,
  EventImpl,
  EventSourceImpl,
  VIEW_ONLY_OPTION_REFINERS,
  addDays,
  applyStyleProp,
  arrayToHash,
  buildEventApis,
  buildRangeApiWithTimeZone,
  classNames,
  computeViewBorderless,
  createDuration,
  createEmptyEventStore,
  createEventUi,
  createFormatter,
  diffWholeDays,
  eventApiToStore,
  eventTupleToStore,
  filterHash,
  formatWithOrdinals,
  getElEventRange,
  greatestDurationDenominator,
  guid,
  hashValuesToArray,
  identity,
  intersectRanges,
  isArraysEqual,
  isPropsEqualShallow,
  joinDateTimeFormatParts,
  listenBySelector,
  listenToHoverBySelector,
  mapHash,
  parseDateSpan,
  parseEvent,
  parseEvents,
  rangeContainsMarker,
  refineProps,
  sliceEventStore,
  startOfDay,
  subtractDurations,
  triggerDateSelect,
  triggerDateUnselect,
  warn
} from "./chunk-3WFAPTZZ.js";
import {
  C,
  S,
  k,
  u
} from "./chunk-GOSSR2CB.js";
import {
  joinClassNames
} from "./chunk-3AK7CWDL.js";
import {
  CommonModule,
  NgForOf,
  NgTemplateOutlet
} from "./chunk-GZ2HTX6M.js";
import "./chunk-JRX4MMIO.js";
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ContentChild,
  ElementRef,
  Input,
  NgModule,
  ViewChild,
  ViewEncapsulation,
  setClassMetadata,
  ɵɵNgOnChangesFeature,
  ɵɵadvance,
  ɵɵcontentQuery,
  ɵɵdefineComponent,
  ɵɵdefineNgModule,
  ɵɵdirectiveInject,
  ɵɵelement,
  ɵɵelementContainer,
  ɵɵelementEnd,
  ɵɵelementStart,
  ɵɵloadQuery,
  ɵɵprojection,
  ɵɵprojectionDef,
  ɵɵproperty,
  ɵɵpureFunction1,
  ɵɵqueryRefresh,
  ɵɵtemplate,
  ɵɵviewQuery
} from "./chunk-2ISSJSEH.js";
import {
  ɵɵdefineInjector
} from "./chunk-CELFDIGS.js";
import "./chunk-NGWI62ZP.js";
import "./chunk-LQKJR2HS.js";
import "./chunk-73FCWE6J.js";
import {
  __spreadProps,
  __spreadValues
} from "./chunk-WDMUDEB6.js";

// node_modules/fullcalendar/chunks/71d3d952.js
var globalLocales = [];
var MINIMAL_RAW_EN_LOCALE = {
  code: "en",
  week: {
    dow: 0,
    // Sunday is the first day of the week
    doy: 4
    // 4 days need to be within the year to be considered the first week
  },
  direction: "ltr",
  // TODO: make a real type for this
  todayText: "Today",
  prevText: "Prev",
  nextText: "Next",
  prevYearText: "Prev year",
  nextYearText: "Next year",
  yearText: "Year",
  monthText: "Month",
  weekTextLong: "Week",
  dayText: "Day",
  listText: "List",
  closeHint: "Close",
  eventsHint: "Events",
  allDayText: "All-day",
  timedText: "Timed",
  moreLinkText: "more",
  noEventsText: "No events to display"
};
var RAW_EN_LOCALE = __spreadProps(__spreadValues({}, MINIMAL_RAW_EN_LOCALE), {
  // if a locale doesn't define this, fall back to weekTextLong, don't use EN
  weekTextShort: "W",
  todayHint: (unitText, unit) => {
    return unit === "day" ? "Today" : `This ${unitText}`;
  },
  prevHint: "Previous $0",
  nextHint: "Next $0",
  viewHint: "$0 view",
  viewChangeHint: "Change view",
  navLinkHint: "Go to $0",
  moreLinkHint(eventCnt) {
    return `Show ${eventCnt} more event${eventCnt === 1 ? "" : "s"}`;
  }
});
function organizeRawLocales(explicitRawLocales) {
  let defaultCode = explicitRawLocales.length > 0 ? explicitRawLocales[0].code : "en";
  let allRawLocales = globalLocales.concat(explicitRawLocales);
  let rawLocaleMap = {
    en: RAW_EN_LOCALE
  };
  for (let rawLocale of allRawLocales) {
    rawLocaleMap[rawLocale.code] = rawLocale;
  }
  return {
    map: rawLocaleMap,
    defaultCode
  };
}
function buildLocale(inputSingular, available) {
  if (typeof inputSingular === "object" && !Array.isArray(inputSingular)) {
    return parseLocale(inputSingular.code, [inputSingular.code], inputSingular);
  }
  return queryLocale(inputSingular, available);
}
function queryLocale(codeArg, available) {
  let codes = [].concat(codeArg || []);
  let raw = queryRawLocale(codes, available) || RAW_EN_LOCALE;
  return parseLocale(codeArg, codes, raw);
}
function queryRawLocale(codes, available) {
  for (let i = 0; i < codes.length; i += 1) {
    let parts = codes[i].toLocaleLowerCase().split("-");
    for (let j = parts.length; j > 0; j -= 1) {
      let simpleId = parts.slice(0, j).join("-");
      if (available[simpleId]) {
        return available[simpleId];
      }
    }
  }
  return null;
}
function parseLocale(codeArg, codes, raw) {
  let merged = mergeCalendarOptions(MINIMAL_RAW_EN_LOCALE, raw);
  delete merged.code;
  let { week } = merged;
  delete merged.week;
  return {
    codeArg,
    codes,
    week,
    simpleNumberFormat: new Intl.NumberFormat(codeArg),
    options: merged
  };
}
var JsonRequestError = class extends Error {
  constructor(message, response) {
    super(message);
    this.response = response;
  }
};
function requestJson(method, url, params) {
  method = method.toUpperCase();
  const fetchOptions = {
    method
  };
  if (method === "GET") {
    url += (url.indexOf("?") === -1 ? "?" : "&") + new URLSearchParams(params);
  } else {
    fetchOptions.body = new URLSearchParams(params);
    fetchOptions.headers = {
      "Content-Type": "application/x-www-form-urlencoded"
    };
  }
  return fetch(url, fetchOptions).then((fetchRes) => {
    if (fetchRes.ok) {
      return fetchRes.json().then((parsedResponse) => {
        return [parsedResponse, fetchRes];
      }, () => {
        throw new JsonRequestError("Failure parsing JSON", fetchRes);
      });
    } else {
      throw new JsonRequestError("Request failed", fetchRes);
    }
  });
}
function handleDateProfile(dateProfile, context) {
  context.emitter.trigger("datesSet", __spreadProps(__spreadValues({}, buildRangeApiWithTimeZone(dateProfile.activeRange, context.dateEnv)), {
    view: context.viewApi
  }));
}
function handleEventStore(eventStore, context) {
  let { emitter } = context;
  if (emitter.hasHandlers("eventsSet")) {
    emitter.trigger("eventsSet", buildEventApis(eventStore, context));
  }
}
var eventSourceDef$2 = {
  ignoreRange: true,
  parseMeta(refined) {
    if (Array.isArray(refined.events)) {
      return refined.events;
    }
    return null;
  },
  fetch(arg, successCallback) {
    successCallback({
      rawEvents: arg.eventSource.meta
    });
  }
};
var arrayEventSourcePlugin = {
  name: "array-event-source",
  eventSourceDefs: [eventSourceDef$2]
};
function unpromisify(func, normalizedSuccessCallback, normalizedFailureCallback) {
  let isResolved = false;
  let wrappedSuccess = function(res2) {
    if (!isResolved) {
      isResolved = true;
      normalizedSuccessCallback(res2);
    }
  };
  let wrappedFailure = function(error) {
    if (!isResolved) {
      isResolved = true;
      normalizedFailureCallback(error);
    }
  };
  let res = func(wrappedSuccess, wrappedFailure);
  if (res && typeof res.then === "function") {
    res.then(wrappedSuccess, wrappedFailure);
  }
}
var eventSourceDef$1 = {
  parseMeta(refined) {
    if (typeof refined.events === "function") {
      return refined.events;
    }
    return null;
  },
  fetch(arg, successCallback, errorCallback) {
    const { dateEnv } = arg.context;
    const func = arg.eventSource.meta;
    unpromisify(func.bind(null, buildRangeApiWithTimeZone(arg.range, dateEnv)), (rawEvents) => successCallback({ rawEvents }), errorCallback);
  }
};
var funcEventSourcePlugin = {
  name: "func-event-source",
  eventSourceDefs: [eventSourceDef$1]
};
var JSON_FEED_EVENT_SOURCE_REFINERS = {
  method: String,
  extraParams: identity,
  startParam: String,
  endParam: String,
  timeZoneParam: String
};
var eventSourceDef = {
  parseMeta(refined) {
    if (refined.url && (refined.format === "json" || !refined.format)) {
      return {
        url: refined.url,
        format: "json",
        method: (refined.method || "GET").toUpperCase(),
        extraParams: refined.extraParams,
        startParam: refined.startParam,
        endParam: refined.endParam,
        timeZoneParam: refined.timeZoneParam
      };
    }
    return null;
  },
  fetch(arg, successCallback, errorCallback) {
    const { meta } = arg.eventSource;
    const requestParams = buildRequestParams(meta, arg.range, arg.context);
    requestJson(meta.method, meta.url, requestParams).then(([rawEvents, response]) => {
      successCallback({ rawEvents, response });
    }, errorCallback);
  }
};
var jsonFeedEventSourcePlugin = {
  name: "json-event-source",
  eventSourceRefiners: JSON_FEED_EVENT_SOURCE_REFINERS,
  eventSourceDefs: [eventSourceDef]
};
function buildRequestParams(meta, range, context) {
  let { dateEnv, options } = context;
  let startParam;
  let endParam;
  let timeZoneParam;
  let customRequestParams;
  let params = {};
  startParam = meta.startParam;
  if (startParam == null) {
    startParam = options.startParam;
  }
  endParam = meta.endParam;
  if (endParam == null) {
    endParam = options.endParam;
  }
  timeZoneParam = meta.timeZoneParam;
  if (timeZoneParam == null) {
    timeZoneParam = options.timeZoneParam;
  }
  if (typeof meta.extraParams === "function") {
    customRequestParams = meta.extraParams();
  } else {
    customRequestParams = meta.extraParams || {};
  }
  Object.assign(params, customRequestParams);
  params[startParam] = dateEnv.formatIso(range.start);
  params[endParam] = dateEnv.formatIso(range.end);
  if (dateEnv.timeZone !== "local") {
    params[timeZoneParam] = dateEnv.timeZone;
  }
  return params;
}
var changeHandlerPlugin = {
  name: "change-handler",
  optionChangeHandlers: {
    controller(controller, context) {
      controller._setApi(context.calendarApi);
    },
    events(events, context) {
      handleEventSources([events], context);
    },
    eventSources: handleEventSources
  }
};
function handleEventSources(inputs, context) {
  let unfoundSources = hashValuesToArray(context.getCurrentData().eventSources);
  if (unfoundSources.length === 1 && inputs.length === 1 && Array.isArray(unfoundSources[0]._raw) && Array.isArray(inputs[0])) {
    context.dispatch({
      type: "RESET_RAW_EVENTS",
      sourceId: unfoundSources[0].sourceId,
      rawEvents: inputs[0]
    });
    return;
  }
  let newInputs = [];
  for (let input of inputs) {
    let inputFound = false;
    for (let i = 0; i < unfoundSources.length; i += 1) {
      if (unfoundSources[i]._raw === input) {
        unfoundSources.splice(i, 1);
        inputFound = true;
        break;
      }
    }
    if (!inputFound) {
      newInputs.push(input);
    }
  }
  for (let unfoundSource of unfoundSources) {
    context.dispatch({
      type: "REMOVE_EVENT_SOURCE",
      sourceId: unfoundSource.sourceId
    });
  }
  for (let newInput of newInputs) {
    context.calendarApi.addEventSource(newInput);
  }
}
var EVENT_SOURCE_REFINERS = {
  id: String,
  defaultAllDay: Boolean,
  url: String,
  format: String,
  events: identity,
  // array or function
  eventDataTransform: identity,
  // for any network-related sources
  success: identity,
  failure: identity
};
function parseEventSource(raw, context, refiners = buildEventSourceRefiners(context)) {
  let rawObj;
  if (typeof raw === "string") {
    rawObj = { url: raw };
  } else if (typeof raw === "function" || Array.isArray(raw)) {
    rawObj = { events: raw };
  } else if (typeof raw === "object" && raw) {
    rawObj = raw;
  }
  if (rawObj) {
    let { refined, extra } = refineProps(rawObj, refiners);
    let metaRes = buildEventSourceMeta(refined, context);
    if (metaRes) {
      return {
        _raw: raw,
        isFetching: false,
        latestFetchId: "",
        fetchRange: null,
        defaultAllDay: refined.defaultAllDay,
        eventDataTransform: refined.eventDataTransform,
        success: refined.success,
        failure: refined.failure,
        publicId: refined.id || "",
        sourceId: guid(),
        sourceDefId: metaRes.sourceDefId,
        meta: metaRes.meta,
        ui: createEventUi(refined, context),
        extendedProps: extra
      };
    }
  }
  return null;
}
function buildEventSourceRefiners(context) {
  return __spreadValues(__spreadValues(__spreadValues({}, EVENT_UI_REFINERS), EVENT_SOURCE_REFINERS), context.pluginHooks.eventSourceRefiners);
}
function buildEventSourceMeta(raw, context) {
  let defs = context.pluginHooks.eventSourceDefs;
  for (let i = defs.length - 1; i >= 0; i -= 1) {
    let def = defs[i];
    let meta = def.parseMeta(raw);
    if (meta) {
      return { sourceDefId: i, meta };
    }
  }
  return null;
}
function initEventSources(calendarOptions, dateProfile, context) {
  let activeRange = dateProfile ? dateProfile.activeRange : null;
  return addSources({}, parseInitialSources(calendarOptions, context), activeRange, context);
}
function reduceEventSources(eventSources, action, dateProfile, context) {
  let activeRange = dateProfile ? dateProfile.activeRange : null;
  switch (action.type) {
    case "ADD_EVENT_SOURCES":
      return addSources(eventSources, action.sources, activeRange, context);
    case "REMOVE_EVENT_SOURCE":
      return removeSource(eventSources, action.sourceId);
    case "PREV":
    // TODO: how do we track all actions that affect dateProfile :(
    case "NEXT":
    case "CHANGE_DATE":
    case "CHANGE_VIEW_TYPE":
      if (dateProfile) {
        return fetchDirtySources(eventSources, activeRange, context);
      }
      return eventSources;
    case "FETCH_EVENT_SOURCES":
      return fetchSourcesByIds(eventSources, action.sourceIds ? (
        // why no type?
        arrayToHash(action.sourceIds)
      ) : excludeStaticSources(eventSources, context), activeRange, action.isRefetch || false, context);
    case "RECEIVE_EVENTS":
    case "RECEIVE_EVENT_ERROR":
      return receiveResponse(eventSources, action.sourceId, action.fetchId, action.fetchRange);
    case "REMOVE_ALL_EVENT_SOURCES":
      return {};
    default:
      return eventSources;
  }
}
function reduceEventSourcesNewTimeZone(eventSources, dateProfile, context) {
  let activeRange = dateProfile ? dateProfile.activeRange : null;
  return fetchSourcesByIds(eventSources, excludeStaticSources(eventSources, context), activeRange, true, context);
}
function computeEventSourcesLoading(eventSources) {
  for (let sourceId in eventSources) {
    if (eventSources[sourceId].isFetching) {
      return true;
    }
  }
  return false;
}
function addSources(eventSourceHash, sources, fetchRange, context) {
  let hash = {};
  for (let source of sources) {
    hash[source.sourceId] = source;
  }
  if (fetchRange) {
    hash = fetchDirtySources(hash, fetchRange, context);
  }
  return __spreadValues(__spreadValues({}, eventSourceHash), hash);
}
function removeSource(eventSourceHash, sourceId) {
  return filterHash(eventSourceHash, (eventSource) => eventSource.sourceId !== sourceId);
}
function fetchDirtySources(sourceHash, fetchRange, context) {
  return fetchSourcesByIds(sourceHash, filterHash(sourceHash, (eventSource) => isSourceDirty(eventSource, fetchRange, context)), fetchRange, false, context);
}
function isSourceDirty(eventSource, fetchRange, context) {
  if (!doesSourceNeedRange(eventSource, context)) {
    return !eventSource.latestFetchId;
  }
  return !context.options.lazyFetching || !eventSource.fetchRange || eventSource.isFetching || // always cancel outdated in-progress fetches
  fetchRange.start < eventSource.fetchRange.start || fetchRange.end > eventSource.fetchRange.end;
}
function fetchSourcesByIds(prevSources, sourceIdHash, fetchRange, isRefetch, context) {
  let nextSources = {};
  for (let sourceId in prevSources) {
    let source = prevSources[sourceId];
    if (sourceIdHash[sourceId]) {
      nextSources[sourceId] = fetchSource(source, fetchRange, isRefetch, context);
    } else {
      nextSources[sourceId] = source;
    }
  }
  return nextSources;
}
function fetchSource(eventSource, fetchRange, isRefetch, context) {
  let { options, calendarApi } = context;
  let sourceDef = context.pluginHooks.eventSourceDefs[eventSource.sourceDefId];
  let fetchId = guid();
  sourceDef.fetch({
    eventSource,
    range: fetchRange,
    isRefetch,
    context
  }, (res) => {
    let { rawEvents } = res;
    if (options.eventSourceSuccess) {
      rawEvents = options.eventSourceSuccess.call(calendarApi, rawEvents, res.response) || rawEvents;
    }
    if (eventSource.success) {
      rawEvents = eventSource.success.call(calendarApi, rawEvents, res.response) || rawEvents;
    }
    context.dispatch({
      type: "RECEIVE_EVENTS",
      sourceId: eventSource.sourceId,
      fetchId,
      fetchRange,
      rawEvents
    });
  }, (error) => {
    let errorHandled = false;
    if (options.eventSourceFailure) {
      options.eventSourceFailure.call(calendarApi, error);
      errorHandled = true;
    }
    if (eventSource.failure) {
      eventSource.failure(error);
      errorHandled = true;
    }
    if (!errorHandled) {
      warn(`Unhandled event source error: ${error.message}`, error);
    }
    context.dispatch({
      type: "RECEIVE_EVENT_ERROR",
      sourceId: eventSource.sourceId,
      fetchId,
      fetchRange,
      error
    });
  });
  return __spreadProps(__spreadValues({}, eventSource), {
    isFetching: true,
    latestFetchId: fetchId
  });
}
function receiveResponse(sourceHash, sourceId, fetchId, fetchRange) {
  let eventSource = sourceHash[sourceId];
  if (eventSource && // not already removed
  fetchId === eventSource.latestFetchId) {
    return __spreadProps(__spreadValues({}, sourceHash), {
      [sourceId]: __spreadProps(__spreadValues({}, eventSource), {
        isFetching: false,
        fetchRange
        // also serves as a marker that at least one fetch has completed
      })
    });
  }
  return sourceHash;
}
function excludeStaticSources(eventSources, context) {
  return filterHash(eventSources, (eventSource) => doesSourceNeedRange(eventSource, context));
}
function parseInitialSources(rawOptions, context) {
  let refiners = buildEventSourceRefiners(context);
  let rawSources = [].concat(rawOptions.eventSources || []);
  let sources = [];
  if (rawOptions.initialEvents) {
    rawSources.unshift(rawOptions.initialEvents);
  }
  if (rawOptions.events) {
    rawSources.unshift(rawOptions.events);
  }
  for (let rawSource of rawSources) {
    let source = parseEventSource(rawSource, context, refiners);
    if (source) {
      sources.push(source);
    }
  }
  return sources;
}
function doesSourceNeedRange(eventSource, context) {
  let defs = context.pluginHooks.eventSourceDefs;
  return !defs[eventSource.sourceDefId].ignoreRange;
}
var SIMPLE_RECURRING_REFINERS = {
  daysOfWeek: identity,
  startTime: createDuration,
  endTime: createDuration,
  duration: createDuration,
  startRecur: identity,
  endRecur: identity
};
var recurring = {
  parse(refined, dateEnv) {
    if (refined.daysOfWeek || refined.startTime || refined.endTime || refined.startRecur || refined.endRecur) {
      let recurringData = {
        daysOfWeek: refined.daysOfWeek || null,
        startTime: refined.startTime || null,
        endTime: refined.endTime || null,
        startRecur: refined.startRecur ? dateEnv.createMarker(refined.startRecur) : null,
        endRecur: refined.endRecur ? dateEnv.createMarker(refined.endRecur) : null,
        dateEnv
      };
      let duration;
      if (refined.duration) {
        duration = refined.duration;
      }
      if (!duration && refined.startTime && refined.endTime) {
        duration = subtractDurations(refined.endTime, refined.startTime);
      }
      return {
        allDayGuess: Boolean(!refined.startTime && !refined.endTime),
        duration,
        typeData: recurringData
        // doesn't need endTime anymore but oh well
      };
    }
    return null;
  },
  expand(typeData, framingRange, dateEnv) {
    let clippedFramingRange = intersectRanges(framingRange, { start: typeData.startRecur, end: typeData.endRecur });
    if (clippedFramingRange) {
      return expandRanges(typeData.daysOfWeek, typeData.startTime, typeData.dateEnv, dateEnv, clippedFramingRange);
    }
    return [];
  }
};
var simpleRecurringEventsPlugin = {
  name: "simple-recurring-event",
  recurringTypes: [recurring],
  eventRefiners: SIMPLE_RECURRING_REFINERS
};
function expandRanges(daysOfWeek, startTime, eventDateEnv, calendarDateEnv, framingRange) {
  let dowHash = daysOfWeek ? arrayToHash(daysOfWeek) : null;
  let dayMarker = startOfDay(framingRange.start);
  let endMarker = framingRange.end;
  let instanceStarts = [];
  if (startTime) {
    if (startTime.milliseconds < 0) {
      endMarker = addDays(endMarker, 1);
    } else if (startTime.milliseconds >= 1e3 * 60 * 60 * 24) {
      dayMarker = addDays(dayMarker, -1);
    }
  }
  while (dayMarker < endMarker) {
    let instanceStart;
    if (!dowHash || dowHash[dayMarker.getUTCDay()]) {
      if (startTime) {
        instanceStart = calendarDateEnv.add(dayMarker, startTime);
      } else {
        instanceStart = dayMarker;
      }
      instanceStarts.push(calendarDateEnv.createMarker(eventDateEnv.toDate(instanceStart)));
    }
    dayMarker = addDays(dayMarker, 1);
  }
  return instanceStarts;
}
var globalPlugins = [
  arrayEventSourcePlugin,
  funcEventSourcePlugin,
  jsonFeedEventSourcePlugin,
  simpleRecurringEventsPlugin,
  changeHandlerPlugin,
  {
    name: "misc",
    isLoadingFuncs: [
      (state) => computeEventSourcesLoading(state.eventSources)
    ],
    propSetHandlers: {
      dateProfile: handleDateProfile,
      eventStore: handleEventStore
    }
  }
];

// node_modules/fullcalendar/chunks/4eaa704d.js
var blankButtonState = {
  text: "",
  hint: "",
  isDisabled: false
};
var CalendarController = class {
  constructor(handleDateChange) {
    this.handleDateChange = handleDateChange;
  }
  today() {
    this.calendarApi?.today();
  }
  prev() {
    this.calendarApi?.prev();
  }
  next() {
    this.calendarApi?.next();
  }
  prevYear() {
    this.calendarApi?.prevYear();
  }
  nextYear() {
    this.calendarApi?.nextYear();
  }
  gotoDate(zonedDateInput) {
    this.calendarApi?.gotoDate(zonedDateInput);
  }
  incrementDate(duration) {
    this.calendarApi?.incrementDate(duration);
  }
  changeView(viewType) {
    this.calendarApi?.changeView(viewType);
  }
  get view() {
    return this.calendarApi?.view;
  }
  getDate() {
    return this.calendarApi?.getDate();
  }
  getButtonState() {
    const { calendarApi } = this;
    return calendarApi && calendarApi.getButtonState() || {
      today: blankButtonState,
      prev: blankButtonState,
      next: blankButtonState,
      prevYear: blankButtonState,
      nextYear: blankButtonState
    };
  }
  _setApi(calendarApi) {
    if (this.calendarApi !== calendarApi) {
      if (this.calendarApi) {
        this.calendarApi.off("datesSet", this.handleDateChange);
        this.calendarApi = void 0;
      }
      if (calendarApi) {
        this.calendarApi = calendarApi;
        calendarApi.on("datesSet", this.handleDateChange);
      }
    }
  }
};
function formatDate(dateInput, options = {}) {
  let dateEnv = buildDateEnv(options);
  let formatter = createFormatter(options);
  let dateMeta = dateEnv.createMarkerMeta(dateInput);
  if (!dateMeta) {
    return "";
  }
  return joinDateTimeFormatParts(dateEnv.formatToParts(dateMeta.marker, formatter, {
    instantMs: dateMeta.instantMs
  }));
}
function formatRange(startInput, endInput, options) {
  let dateEnv = buildDateEnv(typeof options === "object" && options ? options : {});
  let formatter = createFormatter(options);
  let startMeta = dateEnv.createMarkerMeta(startInput);
  let endMeta = dateEnv.createMarkerMeta(endInput);
  if (!startMeta || !endMeta) {
    return "";
  }
  return joinDateTimeFormatParts(dateEnv.formatRangeToParts(startMeta.marker, endMeta.marker, formatter, {
    isEndExclusive: options.isEndExclusive,
    startInstantMs: startMeta.instantMs,
    endInstantMs: endMeta.instantMs
  }));
}
function buildDateEnv(settings) {
  let locale = buildLocale(settings.locale || "en", organizeRawLocales([]).map);
  return new DateEnv(__spreadProps(__spreadValues({
    timeZone: BASE_OPTION_DEFAULTS.timeZone,
    calendarSystem: "gregory"
  }, settings), {
    locale
  }));
}
function sliceEvents(props, allDay) {
  return sliceEventStore(props.eventStore, props.eventUiBases, props.dateProfile.activeRange, allDay ? props.nextDayThreshold : null).fg;
}
var version = "7.1.0";

// node_modules/preact/compat/client.mjs
function createRoot(container) {
  return {
    // eslint-disable-next-line
    render: function(children) {
      nn(children, container);
    },
    // eslint-disable-next-line
    unmount: function() {
      pn(container);
    }
  };
}

// node_modules/fullcalendar/chunks/65e4f9c4.js
function refinePluginDef(input) {
  return {
    name: input.name,
    premiumReleaseDate: input.premiumReleaseDate ? new Date(input.premiumReleaseDate) : void 0,
    reducers: input.reducers || [],
    isLoadingFuncs: input.isLoadingFuncs || [],
    contextInit: [].concat(input.contextInit || []),
    eventRefiners: input.eventRefiners || {},
    eventDefMemberAdders: input.eventDefMemberAdders || [],
    eventSourceRefiners: input.eventSourceRefiners || {},
    isDraggableTransformers: input.isDraggableTransformers || [],
    eventDragMutationMassagers: input.eventDragMutationMassagers || [],
    eventDefMutationAppliers: input.eventDefMutationAppliers || [],
    dateSelectionTransformers: input.dateSelectionTransformers || [],
    datePointTransforms: input.datePointTransforms || [],
    dateSpanTransforms: input.dateSpanTransforms || [],
    views: input.views || {},
    viewPropsTransformers: input.viewPropsTransformers || [],
    isPropsValid: input.isPropsValid || null,
    externalDefTransforms: input.externalDefTransforms || [],
    viewContainerAppends: input.viewContainerAppends || [],
    eventDropTransformers: input.eventDropTransformers || [],
    componentInteractions: input.componentInteractions || [],
    calendarInteractions: input.calendarInteractions || [],
    eventSourceDefs: input.eventSourceDefs || [],
    cmdFormatter: input.cmdFormatter,
    recurringTypes: input.recurringTypes || [],
    initialView: input.initialView || "",
    elementDraggingImpl: input.elementDraggingImpl,
    optionChangeHandlers: input.optionChangeHandlers || {},
    scrollerSyncerClass: input.scrollerSyncerClass || null,
    listenerRefiners: input.listenerRefiners || {},
    optionRefiners: input.optionRefiners || {},
    optionDefaults: input.optionDefaults ? [input.optionDefaults] : [],
    propSetHandlers: input.propSetHandlers || {}
  };
}
function buildPluginHooks(pluginDefs, globalDefs) {
  let pluginsByName = {};
  let hooks = {
    premiumReleaseDate: void 0,
    reducers: [],
    isLoadingFuncs: [],
    contextInit: [],
    eventRefiners: {},
    eventDefMemberAdders: [],
    eventSourceRefiners: {},
    isDraggableTransformers: [],
    eventDragMutationMassagers: [],
    eventDefMutationAppliers: [],
    dateSelectionTransformers: [],
    datePointTransforms: [],
    dateSpanTransforms: [],
    views: {},
    viewPropsTransformers: [],
    isPropsValid: null,
    externalDefTransforms: [],
    viewContainerAppends: [],
    eventDropTransformers: [],
    componentInteractions: [],
    calendarInteractions: [],
    eventSourceDefs: [],
    cmdFormatter: null,
    recurringTypes: [],
    initialView: "",
    elementDraggingImpl: null,
    optionChangeHandlers: {},
    scrollerSyncerClass: null,
    listenerRefiners: {},
    optionRefiners: {},
    optionDefaults: [],
    propSetHandlers: {}
  };
  function addDefs(defs) {
    for (let unrefinedDef of defs) {
      const { name } = unrefinedDef;
      if (!name) {
        throw new Error("Plugin must specify a name");
      }
      if (!pluginsByName[name]) {
        const def = pluginsByName[name] = refinePluginDef(unrefinedDef);
        hooks = combineHooks(hooks, def);
        addDefs(unrefinedDef.deps || []);
      }
    }
  }
  if (pluginDefs) {
    addDefs(pluginDefs);
  }
  addDefs(globalDefs);
  return hooks;
}
function buildBuildPluginHooks() {
  let currentOverrideDefs = [];
  let currentGlobalDefs = [];
  let currentHooks;
  return (overrideDefs, globalDefs) => {
    if (!currentHooks || !isArraysEqual(overrideDefs, currentOverrideDefs) || !isArraysEqual(globalDefs, currentGlobalDefs)) {
      currentHooks = buildPluginHooks(overrideDefs, globalDefs);
    }
    currentOverrideDefs = overrideDefs;
    currentGlobalDefs = globalDefs;
    return currentHooks;
  };
}
function combineHooks(hooks0, hooks1) {
  return {
    premiumReleaseDate: compareOptionalDates(hooks0.premiumReleaseDate, hooks1.premiumReleaseDate),
    reducers: hooks0.reducers.concat(hooks1.reducers),
    isLoadingFuncs: hooks0.isLoadingFuncs.concat(hooks1.isLoadingFuncs),
    contextInit: hooks0.contextInit.concat(hooks1.contextInit),
    eventRefiners: __spreadValues(__spreadValues({}, hooks0.eventRefiners), hooks1.eventRefiners),
    eventDefMemberAdders: hooks0.eventDefMemberAdders.concat(hooks1.eventDefMemberAdders),
    eventSourceRefiners: __spreadValues(__spreadValues({}, hooks0.eventSourceRefiners), hooks1.eventSourceRefiners),
    isDraggableTransformers: hooks0.isDraggableTransformers.concat(hooks1.isDraggableTransformers),
    eventDragMutationMassagers: hooks0.eventDragMutationMassagers.concat(hooks1.eventDragMutationMassagers),
    eventDefMutationAppliers: hooks0.eventDefMutationAppliers.concat(hooks1.eventDefMutationAppliers),
    dateSelectionTransformers: hooks0.dateSelectionTransformers.concat(hooks1.dateSelectionTransformers),
    datePointTransforms: hooks0.datePointTransforms.concat(hooks1.datePointTransforms),
    dateSpanTransforms: hooks0.dateSpanTransforms.concat(hooks1.dateSpanTransforms),
    views: mergeViewOptionsMap(hooks0.views, hooks1.views),
    viewPropsTransformers: hooks0.viewPropsTransformers.concat(hooks1.viewPropsTransformers),
    isPropsValid: hooks1.isPropsValid || hooks0.isPropsValid,
    externalDefTransforms: hooks0.externalDefTransforms.concat(hooks1.externalDefTransforms),
    viewContainerAppends: hooks0.viewContainerAppends.concat(hooks1.viewContainerAppends),
    eventDropTransformers: hooks0.eventDropTransformers.concat(hooks1.eventDropTransformers),
    calendarInteractions: hooks0.calendarInteractions.concat(hooks1.calendarInteractions),
    componentInteractions: hooks0.componentInteractions.concat(hooks1.componentInteractions),
    eventSourceDefs: hooks0.eventSourceDefs.concat(hooks1.eventSourceDefs),
    cmdFormatter: hooks1.cmdFormatter || hooks0.cmdFormatter,
    recurringTypes: hooks0.recurringTypes.concat(hooks1.recurringTypes),
    initialView: hooks0.initialView || hooks1.initialView,
    // put earlier plugins FIRST
    elementDraggingImpl: hooks0.elementDraggingImpl || hooks1.elementDraggingImpl,
    // "
    optionChangeHandlers: __spreadValues(__spreadValues({}, hooks0.optionChangeHandlers), hooks1.optionChangeHandlers),
    scrollerSyncerClass: hooks0.scrollerSyncerClass || hooks1.scrollerSyncerClass,
    listenerRefiners: __spreadValues(__spreadValues({}, hooks0.listenerRefiners), hooks1.listenerRefiners),
    optionRefiners: __spreadValues(__spreadValues({}, hooks0.optionRefiners), hooks1.optionRefiners),
    optionDefaults: hooks0.optionDefaults.concat(hooks1.optionDefaults),
    propSetHandlers: __spreadValues(__spreadValues({}, hooks0.propSetHandlers), hooks1.propSetHandlers)
  };
}
function compareOptionalDates(date0, date1) {
  if (date0 === void 0) {
    return date1;
  }
  if (date1 === void 0) {
    return date0;
  }
  return new Date(Math.max(date0.valueOf(), date1.valueOf()));
}
function compileViewDefs(defaultConfigs, overrideConfigs) {
  let hash = {};
  let viewType;
  for (viewType in defaultConfigs) {
    ensureViewDef(viewType, hash, defaultConfigs, overrideConfigs);
  }
  for (viewType in overrideConfigs) {
    ensureViewDef(viewType, hash, defaultConfigs, overrideConfigs);
  }
  return hash;
}
function ensureViewDef(viewType, hash, defaultConfigs, overrideConfigs) {
  if (hash[viewType]) {
    return hash[viewType];
  }
  let viewDef = buildViewDef(viewType, hash, defaultConfigs, overrideConfigs);
  if (viewDef) {
    hash[viewType] = viewDef;
  }
  return viewDef;
}
function buildViewDef(viewType, hash, defaultConfigs, overrideConfigs) {
  let defaultConfig = defaultConfigs[viewType];
  let overrideConfig = overrideConfigs[viewType];
  let queryProp = (name) => defaultConfig && defaultConfig[name] !== null ? defaultConfig[name] : overrideConfig && overrideConfig[name] !== null ? overrideConfig[name] : null;
  let theComponent = queryProp("component");
  let superType = queryProp("superType");
  let superDef = null;
  if (superType) {
    if (superType === viewType) {
      throw new Error("Can't have a custom view type that references itself");
    }
    superDef = ensureViewDef(superType, hash, defaultConfigs, overrideConfigs);
  }
  if (!theComponent && superDef) {
    theComponent = superDef.component;
  }
  if (!theComponent) {
    return null;
  }
  return {
    type: viewType,
    component: theComponent,
    defaults: mergeCalendarOptions(superDef ? superDef.defaults : {}, defaultConfig ? defaultConfig.rawOptions : {}),
    overrides: mergeCalendarOptions(superDef ? superDef.overrides : {}, overrideConfig ? overrideConfig.rawOptions : {})
  };
}
function parseViewConfigs(inputs) {
  return mapHash(inputs, parseViewConfig);
}
function parseViewConfig(input) {
  let rawOptions = typeof input === "function" ? { component: input } : input;
  let { component } = rawOptions;
  if (rawOptions.content) {
    component = createViewHookComponent(rawOptions.content);
  } else if (component && !(component.prototype instanceof BaseComponent)) {
    component = createViewHookComponent(component);
  }
  return {
    superType: rawOptions.type,
    component,
    rawOptions
    // includes type and component too :(
  };
}
function createViewHookComponent(contentGenerator) {
  return (viewProps) => u(ViewContextType.Consumer, { children: (context) => {
    const { options, viewSpec } = context;
    const renderProps = __spreadProps(__spreadValues(__spreadProps(__spreadValues({}, viewProps), {
      nextDayThreshold: options.nextDayThreshold
    }), computeViewBorderless(options)), {
      options: { headerToolbar: options.headerToolbar, footerToolbar: options.footerToolbar },
      isHeightAuto: getIsHeightAuto(options),
      view: context.viewApi
    });
    return u(ContentContainer, { tag: "div", className: joinClassNames(
      generateClassName(options.viewClass, renderProps),
      // WORKAROUND for way calendar's className would get merged into view's className
      generateClassName(viewSpec.optionDefaults.class, renderProps),
      generateClassName(viewSpec.optionDefaults.className, renderProps),
      generateClassName(viewSpec.optionOverrides.class, renderProps),
      generateClassName(viewSpec.optionOverrides.className, renderProps)
    ), renderProps, generatorName: void 0, customGenerator: contentGenerator, didMount: options.didMount || options.viewDidMount, willUnmount: options.willUnmount || options.viewWillUnmount });
  } });
}
function buildViewSpecs(defaultInputs, optionOverrides, dynamicOptionOverrides) {
  let defaultConfigs = parseViewConfigs(defaultInputs);
  let overrideConfigs = parseViewConfigs(optionOverrides.views);
  let viewDefs = compileViewDefs(defaultConfigs, overrideConfigs);
  return mapHash(viewDefs, (viewDef) => buildViewSpec(viewDef, overrideConfigs, optionOverrides, dynamicOptionOverrides));
}
function buildViewSpec(viewDef, overrideConfigs, optionOverrides, dynamicOptionOverrides) {
  let durationInput = viewDef.overrides.duration || viewDef.defaults.duration || dynamicOptionOverrides.duration || optionOverrides.duration;
  let duration = null;
  let durationUnit = "";
  let singleUnit = "";
  let singleUnitOverrides = {};
  if (durationInput) {
    duration = createDurationCached(durationInput);
    if (duration) {
      let denom = greatestDurationDenominator(duration);
      durationUnit = denom.unit;
      if (denom.value === 1) {
        singleUnit = durationUnit;
        singleUnitOverrides = overrideConfigs[durationUnit] ? overrideConfigs[durationUnit].rawOptions : {};
      }
    }
  }
  return {
    type: viewDef.type,
    component: viewDef.component,
    duration,
    durationUnit,
    singleUnit,
    optionDefaults: viewDef.defaults,
    optionOverrides: __spreadValues(__spreadValues({}, singleUnitOverrides), viewDef.overrides)
  };
}
var durationInputMap = {};
function createDurationCached(durationInput) {
  let json = JSON.stringify(durationInput);
  let res = durationInputMap[json];
  if (res === void 0) {
    res = createDuration(durationInput);
    durationInputMap[json] = res;
  }
  return res;
}
function reduceViewType(viewType, action) {
  switch (action.type) {
    case "CHANGE_VIEW_TYPE":
      viewType = action.viewType;
  }
  return viewType;
}
function reduceCurrentDate(currentDate, action) {
  switch (action.type) {
    case "CHANGE_DATE":
      return action.dateMarker;
    default:
      return currentDate;
  }
}
function getInitialDate(options, dateEnv, nowManager) {
  let initialDateInput = options.initialDate;
  if (initialDateInput != null) {
    return dateEnv.createMarker(initialDateInput);
  }
  return nowManager.getDateMarker();
}
function reduceDynamicOptionOverrides(dynamicOptionOverrides, action) {
  switch (action.type) {
    case "SET_OPTION":
      return __spreadProps(__spreadValues({}, dynamicOptionOverrides), { [action.optionName]: action.rawOptionValue });
    default:
      return dynamicOptionOverrides;
  }
}
function reduceDateProfile(currentDateProfile, action, currentDate, nowDate, dateProfileGenerator) {
  let dp;
  switch (action.type) {
    case "CHANGE_VIEW_TYPE":
      return dateProfileGenerator.build(action.dateMarker || currentDate, nowDate);
    case "CHANGE_DATE":
      return dateProfileGenerator.build(action.dateMarker, nowDate);
    case "PREV":
      dp = dateProfileGenerator.buildPrev(currentDateProfile, currentDate, nowDate);
      if (dp.isValid) {
        return dp;
      }
      break;
    case "NEXT":
      dp = dateProfileGenerator.buildNext(currentDateProfile, currentDate, nowDate);
      if (dp.isValid) {
        return dp;
      }
      break;
  }
  return currentDateProfile;
}
function reduceDateSelection(currentSelection, action) {
  switch (action.type) {
    case "UNSELECT_DATES":
      return null;
    case "SELECT_DATES":
      return action.selection;
    default:
      return currentSelection;
  }
}
function reduceSelectedEvent(currentInstanceId, action) {
  switch (action.type) {
    case "UNSELECT_EVENT":
      return "";
    case "SELECT_EVENT":
      return action.eventInstanceId;
    default:
      return currentInstanceId;
  }
}
function reduceEventDrag(currentDrag, action) {
  let newDrag;
  switch (action.type) {
    case "UNSET_EVENT_DRAG":
      return null;
    case "SET_EVENT_DRAG":
      newDrag = action.state;
      return {
        affectedEvents: newDrag.affectedEvents,
        mutatedEvents: newDrag.mutatedEvents,
        isEvent: newDrag.isEvent
      };
    default:
      return currentDrag;
  }
}
function reduceEventResize(currentResize, action) {
  let newResize;
  switch (action.type) {
    case "UNSET_EVENT_RESIZE":
      return null;
    case "SET_EVENT_RESIZE":
      newResize = action.state;
      return {
        affectedEvents: newResize.affectedEvents,
        mutatedEvents: newResize.mutatedEvents,
        isEvent: newResize.isEvent
      };
    default:
      return currentResize;
  }
}
function parseToolbars(calendarOptions, viewSpecs, calendarApi) {
  let header = calendarOptions.headerToolbar ? parseToolbar(calendarOptions.headerToolbar, calendarOptions, viewSpecs, calendarApi) : null;
  let footer = calendarOptions.footerToolbar ? parseToolbar(calendarOptions.footerToolbar, calendarOptions, viewSpecs, calendarApi) : null;
  return { header, footer };
}
function parseToolbar(sectionStrHash, calendarOptions, viewSpecs, calendarApi) {
  let isRtl = calendarOptions.direction === "rtl";
  let viewsWithButtons = [];
  let hasTitle = false;
  function processSectionStr(sectionStr) {
    let sectionRes = parseSection(sectionStr, calendarOptions, viewSpecs, calendarApi);
    viewsWithButtons.push(...sectionRes.viewsWithButtons);
    hasTitle = hasTitle || sectionRes.hasTitle;
    return sectionRes.widgets;
  }
  const sectionWidgets = {
    start: processSectionStr(sectionStrHash[isRtl ? "right" : "left"] || sectionStrHash.start || ""),
    center: processSectionStr(sectionStrHash.center || ""),
    end: processSectionStr(sectionStrHash[isRtl ? "left" : "right"] || sectionStrHash.end || "")
  };
  return {
    sectionWidgets,
    viewsWithButtons,
    hasTitle
  };
}
function parseSection(sectionStr, calendarOptions, viewSpecs, calendarApi) {
  let calendarButtons = calendarOptions.buttons || {};
  let customElements = calendarOptions.toolbarElements || {};
  let sectionSubstrs = sectionStr ? sectionStr.split(" ") : [];
  let viewsWithButtons = [];
  let hasTitle = false;
  let widgets = sectionSubstrs.map((buttonGroupStr) => buttonGroupStr.split(",").map((name) => {
    if (name === "title") {
      hasTitle = true;
      return { name };
    }
    if (customElements[name]) {
      return { name, customElement: customElements[name] };
    }
    let viewSpec;
    let buttonInput = calendarButtons[name] || {};
    let buttonText;
    let buttonHint;
    let buttonClick;
    if (viewSpec = viewSpecs[name]) {
      viewsWithButtons.push(name);
      const buttonTextKey = viewSpec.optionDefaults.buttonTextKey;
      buttonText = buttonInput.text || (buttonTextKey ? calendarOptions[buttonTextKey] : "") || (viewSpec.singleUnit ? calendarOptions[viewSpec.singleUnit + "TextLong"] || calendarOptions[viewSpec.singleUnit + "Text"] : "") || name;
      buttonHint = formatWithOrdinals(
        buttonInput.hint || calendarOptions.viewHint,
        [buttonText, name],
        // ordinal arguments
        buttonText
      );
      buttonClick = (ev) => {
        buttonInput?.click?.(ev);
        if (!ev.defaultPrevented) {
          calendarApi.changeView(name);
        }
      };
    } else {
      buttonText = buttonInput.text || calendarOptions[name + "TextLong"] || calendarOptions[name + "Text"] || name;
      if (name === "prevYear") {
        buttonHint = formatWithOrdinals(buttonInput.hint || calendarOptions.prevHint, [calendarOptions.yearText, "year"], buttonText);
      } else if (name === "nextYear") {
        buttonHint = formatWithOrdinals(buttonInput.hint || calendarOptions.nextHint, [calendarOptions.yearText, "year"], buttonText);
      } else {
        buttonHint = (currentUnit) => {
          return formatWithOrdinals(
            buttonInput.hint || calendarOptions[name + "Hint"],
            // todayHint/prevHint/nextHint
            [
              calendarOptions[currentUnit + "TextLong"] || calendarOptions[currentUnit + "Text"],
              currentUnit
            ],
            buttonText
          );
        };
      }
      buttonClick = (ev) => {
        buttonInput?.click?.(ev);
        if (!ev.defaultPrevented) {
          calendarApi[name]?.();
        }
      };
    }
    return {
      name,
      isView: Boolean(viewSpec),
      buttonText,
      buttonHint,
      buttonDisplay: buttonInput.display,
      buttonIconClass: buttonInput.iconClass,
      buttonIconContent: buttonInput.iconContent,
      buttonClick,
      buttonIsPrimary: buttonInput.isPrimary || false,
      buttonClass: buttonInput.class ?? buttonInput.className,
      buttonDidMount: buttonInput.didMount,
      buttonWillUnmount: buttonInput.willUnmount
    };
  }));
  return { widgets, viewsWithButtons, hasTitle };
}
var ViewImpl = class {
  constructor(type, getCurrentData, dateEnv) {
    this.type = type;
    this.getCurrentData = getCurrentData;
    this.dateEnv = dateEnv;
  }
  get calendar() {
    return this.getCurrentData().calendarApi;
  }
  get title() {
    return this.getCurrentData().viewTitle;
  }
  get activeStart() {
    return this.dateEnv.toDate(this.getCurrentData().dateProfile.activeRange.start);
  }
  get activeEnd() {
    return this.dateEnv.toDate(this.getCurrentData().dateProfile.activeRange.end);
  }
  get currentStart() {
    return this.dateEnv.toDate(this.getCurrentData().dateProfile.currentRange.start);
  }
  get currentEnd() {
    return this.dateEnv.toDate(this.getCurrentData().dateProfile.currentRange.end);
  }
  getOption(name) {
    return this.getCurrentData().options[name];
  }
};
var DEF_DEFAULTS = {
  startTime: "09:00",
  endTime: "17:00",
  daysOfWeek: [1, 2, 3, 4, 5],
  // monday - friday
  display: "inverse-background",
  className: "",
  // TODO: remove
  groupId: "_businessHours"
  // so multiple defs get grouped
};
function parseBusinessHours(input, context) {
  return parseEvents(refineInputs(input), null, context);
}
function refineInputs(input) {
  let rawDefs;
  if (input === true) {
    rawDefs = [{}];
  } else if (Array.isArray(input)) {
    rawDefs = input.filter((rawDef) => rawDef.daysOfWeek);
  } else if (typeof input === "object" && input) {
    rawDefs = [input];
  } else {
    rawDefs = [];
  }
  rawDefs = rawDefs.map((rawDef) => __spreadValues(__spreadValues({}, DEF_DEFAULTS), rawDef));
  return rawDefs;
}
function buildTitle(dateProfile, viewOptions, dateEnv) {
  let range;
  if (/^(year|month)$/.test(dateProfile.currentRangeUnit)) {
    range = dateProfile.currentRange;
  } else {
    range = dateProfile.activeRange;
  }
  let parts;
  const options = { isEndExclusive: dateProfile.isRangeAllDay };
  if (viewOptions.titleFormat) {
    parts = dateEnv.formatRangeToParts(range.start, range.end, createFormatter(viewOptions.titleFormat), options);
  } else {
    parts = dateEnv.formatRangeToParts(range.start, range.end, createFormatter(buildTitleFormat(dateProfile, viewOptions.disallowAmbigTitle, "long")), options);
    if (hasTwoMonths(parts)) {
      parts = dateEnv.formatRangeToParts(range.start, range.end, createFormatter(buildTitleFormat(dateProfile, viewOptions.disallowAmbigTitle, "short")), options);
    }
  }
  return joinDateTimeFormatParts(parts);
}
function buildTitleFormat(dateProfile, disallowAmbigTitle, monthFormat) {
  const { currentRangeUnit } = dateProfile;
  if (currentRangeUnit === "year") {
    return { year: "numeric" };
  }
  if (currentRangeUnit === "month") {
    return { year: "numeric", month: monthFormat };
  }
  if (!disallowAmbigTitle) {
    const days = diffWholeDays(dateProfile.currentRange.start, dateProfile.currentRange.end);
    if (days !== null && days > 1) {
      return {
        year: "numeric",
        month: monthFormat
      };
    }
  }
  return { year: "numeric", month: "long", day: "numeric" };
}
function hasTwoMonths(parts) {
  let hasStartMonth = false;
  let hasEndMonth = false;
  for (const part of parts) {
    if (part.type === "month") {
      if (part.source === "startRange")
        hasStartMonth = true;
      if (part.source === "endRange")
        hasEndMonth = true;
    }
  }
  return hasStartMonth && hasEndMonth;
}
var CalendarNowManager = class {
  constructor() {
    this.resetListeners = /* @__PURE__ */ new Set();
  }
  handleInput(dateEnv, nowInput) {
    const oldDateEnv = this.dateEnv;
    if (dateEnv !== oldDateEnv) {
      if (typeof nowInput === "function") {
        this.nowFn = nowInput;
      } else if (!oldDateEnv) {
        this.nowAnchorDate = nowInput ? resolveInputToDate(nowInput, dateEnv) : /* @__PURE__ */ new Date();
        this.nowAnchorQueried = Date.now();
      }
      this.dateEnv = dateEnv;
      if (oldDateEnv) {
        for (const resetListener of this.resetListeners.values()) {
          resetListener();
        }
      }
    }
  }
  getDateMarker() {
    return this.dateEnv.timestampToMarker(this.getEpochMs());
  }
  /*
  The exact instant of "now". Unlike a DateMarker, unambiguous during DST transitions.
  When `now` was supplied as a function returning a civil time, resolves deterministically.
  */
  getEpochMs() {
    return this.nowAnchorDate ? this.nowAnchorDate.valueOf() + (Date.now() - this.nowAnchorQueried) : resolveInputToDate(this.nowFn(), this.dateEnv).valueOf();
  }
  addResetListener(handler) {
    this.resetListeners.add(handler);
  }
  removeResetListener(handler) {
    this.resetListeners.delete(handler);
  }
};
function resolveInputToDate(input, dateEnv) {
  const meta = dateEnv.createMarkerMeta(input);
  return meta.instantMs != null ? new Date(meta.instantMs) : dateEnv.toDate(meta.marker);
}
var CalendarDataManager = class {
  constructor(config2) {
    this.computeCurrentViewData = memoize(this._computeCurrentViewData);
    this.organizeRawLocales = memoize(organizeRawLocales);
    this.buildLocale = memoize(buildLocale);
    this.buildPluginHooks = buildBuildPluginHooks();
    this.buildDateEnv = memoize(buildDateEnv2);
    this.parseToolbars = memoize(parseToolbars);
    this.buildViewSpecs = memoize(buildViewSpecs);
    this.buildDateProfileGenerator = memoizeObjArg(buildDateProfileGenerator);
    this.buildViewApi = memoize(buildViewApi);
    this.buildViewUiProps = memoizeObjArg(buildViewUiProps);
    this.buildEventUiBySource = memoize(buildEventUiBySource, isPropsEqualShallow);
    this.buildEventUiBases = memoize(buildEventUiBases);
    this.parseContextBusinessHours = memoizeObjArg(parseContextBusinessHours);
    this.buildToolbarProps = memoize(buildToolbarProps);
    this.buildTitle = memoize(buildTitle);
    this.nowManager = new CalendarNowManager();
    this.isDrainingActionQueue = false;
    this.actionQueue = [];
    this.optionOverrides = {};
    this.emitter = new Emitter();
    this.currentCalendarOptionsRefiners = {};
    this.currentCalendarOptionsInput = {};
    this.currentCalendarOptionsRefined = {};
    this.currentViewOptionsInput = {};
    this.currentViewOptionsRefined = {};
    this.optionsForRefining = [];
    this.optionsForHandling = [];
    this.getCurrentData = () => this.data;
    this.handleNowChange = () => {
      this.dispatch({ type: "UPDATE_NOW" });
    };
    this.dispatch = (action) => {
      this.actionQueue.push(action);
      if (!this.isDrainingActionQueue) {
        this.drainActionQueue();
      }
    };
    this.config = config2;
    this.nowManager = new CalendarNowManager();
    this.nowTimer = new NowTimerRunner(this.handleNowChange);
  }
  destroy() {
    this.nowTimer.destroy();
  }
  /*
  Will NOT trigger onDataChange unless there were other actions in the queue
  */
  update(optionOverrides) {
    this.optionOverrides = optionOverrides;
    this.actionQueue.push({ type: "IDLE" });
    this.drainActionQueue();
    return this.data;
  }
  /*
  WILL trigger onDataChange
  */
  resetOptions(optionOverrides, changedOptionNames) {
    if (changedOptionNames === void 0) {
      this.optionOverrides = optionOverrides;
    } else {
      this.optionOverrides = __spreadValues(__spreadValues({}, this.optionOverrides), optionOverrides);
      this.optionsForRefining.push(...changedOptionNames);
    }
    this.dispatch({ type: "RESET_OPTIONS" });
  }
  drainActionQueue() {
    let calendarContext;
    let { state, data } = this;
    const isInit = !state;
    const { actionQueue } = this;
    const actionsComplete = [];
    this.isDrainingActionQueue = true;
    while (actionQueue.length) {
      const action = actionQueue.shift();
      ({ state, data, calendarContext } = this.reduce(state, data, action));
      this.state = state;
      this.data = data;
      if (action.type !== "IDLE") {
        actionsComplete.push(action);
      }
    }
    this.isDrainingActionQueue = false;
    if (isInit) {
      const controllerOption = calendarContext.options.controller;
      if (controllerOption) {
        controllerOption._setApi(this.config.calendarApi);
      }
    }
    if (!isInit && actionsComplete.length) {
      const { onDataChange } = this.config;
      if (onDataChange) {
        onDataChange(this.data, actionsComplete);
      }
    }
  }
  reduce(prevState, prevData, action) {
    let { config: config2 } = this;
    let isInit = !prevState;
    let dynamicOptionOverrides = isInit ? {} : reduceDynamicOptionOverrides(prevState.dynamicOptionOverrides, action);
    let optionsData = this.computeOptionsData(this.optionOverrides, dynamicOptionOverrides, config2.calendarApi);
    let currentViewType = isInit ? optionsData.calendarOptions.initialView || optionsData.pluginHooks.initialView : reduceViewType(prevState.currentViewType, action);
    let currentViewData = this.computeCurrentViewData(currentViewType, optionsData, this.optionOverrides, dynamicOptionOverrides);
    config2.calendarApi.currentDataManager = this;
    this.emitter.setThisContext(config2.calendarApi);
    this.emitter.setOptions(currentViewData.options);
    let calendarContext = {
      nowManager: this.nowManager,
      dateEnv: optionsData.dateEnv,
      options: optionsData.calendarOptions,
      pluginHooks: optionsData.pluginHooks,
      calendarApi: config2.calendarApi,
      dispatch: this.dispatch,
      emitter: this.emitter,
      getCurrentData: this.getCurrentData
    };
    let { nowDate } = this.nowTimer.update({
      unit: "day",
      unitValue: 1,
      nowIndicatorSnap: "auto",
      nowManager: this.nowManager,
      dateEnv: optionsData.dateEnv
    });
    let currentDate = isInit ? getInitialDate(optionsData.calendarOptions, optionsData.dateEnv, this.nowManager) : reduceCurrentDate(prevState.currentDate, action);
    let dateProfile;
    if (isInit) {
      dateProfile = currentViewData.dateProfileGenerator.build(currentDate, nowDate);
    } else {
      dateProfile = prevState.dateProfile;
      if (prevData && prevData.dateProfileGenerator !== currentViewData.dateProfileGenerator) {
        dateProfile = currentViewData.dateProfileGenerator.build(currentDate, nowDate);
      }
      dateProfile = reduceDateProfile(dateProfile, action, currentDate, nowDate, currentViewData.dateProfileGenerator);
    }
    if (action && (action.type === "PREV" || action.type === "NEXT") || !rangeContainsMarker(dateProfile.activeRange, currentDate)) {
      currentDate = dateProfile.currentRange.start;
    }
    let eventSources = isInit ? initEventSources(optionsData.calendarOptions, dateProfile, calendarContext) : reduceEventSources(prevState.eventSources, action, dateProfile, calendarContext);
    let eventStore = isInit ? createEmptyEventStore() : reduceEventStore(prevState.eventStore, action, eventSources, dateProfile, calendarContext);
    let isEventsLoading = computeEventSourcesLoading(eventSources);
    let renderableEventStore = isInit ? createEmptyEventStore() : isEventsLoading && !currentViewData.options.progressiveEventRendering ? prevState.renderableEventStore || eventStore : eventStore;
    let { eventUiSingleBase, selectionConfig } = this.buildViewUiProps(calendarContext);
    let eventUiBySource = this.buildEventUiBySource(eventSources);
    let eventUiBases = isInit ? {} : this.buildEventUiBases(renderableEventStore.defs, eventUiSingleBase, eventUiBySource);
    let newState = {
      dynamicOptionOverrides,
      currentViewType,
      currentDate,
      dateProfile,
      eventSources,
      eventStore,
      renderableEventStore,
      selectionConfig,
      eventUiBases,
      businessHours: this.parseContextBusinessHours(calendarContext),
      dateSelection: isInit ? null : reduceDateSelection(prevState.dateSelection, action),
      eventSelection: isInit ? "" : reduceSelectedEvent(prevState.eventSelection, action),
      eventDrag: isInit ? null : reduceEventDrag(prevState.eventDrag, action),
      eventResize: isInit ? null : reduceEventResize(prevState.eventResize, action),
      nowDate
    };
    let contextAndState = __spreadValues(__spreadValues({}, calendarContext), newState);
    for (let reducer of optionsData.pluginHooks.reducers) {
      Object.assign(newState, reducer(prevState, action, contextAndState));
    }
    let wasLoading = prevState ? computeIsLoading(prevState, calendarContext) : false;
    let isLoading = computeIsLoading(newState, calendarContext);
    if (!wasLoading && isLoading) {
      this.emitter.trigger("loading", true);
    } else if (wasLoading && !isLoading) {
      this.emitter.trigger("loading", false);
    }
    let viewTitle = this.buildTitle(dateProfile, currentViewData.options, optionsData.dateEnv);
    let toolbarProps = this.buildToolbarProps(currentViewData.viewSpec, dateProfile, currentViewData.dateProfileGenerator, currentDate, nowDate, viewTitle);
    let newData = __spreadValues(__spreadValues(__spreadValues({
      viewTitle,
      nowManager: this.nowManager,
      calendarApi: config2.calendarApi,
      dispatch: this.dispatch,
      emitter: this.emitter,
      getCurrentData: this.getCurrentData,
      toolbarProps
    }, optionsData), currentViewData), newState);
    let changeHandlers = optionsData.pluginHooks.optionChangeHandlers;
    let prevCalendarOptions = prevData && prevData.calendarOptions;
    let newCalendarOptions = optionsData.calendarOptions;
    if (prevCalendarOptions && prevCalendarOptions !== newCalendarOptions) {
      if (prevCalendarOptions.timeZone !== newCalendarOptions.timeZone) {
        newState.eventSources = newData.eventSources = reduceEventSourcesNewTimeZone(newData.eventSources, dateProfile, newData);
        newState.eventStore = newData.eventStore = rezoneEventStoreDates(newData.eventStore, prevData.dateEnv, newData.dateEnv);
        newState.renderableEventStore = newData.renderableEventStore = rezoneEventStoreDates(newData.renderableEventStore, prevData.dateEnv, newData.dateEnv);
      }
      for (let optionName in changeHandlers) {
        if (this.optionsForHandling.indexOf(optionName) !== -1 || prevCalendarOptions[optionName] !== newCalendarOptions[optionName]) {
          changeHandlers[optionName](newCalendarOptions[optionName], newData);
        }
      }
    }
    this.optionsForHandling = [];
    return { state: newState, data: newData, calendarContext };
  }
  computeOptionsData(optionOverrides, dynamicOptionOverrides, calendarApi) {
    if (!this.optionsForRefining.length && optionOverrides === this.stableOptionOverrides && dynamicOptionOverrides === this.stableDynamicOptionOverrides) {
      return this.stableCalendarOptionsData;
    }
    let { refinedOptions, pluginHooks, localeDefaults, availableLocaleData } = this.processRawCalendarOptions(optionOverrides, dynamicOptionOverrides);
    let dateEnv = this.buildDateEnv(refinedOptions.timeZone, refinedOptions.locale, refinedOptions.weekNumberCalculation, refinedOptions.firstDay, refinedOptions.weekTextLong, refinedOptions.weekTextShort, pluginHooks, availableLocaleData);
    let viewSpecs = this.buildViewSpecs(pluginHooks.views, this.stableOptionOverrides, this.stableDynamicOptionOverrides);
    let toolbarConfig = this.parseToolbars(refinedOptions, viewSpecs, calendarApi);
    return this.stableCalendarOptionsData = {
      calendarOptions: refinedOptions,
      pluginHooks,
      dateEnv,
      viewSpecs,
      toolbarConfig,
      localeDefaults,
      availableRawLocales: availableLocaleData.map
    };
  }
  // always called from behind a memoizer
  processRawCalendarOptions(optionOverrides, dynamicOptionOverrides) {
    let { locales, locale } = mergeCalendarOptions(BASE_OPTION_DEFAULTS, optionOverrides, dynamicOptionOverrides);
    let availableLocaleData = this.organizeRawLocales(locales);
    let availableRawLocales = availableLocaleData.map;
    let localeDefaults = this.buildLocale(locale || availableLocaleData.defaultCode, availableRawLocales).options;
    let pluginHooks = this.buildPluginHooks(optionOverrides.plugins || [], globalPlugins);
    let refiners = this.currentCalendarOptionsRefiners = __spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues({}, BASE_OPTION_REFINERS), CALENDAR_LISTENER_REFINERS), CALENDAR_ONLY_OPTION_REFINERS), pluginHooks.listenerRefiners), pluginHooks.optionRefiners);
    let raw = mergeCalendarOptions(BASE_OPTION_DEFAULTS, ...pluginHooks.optionDefaults, localeDefaults, filterKnownOptions(mergeCalendarOptions(optionOverrides, dynamicOptionOverrides), refiners));
    let refined = {};
    let currentRaw = this.currentCalendarOptionsInput;
    let currentRefined = this.currentCalendarOptionsRefined;
    let anyChanges = false;
    for (let optionName in raw) {
      if (this.optionsForRefining.indexOf(optionName) === -1 && (raw[optionName] === currentRaw[optionName] || COMPLEX_OPTION_COMPARATORS[optionName] && optionName in currentRaw && COMPLEX_OPTION_COMPARATORS[optionName](currentRaw[optionName], raw[optionName]) || isMergedPropsEqual(currentRaw[optionName], raw[optionName]))) {
        refined[optionName] = currentRefined[optionName];
      } else if (refiners[optionName]) {
        refined[optionName] = refiners[optionName](raw[optionName], optionName);
        anyChanges = true;
      }
    }
    if (anyChanges) {
      this.currentCalendarOptionsInput = raw;
      this.currentCalendarOptionsRefined = refined;
      this.stableOptionOverrides = optionOverrides;
      this.stableDynamicOptionOverrides = dynamicOptionOverrides;
    }
    this.optionsForHandling.push(...this.optionsForRefining);
    this.optionsForRefining = [];
    return {
      rawOptions: this.currentCalendarOptionsInput,
      refinedOptions: this.currentCalendarOptionsRefined,
      pluginHooks,
      availableLocaleData,
      localeDefaults
    };
  }
  _computeCurrentViewData(viewType, optionsData, optionOverrides, dynamicOptionOverrides) {
    let viewSpec = optionsData.viewSpecs[viewType];
    if (!viewSpec) {
      throw new Error(`viewType "${viewType}" is not available. Please make sure you've loaded all neccessary plugins`);
    }
    let { refinedOptions } = this.processRawViewOptions(viewSpec, optionsData.pluginHooks, optionsData.localeDefaults, optionOverrides, dynamicOptionOverrides);
    this.nowManager.handleInput(optionsData.dateEnv, refinedOptions.now);
    let dateProfileGenerator = this.buildDateProfileGenerator({
      dateProfileGeneratorClass: viewSpec.optionDefaults.dateProfileGeneratorClass,
      duration: viewSpec.duration,
      durationUnit: viewSpec.durationUnit,
      usesMinMaxTime: viewSpec.optionDefaults.usesMinMaxTime,
      dateEnv: optionsData.dateEnv,
      calendarApi: this.config.calendarApi,
      slotMinTime: refinedOptions.slotMinTime,
      slotMaxTime: refinedOptions.slotMaxTime,
      showNonCurrentDates: refinedOptions.showNonCurrentDates,
      dayCount: refinedOptions.dayCount,
      dateAlignment: refinedOptions.dateAlignment,
      dateIncrement: refinedOptions.dateIncrement,
      hiddenDays: refinedOptions.hiddenDays,
      weekends: refinedOptions.weekends,
      validRangeInput: refinedOptions.validRange,
      visibleRangeInput: refinedOptions.visibleRange,
      fixedWeekCount: refinedOptions.fixedWeekCount
    });
    let viewApi = this.buildViewApi(viewType, this.getCurrentData, optionsData.dateEnv);
    return { viewSpec, options: refinedOptions, dateProfileGenerator, viewApi };
  }
  processRawViewOptions(viewSpec, pluginHooks, localeDefaults, optionOverrides, dynamicOptionOverrides) {
    let refiners = __spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues(__spreadValues({}, BASE_OPTION_REFINERS), CALENDAR_LISTENER_REFINERS), CALENDAR_ONLY_OPTION_REFINERS), VIEW_ONLY_OPTION_REFINERS), pluginHooks.listenerRefiners), pluginHooks.optionRefiners);
    let raw = mergeCalendarOptions(BASE_OPTION_DEFAULTS, ...pluginHooks.optionDefaults, viewSpec.optionDefaults, localeDefaults, filterKnownOptions(mergeCalendarOptions(optionOverrides, viewSpec.optionOverrides, dynamicOptionOverrides), refiners));
    let refined = {};
    let currentRaw = this.currentViewOptionsInput;
    let currentRefined = this.currentViewOptionsRefined;
    let anyChanges = false;
    for (let optionName in raw) {
      if (raw[optionName] === currentRaw[optionName] || COMPLEX_OPTION_COMPARATORS[optionName] && COMPLEX_OPTION_COMPARATORS[optionName](raw[optionName], currentRaw[optionName]) || isMergedPropsEqual(currentRaw[optionName], raw[optionName])) {
        refined[optionName] = currentRefined[optionName];
      } else {
        if (raw[optionName] === this.currentCalendarOptionsInput[optionName] || COMPLEX_OPTION_COMPARATORS[optionName] && COMPLEX_OPTION_COMPARATORS[optionName](raw[optionName], this.currentCalendarOptionsInput[optionName])) {
          if (optionName in this.currentCalendarOptionsRefined) {
            refined[optionName] = this.currentCalendarOptionsRefined[optionName];
          }
        } else if (refiners[optionName]) {
          refined[optionName] = refiners[optionName](raw[optionName], optionName);
        }
        anyChanges = true;
      }
    }
    if (anyChanges) {
      this.currentViewOptionsInput = raw;
      this.currentViewOptionsRefined = refined;
    }
    return {
      rawOptions: this.currentViewOptionsInput,
      refinedOptions: this.currentViewOptionsRefined
    };
  }
};
function buildDateEnv2(timeZone, explicitLocale, weekNumberCalculation, firstDay, weekTextLong, weekTextShort, pluginHooks, availableLocaleData) {
  let locale = buildLocale(explicitLocale || availableLocaleData.defaultCode, availableLocaleData.map);
  return new DateEnv({
    calendarSystem: "gregory",
    // TODO: make this a setting
    timeZone,
    locale,
    weekNumberCalculation,
    firstDay,
    weekTextLong,
    weekTextShort,
    cmdFormatter: pluginHooks.cmdFormatter
  });
}
function buildDateProfileGenerator(props) {
  let DateProfileGeneratorClass = props.dateProfileGeneratorClass || DateProfileGenerator;
  return new DateProfileGeneratorClass(props);
}
function buildViewApi(type, getCurrentData, dateEnv) {
  return new ViewImpl(type, getCurrentData, dateEnv);
}
function buildEventUiBySource(eventSources) {
  return mapHash(eventSources, (eventSource) => eventSource.ui);
}
function buildEventUiBases(eventDefs, eventUiSingleBase, eventUiBySource) {
  let eventUiBases = {
    "": eventUiSingleBase
    // fallback
  };
  for (let defId in eventDefs) {
    let def = eventDefs[defId];
    if (def.sourceId && eventUiBySource[def.sourceId]) {
      eventUiBases[defId] = eventUiBySource[def.sourceId];
    }
  }
  return eventUiBases;
}
function buildViewUiProps(calendarContext) {
  const { options } = calendarContext;
  return {
    eventUiSingleBase: createEventUi({
      display: options.eventDisplay,
      editable: options.editable,
      // without "event" at start
      startEditable: options.eventStartEditable,
      durationEditable: options.eventDurationEditable,
      constraint: options.eventConstraint,
      overlap: typeof options.eventOverlap === "boolean" ? options.eventOverlap : void 0,
      allow: options.eventAllow
      // color: options.eventColor, // StandardEvent/BgEvent will handle this
      // contrastColor: options.eventContrastColor, // StandardEvent/BgEvent will handle this
      // className: options.eventClass // render hook will handle this
    }, calendarContext),
    selectionConfig: createEventUi({
      constraint: options.selectConstraint,
      overlap: typeof options.selectOverlap === "boolean" ? options.selectOverlap : void 0,
      allow: options.selectAllow
    }, calendarContext)
  };
}
function computeIsLoading(state, context) {
  for (let isLoadingFunc of context.pluginHooks.isLoadingFuncs) {
    if (isLoadingFunc(state)) {
      return true;
    }
  }
  return false;
}
function parseContextBusinessHours(calendarContext) {
  return parseBusinessHours(calendarContext.options.businessHours, calendarContext);
}
var warnedUnknownOptions = {};
function filterKnownOptions(options, optionRefiners) {
  const knownOptions = {};
  for (const optionName in options) {
    if (optionRefiners[optionName]) {
      knownOptions[optionName] = options[optionName];
    } else if (!warnedUnknownOptions[optionName]) {
      warn(`Unknown option \`${optionName}\`.`);
      warnedUnknownOptions[optionName] = true;
    }
  }
  return knownOptions;
}
function buildToolbarProps(viewSpec, dateProfile, dateProfileGenerator, currentDate, nowDate, title) {
  let todayInfo = dateProfileGenerator.build(
    nowDate,
    nowDate,
    void 0,
    /* forceToValid = */
    false
  );
  let prevInfo = dateProfileGenerator.buildPrev(
    dateProfile,
    currentDate,
    nowDate,
    /* forceToValid = */
    false
  );
  let nextInfo = dateProfileGenerator.buildNext(
    dateProfile,
    currentDate,
    nowDate,
    /* forceToValid = */
    false
  );
  return {
    title,
    selectedButton: viewSpec.type,
    navUnit: viewSpec.singleUnit,
    isTodayEnabled: todayInfo.isValid && !rangeContainsMarker(dateProfile.currentRange, nowDate),
    isPrevEnabled: prevInfo.isValid,
    isNextEnabled: nextInfo.isValid
  };
}
var CalendarApiImpl = class {
  getCurrentData() {
    return this.currentDataManager.getCurrentData();
  }
  dispatch(action) {
    this.currentDataManager.dispatch(action);
  }
  get view() {
    return this.getCurrentData().viewApi;
  }
  batchRendering(callback) {
    callback();
  }
  // Options
  // -----------------------------------------------------------------------------------------------------------------
  setOption(name, val) {
    this.dispatch({
      type: "SET_OPTION",
      optionName: name,
      rawOptionValue: val
    });
  }
  getOption(name) {
    return this.currentDataManager.currentCalendarOptionsInput[name];
  }
  getAvailableLocaleCodes() {
    return Object.keys(this.getCurrentData().availableRawLocales);
  }
  // Trigger
  // -----------------------------------------------------------------------------------------------------------------
  on(handlerName, handler) {
    let { currentDataManager } = this;
    if (currentDataManager.currentCalendarOptionsRefiners[handlerName]) {
      currentDataManager.emitter.on(handlerName, handler);
    } else {
      warn(`Unknown listener \`${handlerName}\`.`);
    }
  }
  off(handlerName, handler) {
    this.currentDataManager.emitter.off(handlerName, handler);
  }
  // not meant for public use
  trigger(handlerName, ...args) {
    this.currentDataManager.emitter.trigger(handlerName, ...args);
  }
  // View
  // -----------------------------------------------------------------------------------------------------------------
  changeView(viewType, dateOrRange) {
    this.batchRendering(() => {
      this.unselect();
      if (dateOrRange) {
        if (dateOrRange.start && dateOrRange.end) {
          this.dispatch({
            type: "CHANGE_VIEW_TYPE",
            viewType
          });
          this.dispatch({
            type: "SET_OPTION",
            optionName: "visibleRange",
            rawOptionValue: dateOrRange
          });
        } else {
          let { dateEnv } = this.getCurrentData();
          this.dispatch({
            type: "CHANGE_VIEW_TYPE",
            viewType,
            dateMarker: dateEnv.createMarker(dateOrRange)
          });
        }
      } else {
        this.dispatch({
          type: "CHANGE_VIEW_TYPE",
          viewType
        });
      }
    });
  }
  // Forces navigation to a view for the given date.
  // `viewType` can be a specific view name or a generic one like "week" or "day".
  // needs to change
  zoomTo(dateMarker, viewType) {
    let state = this.getCurrentData();
    let spec;
    viewType = viewType || "day";
    spec = state.viewSpecs[viewType] || this.getUnitViewSpec(viewType);
    this.unselect();
    if (spec) {
      this.dispatch({
        type: "CHANGE_VIEW_TYPE",
        viewType: spec.type,
        dateMarker
      });
    } else {
      this.dispatch({
        type: "CHANGE_DATE",
        dateMarker
      });
    }
  }
  // Given a duration singular unit, like "week" or "day", finds a matching view spec.
  // Preference is given to views that have corresponding buttons.
  getUnitViewSpec(unit) {
    let { viewSpecs, toolbarConfig } = this.getCurrentData();
    let viewTypes = [].concat(toolbarConfig.header ? toolbarConfig.header.viewsWithButtons : [], toolbarConfig.footer ? toolbarConfig.footer.viewsWithButtons : []);
    let i;
    let spec;
    for (let viewType in viewSpecs) {
      viewTypes.push(viewType);
    }
    for (i = 0; i < viewTypes.length; i += 1) {
      spec = viewSpecs[viewTypes[i]];
      if (spec) {
        if (spec.singleUnit === unit) {
          return spec;
        }
      }
    }
    return null;
  }
  // Current Date
  // -----------------------------------------------------------------------------------------------------------------
  prev() {
    this.unselect();
    this.dispatch({ type: "PREV" });
  }
  next() {
    this.unselect();
    this.dispatch({ type: "NEXT" });
  }
  prevYear() {
    let state = this.getCurrentData();
    this.unselect();
    this.dispatch({
      type: "CHANGE_DATE",
      dateMarker: state.dateEnv.addYears(state.currentDate, -1)
    });
  }
  nextYear() {
    let state = this.getCurrentData();
    this.unselect();
    this.dispatch({
      type: "CHANGE_DATE",
      dateMarker: state.dateEnv.addYears(state.currentDate, 1)
    });
  }
  today() {
    let state = this.getCurrentData();
    this.unselect();
    this.dispatch({
      type: "CHANGE_DATE",
      dateMarker: state.nowManager.getDateMarker()
    });
  }
  gotoDate(zonedDateInput) {
    let state = this.getCurrentData();
    this.unselect();
    this.dispatch({
      type: "CHANGE_DATE",
      dateMarker: state.dateEnv.createMarker(zonedDateInput)
    });
  }
  incrementDate(deltaInput) {
    let state = this.getCurrentData();
    let delta = createDuration(deltaInput);
    if (delta) {
      this.unselect();
      this.dispatch({
        type: "CHANGE_DATE",
        dateMarker: state.dateEnv.add(state.currentDate, delta)
      });
    }
  }
  getDate() {
    let state = this.getCurrentData();
    return state.dateEnv.toDate(state.currentDate);
  }
  // Date Formatting Utils
  // -----------------------------------------------------------------------------------------------------------------
  formatDate(d, formatter) {
    let { dateEnv } = this.getCurrentData();
    let dateMeta = dateEnv.createMarkerMeta(d);
    return joinDateTimeFormatParts(dateEnv.formatToParts(dateMeta.marker, createFormatter(formatter), { instantMs: dateMeta.instantMs }));
  }
  // `settings` is for formatter AND isEndExclusive
  formatRange(d0, d1, settings) {
    let { dateEnv } = this.getCurrentData();
    let startMeta = dateEnv.createMarkerMeta(d0);
    let endMeta = dateEnv.createMarkerMeta(d1);
    return joinDateTimeFormatParts(dateEnv.formatRangeToParts(startMeta.marker, endMeta.marker, createFormatter(settings), {
      isEndExclusive: settings.isEndExclusive,
      startInstantMs: startMeta.instantMs,
      endInstantMs: endMeta.instantMs
    }));
  }
  formatIso(d, omitTime) {
    let { dateEnv } = this.getCurrentData();
    return dateEnv.formatIso(dateEnv.createMarker(d), { omitTime });
  }
  // Date Selection / Event Selection / DayClick
  // -----------------------------------------------------------------------------------------------------------------
  select(dateOrObj, endDate) {
    let selectionInput;
    if (endDate == null) {
      if (dateOrObj.start != null) {
        selectionInput = dateOrObj;
      } else {
        selectionInput = {
          start: dateOrObj,
          end: null
        };
      }
    } else {
      selectionInput = {
        start: dateOrObj,
        end: endDate
      };
    }
    let state = this.getCurrentData();
    let selection = parseDateSpan(selectionInput, state.dateEnv, createDuration({ days: 1 }));
    if (selection) {
      this.dispatch({ type: "SELECT_DATES", selection });
      triggerDateSelect(selection, null, state);
    }
  }
  unselect(pev) {
    let state = this.getCurrentData();
    if (state.dateSelection) {
      this.dispatch({ type: "UNSELECT_DATES" });
      triggerDateUnselect(pev, state);
    }
  }
  // Public Events API
  // -----------------------------------------------------------------------------------------------------------------
  addEvent(eventInput, sourceInput) {
    if (eventInput instanceof EventImpl) {
      let def = eventInput._def;
      let instance = eventInput._instance;
      let currentData = this.getCurrentData();
      if (!currentData.eventStore.defs[def.defId]) {
        this.dispatch({
          type: "ADD_EVENTS",
          eventStore: eventTupleToStore({ def, instance })
          // TODO: better util for two args?
        });
        this.triggerEventAdd(eventInput);
      }
      return eventInput;
    }
    let state = this.getCurrentData();
    let eventSource;
    if (sourceInput instanceof EventSourceImpl) {
      eventSource = sourceInput.internalEventSource;
    } else if (typeof sourceInput === "boolean") {
      if (sourceInput) {
        [eventSource] = hashValuesToArray(state.eventSources);
      }
    } else if (sourceInput != null) {
      let sourceApi = this.getEventSourceById(sourceInput);
      if (!sourceApi) {
        warn(`Unknown event source ID \`${sourceInput}\`.`);
        return null;
      }
      eventSource = sourceApi.internalEventSource;
    }
    let tuple = parseEvent(eventInput, eventSource, state, false);
    if (tuple) {
      let newEventApi = new EventImpl(state, tuple.def, tuple.def.recurringDef ? null : tuple.instance);
      this.dispatch({
        type: "ADD_EVENTS",
        eventStore: eventTupleToStore(tuple)
      });
      this.triggerEventAdd(newEventApi);
      return newEventApi;
    }
    return null;
  }
  triggerEventAdd(eventApi) {
    let { emitter } = this.getCurrentData();
    emitter.trigger("eventAdd", {
      event: eventApi,
      relatedEvents: [],
      revert: () => {
        this.dispatch({
          type: "REMOVE_EVENTS",
          eventStore: eventApiToStore(eventApi)
        });
      }
    });
  }
  // TODO: optimize
  getEventById(id) {
    let state = this.getCurrentData();
    let { defs, instances } = state.eventStore;
    id = String(id);
    for (let defId in defs) {
      let def = defs[defId];
      if (def.publicId === id) {
        if (def.recurringDef) {
          return new EventImpl(state, def, null);
        }
        for (let instanceId in instances) {
          let instance = instances[instanceId];
          if (instance.defId === def.defId) {
            return new EventImpl(state, def, instance);
          }
        }
      }
    }
    return null;
  }
  getEvents() {
    let currentData = this.getCurrentData();
    return buildEventApis(currentData.eventStore, currentData);
  }
  removeAllEvents() {
    this.dispatch({ type: "REMOVE_ALL_EVENTS" });
  }
  // Public Event Sources API
  // -----------------------------------------------------------------------------------------------------------------
  getEventSources() {
    let state = this.getCurrentData();
    let sourceHash = state.eventSources;
    let sourceApis = [];
    for (let internalId in sourceHash) {
      sourceApis.push(new EventSourceImpl(state, sourceHash[internalId]));
    }
    return sourceApis;
  }
  getEventSourceById(id) {
    let state = this.getCurrentData();
    let sourceHash = state.eventSources;
    id = String(id);
    for (let sourceId in sourceHash) {
      if (sourceHash[sourceId].publicId === id) {
        return new EventSourceImpl(state, sourceHash[sourceId]);
      }
    }
    return null;
  }
  addEventSource(sourceInput) {
    let state = this.getCurrentData();
    if (sourceInput instanceof EventSourceImpl) {
      if (!state.eventSources[sourceInput.internalEventSource.sourceId]) {
        this.dispatch({
          type: "ADD_EVENT_SOURCES",
          sources: [sourceInput.internalEventSource]
        });
      }
      return sourceInput;
    }
    let eventSource = parseEventSource(sourceInput, state);
    if (eventSource) {
      this.dispatch({ type: "ADD_EVENT_SOURCES", sources: [eventSource] });
      return new EventSourceImpl(state, eventSource);
    }
    return null;
  }
  removeAllEventSources() {
    this.dispatch({ type: "REMOVE_ALL_EVENT_SOURCES" });
  }
  refetchEvents() {
    this.dispatch({ type: "FETCH_EVENT_SOURCES", isRefetch: true });
  }
  // Scroll
  // -----------------------------------------------------------------------------------------------------------------
  scrollToTime(timeInput) {
    let time = createDuration(timeInput);
    if (time) {
      this.trigger("_timeScrollRequest", time);
    }
  }
  // Button State
  // -----------------------------------------------------------------------------------------------------------------
  getButtonState() {
    const currentData = this.getCurrentData();
    const { toolbarProps } = currentData;
    const options = currentData.calendarOptions;
    const buttonConfigs = options.buttons || {};
    const viewSpecs = currentData.viewSpecs;
    const currentUnit = currentData.viewSpec.singleUnit;
    const currentHintOrdinal = [
      currentUnit ? getSingleUnitText(currentUnit, options) : "",
      currentUnit
    ];
    const buttonState = {
      today: {
        text: options.todayText,
        hint: formatWithOrdinals(options.todayHint, currentHintOrdinal, options.todayText),
        isDisabled: !toolbarProps.isTodayEnabled
      },
      prev: {
        text: options.prevText,
        hint: formatWithOrdinals(options.prevHint, currentHintOrdinal, options.prevText),
        isDisabled: !toolbarProps.isPrevEnabled
      },
      next: {
        text: options.nextText,
        hint: formatWithOrdinals(options.nextHint, currentHintOrdinal, options.nextText),
        isDisabled: !toolbarProps.isNextEnabled
      },
      prevYear: {
        text: options.prevYearText,
        hint: formatWithOrdinals(options.prevHint, [options.yearText, "year"], options.prevYearText),
        isDisabled: false
      },
      nextYear: {
        text: options.prevYearText,
        hint: formatWithOrdinals(options.nextHint, [options.yearText, "year"], options.nextYearText),
        isDisabled: false
      }
    };
    for (const viewSpecName in viewSpecs) {
      const viewSpec = viewSpecs[viewSpecName];
      const { singleUnit } = viewSpec;
      const buttonTextKey = viewSpec.optionDefaults.buttonTextKey;
      const buttonText = buttonConfigs[viewSpecName]?.text || (buttonTextKey ? options[buttonTextKey] : "") || (singleUnit ? getSingleUnitText(singleUnit, options) : "") || viewSpecName;
      const buttonHint = formatWithOrdinals(
        options.viewHint,
        [buttonText, viewSpecName],
        // ordinal arguments
        buttonText
      );
      buttonState[viewSpecName] = {
        text: buttonText,
        hint: buttonHint
      };
    }
    return buttonState;
  }
};
function getSingleUnitText(singleUnit, options) {
  return options[singleUnit + "TextLong"] || options[singleUnit + "Text"];
}
var CalendarMediaRoot = class extends C {
  constructor() {
    super(...arguments);
    this.state = {
      forPrint: false
    };
    this.handleBeforePrint = () => {
      flushSyncWithSizeBatching(() => {
        this.setState({ forPrint: true });
      });
    };
    this.handleAfterPrint = () => {
      this.setState({ forPrint: false });
    };
  }
  render() {
    return this.props?.children(this.state.forPrint);
  }
  componentDidMount() {
    const { props } = this;
    const { emitter } = props;
    emitter.on("_beforeprint", this.handleBeforePrint);
    emitter.on("_afterprint", this.handleAfterPrint);
  }
  componentWillUnmount() {
    const { props } = this;
    const { emitter } = props;
    emitter.off("_beforeprint", this.handleBeforePrint);
    emitter.off("_afterprint", this.handleAfterPrint);
  }
};
function computeRootClassName(options, forPrint) {
  let borderlessX = options.borderlessX ?? options.borderless;
  let borderlessTop = options.borderlessTop ?? options.borderless;
  let borderlessBottom = options.borderlessBottom ?? options.borderless;
  const calendarDisplayData = {
    borderlessX: Boolean(borderlessX),
    borderlessTop: Boolean(borderlessTop),
    borderlessBottom: Boolean(borderlessBottom)
  };
  return joinClassNames(generateClassName(options.class, calendarDisplayData), generateClassName(options.className, calendarDisplayData), classNames.borderBoxRoot, classNames.isolate, classNames.flexCol, forPrint ? classNames.calendarPrintRoot : classNames.calendarScreenRoot);
}
var ButtonIcon = class extends BaseComponent {
  render() {
    const { contentGenerator, className } = this.props;
    if (contentGenerator) {
      return u(ContentContainer, { tag: "span", style: { display: "contents" }, attrs: { "aria-hidden": true }, renderProps: {}, generatorName: void 0, customGenerator: contentGenerator });
    }
    if (className !== void 0) {
      return u("span", { "aria-hidden": true, className });
    }
  }
};
var ToolbarSection = class extends BaseComponent {
  render() {
    let { props } = this;
    let { options } = this.context;
    let children = props.widgetGroups.map((widgetGroup) => this.renderWidgetGroup(widgetGroup));
    return k("div", {
      className: generateClassName(options.toolbarSectionClass, { name: props.name })
    }, ...children);
  }
  renderWidgetGroup(widgetGroup) {
    let { props, context } = this;
    let { options } = context;
    let children = [];
    let isOnlyButtons = true;
    let isOnlyView = true;
    for (const widget of widgetGroup) {
      const { name, isView } = widget;
      if (name === "title") {
        isOnlyButtons = false;
      } else if (!isView) {
        isOnlyView = false;
      }
    }
    for (let widget of widgetGroup) {
      let { name, customElement, buttonHint } = widget;
      if (name === "title") {
        children.push(u("div", { role: "heading", "aria-level": options.headingLevel, id: props.titleId, className: joinClassNames(options.toolbarTitleClass), children: props.title }));
      } else if (customElement) {
        children.push(u(ContentContainer, { tag: "span", style: { display: "contents" }, renderProps: {}, generatorName: void 0, customGenerator: customElement }));
      } else {
        let isSelected = name === props.selectedButton;
        let isDisabled = !props.isTodayEnabled && name === "today" || !props.isPrevEnabled && name === "prev" || !props.isNextEnabled && name === "next";
        let buttonDisplay = widget.buttonDisplay ?? options.buttonDisplay;
        if (buttonDisplay === "auto") {
          buttonDisplay = widget.buttonIconContent || widget.buttonIconClass ? "icon" : "text";
        }
        let iconNode;
        if (buttonDisplay !== "text") {
          iconNode = u(ButtonIcon, { className: widget.buttonIconClass, contentGenerator: widget.buttonIconContent });
        }
        let inGroup = widgetGroup.length > 1 && isOnlyButtons;
        let buttonGroup = inGroup ? { hasSelection: isOnlyView } : null;
        let renderProps = {
          name,
          text: widget.buttonText,
          isPrimary: widget.buttonIsPrimary,
          isSelected,
          isDisabled,
          isIconOnly: buttonDisplay === "icon",
          buttonGroup
        };
        children.push(u(ContentContainer, { tag: "button", attrs: __spreadProps(__spreadValues({
          type: "button",
          disabled: isDisabled
        }, isOnlyButtons && isOnlyView ? { "role": "tab", "aria-selected": isSelected } : { "aria-pressed": isSelected }), {
          "aria-label": typeof buttonHint === "function" ? buttonHint(props.navUnit) : buttonHint,
          onClick: widget.buttonClick
        }), className: joinClassNames(generateClassName(options.buttonClass, renderProps), !isDisabled && classNames.cursorPointer, inGroup && joinClassNames(isSelected ? classNames.z1 : classNames.z0, classNames.focusZ2)), renderProps, generatorName: void 0, classNameGenerator: widget.buttonClass, didMount: widget.buttonDidMount, willUnmount: widget.buttonWillUnmount, children: () => buttonDisplay === "text" ? widget.buttonText : buttonDisplay === "icon" ? iconNode : buttonDisplay === "icon-text" ? u(S, { children: [iconNode, widget.buttonText] }) : u(S, { children: [widget.buttonText, iconNode] }) }));
      }
    }
    if (children.length > 1) {
      return k("div", {
        role: isOnlyButtons && isOnlyView ? "tablist" : void 0,
        "aria-label": isOnlyButtons && isOnlyView ? options.viewChangeHint : void 0,
        className: joinClassNames(generateClassName(options.buttonGroupClass, { hasSelection: isOnlyView }), classNames.isolate)
      }, ...children);
    }
    return children[0];
  }
};
var Toolbar = class extends BaseComponent {
  render() {
    let { props } = this;
    let options = this.context.options;
    let { sectionWidgets } = props.model;
    const { borderlessX, borderlessTop, borderlessBottom } = computeViewBorderless(options);
    const toolbarClassOption = props.isHeader ? options.headerToolbarClass : options.footerToolbarClass;
    return u("div", { className: joinClassNames(generateClassName(toolbarClassOption, { borderlessX, borderlessTop, borderlessBottom }), generateClassName(options.toolbarClass, { borderlessX, borderlessTop, borderlessBottom })), children: [this.renderSection("start", sectionWidgets.start), this.renderSection("center", sectionWidgets.center), this.renderSection("end", sectionWidgets.end)] });
  }
  renderSection(name, widgetGroups) {
    let { props } = this;
    return u(ToolbarSection, { name, widgetGroups, title: props.title, titleId: props.titleId, navUnit: props.navUnit, selectedButton: props.selectedButton, isTodayEnabled: props.isTodayEnabled, isPrevEnabled: props.isPrevEnabled, isNextEnabled: props.isNextEnabled }, name);
  }
};
var EventClicking = class extends Interaction {
  constructor(settings) {
    super(settings);
    this.handleSegClick = (ev, segEl) => {
      let { component } = this;
      let { context } = component;
      let eventRange = getElEventRange(segEl);
      if (eventRange && // might be the <div> surrounding the more link
      component.isValidSegDownEl(ev.target)) {
        context.emitter.trigger("eventClick", {
          el: segEl,
          event: new EventImpl(component.context, eventRange.def, eventRange.instance),
          jsEvent: ev,
          // Is this always a mouse event? See #4655
          view: context.viewApi
        });
      }
    };
    this.destroy = listenBySelector(
      settings.el,
      "click",
      `.${classNames.internalEvent}`,
      // on both fg and bg events
      this.handleSegClick
    );
  }
};
var EventHovering = class extends Interaction {
  constructor(settings) {
    super(settings);
    this.handleEventElRemove = (el) => {
      if (el === this.currentSegEl) {
        this.handleSegLeave(null, this.currentSegEl);
      }
    };
    this.handleSegEnter = (ev, segEl) => {
      if (getElEventRange(segEl)) {
        this.currentSegEl = segEl;
        this.triggerEvent("eventMouseEnter", ev, segEl);
      }
    };
    this.handleSegLeave = (ev, segEl) => {
      if (this.currentSegEl) {
        this.currentSegEl = null;
        this.triggerEvent("eventMouseLeave", ev, segEl);
      }
    };
    this.removeHoverListeners = listenToHoverBySelector(
      settings.el,
      `.${classNames.internalEvent}`,
      // on both fg and bg events
      this.handleSegEnter,
      this.handleSegLeave
    );
  }
  destroy() {
    this.removeHoverListeners();
  }
  triggerEvent(publicEvName, ev, segEl) {
    let { component } = this;
    let { context } = component;
    let eventRange = getElEventRange(segEl);
    if (!ev || component.isValidSegDownEl(ev.target)) {
      context.emitter.trigger(publicEvName, {
        el: segEl,
        event: new EventImpl(context, eventRange.def, eventRange.instance),
        jsEvent: ev,
        // Is this always a mouse event? See #4655
        view: context.viewApi
      });
    }
  }
};
var CalendarInner = class extends PureComponent {
  constructor() {
    super(...arguments);
    this.buildViewContext = memoize(buildViewContext);
    this.buildViewPropTransformers = memoize(buildViewPropTransformers);
    this.interactionsStore = {};
    this.calendarInteractions = [];
    this.registerInteractiveComponent = (component, settingsInput) => {
      let settings = parseInteractionSettings(component, settingsInput);
      let DEFAULT_INTERACTIONS = [
        EventClicking,
        EventHovering
      ];
      let interactionClasses = DEFAULT_INTERACTIONS;
      if (!settingsInput.disableHits) {
        interactionClasses = interactionClasses.concat(this.props.pluginHooks.componentInteractions);
      }
      let interactions = interactionClasses.map((TheInteractionClass) => new TheInteractionClass(settings));
      this.interactionsStore[component.uid] = interactions;
      interactionSettingsStore[component.uid] = settings;
    };
    this.unregisterInteractiveComponent = (component) => {
      let listeners = this.interactionsStore[component.uid];
      if (listeners) {
        for (let listener of listeners) {
          listener.destroy();
        }
        delete this.interactionsStore[component.uid];
      }
      delete interactionSettingsStore[component.uid];
    };
  }
  get viewTitleId() {
    return this.props.baseId + "title";
  }
  render() {
    const { props } = this;
    let { toolbarConfig, options } = props;
    let viewHeight;
    let viewHeightLiquid = false;
    let viewAspectRatio;
    if (props.forPrint || getIsHeightAuto(options)) ;
    else if (options.height != null) {
      viewHeightLiquid = true;
    } else if (options.contentHeight != null) {
      viewHeight = options.contentHeight;
    } else {
      viewAspectRatio = Math.max(options.aspectRatio, 0.5);
    }
    let viewContext = this.buildViewContext(props.viewSpec, props.viewApi, props.options, props.dateProfileGenerator, props.dateEnv, props.nowManager, props.pluginHooks, props.dispatch, props.getCurrentData, props.emitter, props.calendarApi, props.baseId, this.registerInteractiveComponent, this.unregisterInteractiveComponent);
    return u(ViewContextType.Provider, { value: viewContext, children: [toolbarConfig.header && u(Toolbar, __spreadValues({ model: toolbarConfig.header, isHeader: true, titleId: this.viewTitleId }, props.toolbarProps)), u("div", { className: joinClassNames(
      classNames.flexCol,
      classNames.rel,
      // prevents browsers' "scroll anchoring behavior", which cause scroll thrashing
      // when clicking "Next" for month-view, because rows would flex-grow while other rows
      // temporarily removed. This behavior probably universally unhelpful for our uses,
      // esp with virtualization, but maybe in future put on more specific row-based parents
      classNames.overflowAnchorNone,
      // workaround for Safari pushing content area extremely wide after returning from
      // print-view. probably a good idea regardless, to circumvent 'auto' dimentions
      classNames.minHeight0,
      viewHeightLiquid && classNames.liquid
    ), style: {
      height: viewHeight,
      aspectRatio: viewAspectRatio != null ? String(viewAspectRatio) : void 0
    }, children: [this.renderView(joinClassNames((viewHeightLiquid || viewHeight) && classNames.liquid, viewAspectRatio != null && classNames.fill, classNames.internalView)), this.buildAppendContent()] }), toolbarConfig.footer && u(Toolbar, __spreadValues({ model: toolbarConfig.footer, isHeader: false }, props.toolbarProps))] });
  }
  renderView(className) {
    const { props } = this;
    const { pluginHooks, viewSpec, toolbarConfig, toolbarProps } = props;
    let viewProps = {
      className,
      dateProfile: props.dateProfile,
      businessHours: props.businessHours,
      eventStore: props.renderableEventStore,
      // !
      eventUiBases: props.eventUiBases,
      dateSelection: props.dateSelection,
      eventSelection: props.eventSelection,
      eventDrag: props.eventDrag,
      eventResize: props.eventResize,
      forPrint: props.forPrint,
      labelId: toolbarConfig.header && toolbarConfig.header.hasTitle ? this.viewTitleId : void 0,
      labelStr: toolbarConfig.header && toolbarConfig.header.hasTitle ? void 0 : toolbarProps.title
    };
    let transformers = this.buildViewPropTransformers(pluginHooks.viewPropsTransformers);
    let contentProps = __spreadProps(__spreadValues({}, props), {
      toolbarProps,
      forPrint: props.forPrint
    });
    for (let transformer of transformers) {
      Object.assign(viewProps, transformer.transform(viewProps, contentProps));
    }
    let ViewComponent = viewSpec.component;
    return u(ViewComponent, __spreadValues({}, viewProps));
  }
  buildAppendContent() {
    const { props } = this;
    return u(S, { children: props.pluginHooks.viewContainerAppends.map((buildAppendContent, i) => u(S, { children: buildAppendContent(props) }, i)) });
  }
  // BE AWARE React StrictMode might execute this twice
  componentDidMount() {
    const { props } = this;
    this.calendarInteractions = props.pluginHooks.calendarInteractions.map((CalendarInteractionClass) => new CalendarInteractionClass(props));
    let { propSetHandlers } = props.pluginHooks;
    for (let propName in propSetHandlers) {
      propSetHandlers[propName](props[propName], props);
    }
    for (let callback of props.pluginHooks.contextInit) {
      callback(props);
    }
  }
  componentDidUpdate(prevProps) {
    const { props } = this;
    let { propSetHandlers } = props.pluginHooks;
    for (let propName in propSetHandlers) {
      if (props[propName] !== prevProps[propName]) {
        propSetHandlers[propName](props[propName], props);
      }
    }
  }
  // BE AWARE React StrictMode might execute this twice
  componentWillUnmount() {
    const { props } = this;
    for (let interaction of this.calendarInteractions) {
      interaction.destroy();
    }
    this.calendarInteractions = [];
    props.emitter.trigger("_unmount");
  }
};
function buildViewPropTransformers(theClasses) {
  return theClasses.map((TheClass) => new TheClass());
}

// node_modules/fullcalendar/chunks/6143324c.js
var Calendar = class extends CalendarApiImpl {
  constructor(el, optionOverrides = {}) {
    super();
    this.baseId = `fc:${guid()}:`;
    this.isRendering = false;
    this.isRendered = false;
    this.customContentRenderId = 0;
    this.currentClassName = "";
    this.currentColorScheme = "";
    this.handleDataChange = (data, actions) => {
      this.currentData = data;
      let renderImmediate = false;
      for (const action of actions) {
        if (action.type === "SET_EVENT_DRAG" || action.type === "UNSET_EVENT_DRAG" || action.type === "SET_EVENT_RESIZE" || action.type === "UNSET_EVENT_RESIZE" || // could happen as a result of a drag or resize and must be part of same sync pipeline
        action.type === "MERGE_EVENTS") {
          renderImmediate = true;
          break;
        }
      }
      this.renderRunner.request(renderImmediate ? void 0 : data.calendarOptions.rerenderDelay);
    };
    this.handleRenderRequest = () => {
      if (this.isRendering) {
        let { currentData } = this;
        this.isRendered = true;
        bn(() => {
          this.vdomRoot.render(u(S, { children: u(RenderId.Provider, { value: this.customContentRenderId, children: u(CalendarMediaRoot, { emitter: currentData.emitter, children: (forPrint) => {
            const options = currentData.calendarOptions;
            const isRtl = options.direction === "rtl";
            const className = computeRootClassName(options, forPrint);
            this.setIsRtl(isRtl);
            this.setClassName(className);
            this.setHeight(options.height);
            this.setColorScheme(options.colorScheme || "");
            return u(CalendarInner, __spreadProps(__spreadValues({}, currentData), { forPrint, baseId: this.baseId }));
          } }) }) }));
        });
      } else if (this.isRendered) {
        this.isRendered = false;
        this.vdomRoot.unmount();
        this.setIsRtl(false);
        this.setClassName("");
        this.setHeight("");
        this.setColorScheme("");
      }
    };
    this.el = el;
    this.vdomRoot = createRoot(el);
    this.renderRunner = new DelayedRunner(this.handleRenderRequest);
    this.dataManager = new CalendarDataManager({
      calendarApi: this,
      onDataChange: this.handleDataChange
    });
    this.currentData = this.dataManager.update(optionOverrides);
  }
  render() {
    let wasRendering = this.isRendering;
    if (!wasRendering) {
      this.isRendering = true;
    } else {
      this.customContentRenderId += 1;
    }
    this.renderRunner.request();
  }
  destroy() {
    if (this.isRendering) {
      this.isRendering = false;
      this.renderRunner.request();
    }
    this.dataManager.destroy();
  }
  batchRendering(func) {
    this.renderRunner.pause("batchRendering");
    func();
    this.renderRunner.resume("batchRendering");
  }
  pauseRendering() {
    this.renderRunner.pause("pauseRendering");
  }
  resumeRendering() {
    this.renderRunner.resume("pauseRendering", true);
  }
  resetOptions(optionOverrides, changedOptionNames) {
    this.currentDataManager.resetOptions(optionOverrides, changedOptionNames);
  }
  setClassName(className) {
    if (className !== this.currentClassName) {
      let { classList } = this.el;
      for (let singleClassName of this.currentClassName.split(" ")) {
        if (singleClassName) {
          classList.remove(singleClassName);
        }
      }
      for (let singleClassName of className.split(" ")) {
        if (singleClassName) {
          classList.add(singleClassName);
        }
      }
      this.currentClassName = className;
    }
  }
  setHeight(height) {
    applyStyleProp(this.el, "height", height);
  }
  setColorScheme(colorScheme) {
    if (colorScheme !== this.currentColorScheme) {
      if (colorScheme) {
        this.el.dataset.colorScheme = colorScheme;
      } else {
        delete this.el.dataset.colorScheme;
      }
      this.currentColorScheme = colorScheme;
    }
  }
  setIsRtl(isRtl) {
    if (isRtl) {
      this.el.dir = "rtl";
    } else {
      this.el.removeAttribute("dir");
    }
  }
};

// node_modules/fullcalendar/protected-api.js
var Store = class {
  constructor() {
    this.handlers = [];
  }
  set(value) {
    this.currentValue = value;
    for (let handler of this.handlers) {
      handler(value);
    }
  }
  subscribe(handler) {
    this.handlers.push(handler);
    if (this.currentValue !== void 0) {
      handler(this.currentValue);
    }
  }
};
var CustomRenderingStore = class extends Store {
  constructor() {
    super(...arguments);
    this.map = /* @__PURE__ */ new Map();
  }
  // for consistent order
  handle(customRendering) {
    const { map } = this;
    let updated = false;
    if (customRendering.isActive) {
      map.set(customRendering.id, customRendering);
      updated = true;
    } else if (map.has(customRendering.id)) {
      map.delete(customRendering.id);
      updated = true;
    }
    if (updated) {
      this.set(map);
    }
  }
};

// node_modules/@fullcalendar/angular/fesm2022/fullcalendar-angular.mjs
var _c0 = ["*"];
var _c1 = ["wrapperEl"];
var _c2 = (a0) => ({
  $implicit: a0
});
var _c3 = ["allDayHeaderContent"];
var _c4 = ["dayCellTopContent"];
var _c5 = ["dayHeaderContent"];
var _c6 = ["eventContent"];
var _c7 = ["inlineWeekNumberContent"];
var _c8 = ["listDayHeaderContent"];
var _c9 = ["moreLinkContent"];
var _c10 = ["noEventsContent"];
var _c11 = ["nowIndicatorHeaderContent"];
var _c12 = ["nowIndicatorLineContent"];
var _c13 = ["popoverCloseContent"];
var _c14 = ["resourceCellContent"];
var _c15 = ["resourceColumnHeaderContent"];
var _c16 = ["resourceDayHeaderContent"];
var _c17 = ["resourceExpanderContent"];
var _c18 = ["resourceGroupHeaderContent"];
var _c19 = ["resourceGroupLaneContent"];
var _c20 = ["resourceLaneBottomContent"];
var _c21 = ["resourceLaneTopContent"];
var _c22 = ["rowEventAfterContent"];
var _c23 = ["rowEventBeforeContent"];
var _c24 = ["slotHeaderContent"];
var _c25 = ["weekNumberHeaderContent"];
function FullCalendarComponent_transport_container_1_Template(rf, ctx) {
  if (rf & 1) {
    ɵɵelement(0, "transport-container", 1);
  }
  if (rf & 2) {
    const customRendering_r1 = ctx.$implicit;
    ɵɵproperty("containerEl", customRendering_r1.containerEl)("template", customRendering_r1.generatorMeta)("renderProps", customRendering_r1.renderProps);
  }
}
var OPTION_IS_DEEP = {
  headerToolbar: true,
  footerToolbar: true,
  events: true,
  eventSources: true,
  resources: true
};
var OPTION_INPUT_NAMES = ["events", "eventSources", "resources"];
var hasOwnProperty = Object.prototype.hasOwnProperty;
function deepCopy(input) {
  if (Array.isArray(input)) {
    return input.map(deepCopy);
  } else if (input instanceof Date) {
    return new Date(input.valueOf());
  } else if (typeof input === "object" && input) {
    return mapHash2(input, deepCopy);
  } else {
    return input;
  }
}
function mapHash2(input, func) {
  const output = {};
  for (const key in input) {
    if (hasOwnProperty.call(input, key)) {
      output[key] = func(input[key], key);
    }
  }
  return output;
}
function deepEqual(a, b) {
  if (a === b) return true;
  if (a && b && typeof a == "object" && typeof b == "object") {
    if (a.constructor !== b.constructor) return false;
    var length, i, keys;
    if (Array.isArray(a)) {
      length = a.length;
      if (length != b.length) return false;
      for (i = length; i-- !== 0; ) if (!deepEqual(a[i], b[i])) return false;
      return true;
    }
    if (a.constructor === RegExp) return a.source === b.source && a.flags === b.flags;
    if (a.valueOf !== Object.prototype.valueOf) return a.valueOf() === b.valueOf();
    if (a.toString !== Object.prototype.toString) return a.toString() === b.toString();
    keys = Object.keys(a);
    length = keys.length;
    if (length !== Object.keys(b).length) return false;
    for (i = length; i-- !== 0; ) if (!Object.prototype.hasOwnProperty.call(b, keys[i])) return false;
    for (i = length; i-- !== 0; ) {
      var key = keys[i];
      if (!deepEqual(a[key], b[key])) return false;
    }
    return true;
  }
  return a !== a && b !== b;
}
var dummyContainer = typeof document !== "undefined" ? document.createDocumentFragment() : null;
var _OffscreenFragmentComponent = class _OffscreenFragmentComponent {
  constructor(element) {
    this.element = element;
  }
  ngAfterViewInit() {
    if (dummyContainer) {
      dummyContainer.appendChild(this.element.nativeElement);
    }
  }
  // invoked BEFORE component removed from DOM
  ngOnDestroy() {
    if (dummyContainer) {
      dummyContainer.removeChild(this.element.nativeElement);
    }
  }
};
_OffscreenFragmentComponent.ɵfac = function OffscreenFragmentComponent_Factory(__ngFactoryType__) {
  return new (__ngFactoryType__ || _OffscreenFragmentComponent)(ɵɵdirectiveInject(ElementRef));
};
_OffscreenFragmentComponent.ɵcmp = ɵɵdefineComponent({
  type: _OffscreenFragmentComponent,
  selectors: [["offscreen-fragment"]],
  standalone: false,
  ngContentSelectors: _c0,
  decls: 1,
  vars: 0,
  template: function OffscreenFragmentComponent_Template(rf, ctx) {
    if (rf & 1) {
      ɵɵprojectionDef();
      ɵɵprojection(0);
    }
  },
  encapsulation: 2
});
var OffscreenFragmentComponent = _OffscreenFragmentComponent;
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(OffscreenFragmentComponent, [{
    type: Component,
    args: [{
      selector: "offscreen-fragment",
      template: "<ng-content></ng-content>",
      encapsulation: ViewEncapsulation.None,
      changeDetection: ChangeDetectionStrategy.Default
    }]
  }], function() {
    return [{
      type: ElementRef
    }];
  }, null);
})();
var _TransportContainerComponent = class _TransportContainerComponent {
  ngAfterViewInit() {
    this.attachWrapperEl();
  }
  ngOnChanges(changes) {
    if (changes["containerEl"] && this.wrapperElRef) {
      this.attachWrapperEl();
    }
  }
  // Keep Preact's container in place and move only Angular's boxless wrapper into it.
  attachWrapperEl() {
    const wrapperEl = this.wrapperElRef?.nativeElement;
    if (wrapperEl && wrapperEl.parentNode !== this.containerEl) {
      this.containerEl.appendChild(wrapperEl);
    }
  }
};
_TransportContainerComponent.ɵfac = function TransportContainerComponent_Factory(__ngFactoryType__) {
  return new (__ngFactoryType__ || _TransportContainerComponent)();
};
_TransportContainerComponent.ɵcmp = ɵɵdefineComponent({
  type: _TransportContainerComponent,
  selectors: [["transport-container"]],
  viewQuery: function TransportContainerComponent_Query(rf, ctx) {
    if (rf & 1) {
      ɵɵviewQuery(_c1, 5);
    }
    if (rf & 2) {
      let _t;
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.wrapperElRef = _t.first);
    }
  },
  inputs: {
    containerEl: "containerEl",
    template: "template",
    renderProps: "renderProps"
  },
  standalone: false,
  features: [ɵɵNgOnChangesFeature],
  decls: 3,
  vars: 4,
  consts: [["wrapperEl", ""], [2, "display", "contents"], [3, "ngTemplateOutlet", "ngTemplateOutletContext"]],
  template: function TransportContainerComponent_Template(rf, ctx) {
    if (rf & 1) {
      ɵɵelementStart(0, "div", 1, 0);
      ɵɵelementContainer(2, 2);
      ɵɵelementEnd();
    }
    if (rf & 2) {
      ɵɵadvance(2);
      ɵɵproperty("ngTemplateOutlet", ctx.template)("ngTemplateOutletContext", ɵɵpureFunction1(2, _c2, ctx.renderProps));
    }
  },
  dependencies: [NgTemplateOutlet],
  encapsulation: 2
});
var TransportContainerComponent = _TransportContainerComponent;
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(TransportContainerComponent, [{
    type: Component,
    args: [{
      selector: "transport-container",
      encapsulation: ViewEncapsulation.None,
      changeDetection: ChangeDetectionStrategy.Default,
      template: '<div #wrapperEl style="display: contents">\n  <ng-container\n    [ngTemplateOutlet]="template"\n    [ngTemplateOutletContext]="{ $implicit: renderProps }"\n  ></ng-container>\n</div>\n'
    }]
  }], null, {
    containerEl: [{
      type: Input
    }],
    template: [{
      type: Input
    }],
    renderProps: [{
      type: Input
    }],
    wrapperElRef: [{
      type: ViewChild,
      args: ["wrapperEl"]
    }]
  });
})();
var _FullCalendarComponent = class _FullCalendarComponent {
  constructor(element, changeDetector) {
    this.element = element;
    this.calendar = null;
    this.optionSnapshot = {};
    this.customRenderingMap = /* @__PURE__ */ new Map();
    const customRenderingStore = new CustomRenderingStore();
    customRenderingStore.subscribe((customRenderingMap) => {
      this.customRenderingMap = customRenderingMap;
      this.customRenderingArray = void 0;
      changeDetector.detectChanges();
    });
    this.handleCustomRendering = customRenderingStore.handle.bind(customRenderingStore);
  }
  ngAfterViewInit() {
    const {
      deepChangeDetection
    } = this;
    const options = __spreadValues(__spreadValues({}, this.options), this.buildInputOptions());
    this.optionSnapshot = mapHash2(options, (optionVal, optionName) => deepChangeDetection && OPTION_IS_DEEP[optionName] ? deepCopy(optionVal) : optionVal);
    const calendarEl = this.element.nativeElement;
    const calendar = this.calendar = new Calendar(calendarEl, __spreadValues(__spreadValues({}, options), this.buildExtraOptions()));
    const ionContent = calendarEl.closest("ion-content");
    if (ionContent && ionContent.componentOnReady) {
      ionContent.componentOnReady().then(() => {
        window.requestAnimationFrame(() => {
          calendar.render();
        });
      });
    } else {
      calendar.render();
    }
  }
  /*
  allows us to manually detect complex input changes, internal mutations to certain options.
  called before ngOnChanges. called much more often than ngOnChanges.
  */
  ngDoCheck() {
    if (this.calendar) {
      const {
        deepChangeDetection,
        optionSnapshot
      } = this;
      const newOptions = __spreadValues(__spreadValues({}, this.options), this.buildInputOptions());
      const newProcessedOptions = {};
      const changedOptionNames = [];
      for (const optionName in newOptions) {
        if (newOptions.hasOwnProperty(optionName)) {
          let optionVal = newOptions[optionName];
          if (deepChangeDetection && OPTION_IS_DEEP[optionName]) {
            if (!deepEqual(optionSnapshot[optionName], optionVal)) {
              optionSnapshot[optionName] = deepCopy(optionVal);
              changedOptionNames.push(optionName);
            }
          } else {
            if (optionSnapshot[optionName] !== optionVal) {
              optionSnapshot[optionName] = optionVal;
              changedOptionNames.push(optionName);
            }
          }
          newProcessedOptions[optionName] = optionVal;
        }
      }
      const oldOptionNames = Object.keys(optionSnapshot);
      for (const optionName of oldOptionNames) {
        if (!(optionName in newOptions)) {
          delete optionSnapshot[optionName];
          changedOptionNames.push(optionName);
        }
      }
      if (changedOptionNames.length) {
        this.calendar.pauseRendering();
        this.calendar.resetOptions(__spreadValues(__spreadValues({}, newProcessedOptions), this.buildExtraOptions()), changedOptionNames);
      }
    }
  }
  ngAfterContentChecked() {
    if (this.calendar) {
      this.calendar.resumeRendering();
    }
  }
  ngOnDestroy() {
    if (this.calendar) {
      this.calendar.destroy();
      this.calendar = null;
    }
  }
  get customRenderings() {
    return this.customRenderingArray || (this.customRenderingArray = [...this.customRenderingMap.values()]);
  }
  getApi() {
    return this.calendar;
  }
  buildInputOptions() {
    const options = {};
    for (const inputName of OPTION_INPUT_NAMES) {
      const inputValue = this[inputName];
      if (inputValue != null) {
        options[inputName] = inputValue;
      }
    }
    return options;
  }
  buildExtraOptions() {
    return {
      handleCustomRendering: this.handleCustomRendering,
      customRenderingMetaMap: this
    };
  }
  // for `trackBy` in loop
  trackCustomRendering(index, customRendering) {
    return customRendering.id;
  }
};
_FullCalendarComponent.ɵfac = function FullCalendarComponent_Factory(__ngFactoryType__) {
  return new (__ngFactoryType__ || _FullCalendarComponent)(ɵɵdirectiveInject(ElementRef), ɵɵdirectiveInject(ChangeDetectorRef));
};
_FullCalendarComponent.ɵcmp = ɵɵdefineComponent({
  type: _FullCalendarComponent,
  selectors: [["full-calendar"]],
  contentQueries: function FullCalendarComponent_ContentQueries(rf, ctx, dirIndex) {
    if (rf & 1) {
      ɵɵcontentQuery(dirIndex, _c3, 7);
      ɵɵcontentQuery(dirIndex, _c4, 7);
      ɵɵcontentQuery(dirIndex, _c5, 7);
      ɵɵcontentQuery(dirIndex, _c6, 7);
      ɵɵcontentQuery(dirIndex, _c7, 7);
      ɵɵcontentQuery(dirIndex, _c8, 7);
      ɵɵcontentQuery(dirIndex, _c9, 7);
      ɵɵcontentQuery(dirIndex, _c10, 7);
      ɵɵcontentQuery(dirIndex, _c11, 7);
      ɵɵcontentQuery(dirIndex, _c12, 7);
      ɵɵcontentQuery(dirIndex, _c13, 7);
      ɵɵcontentQuery(dirIndex, _c14, 7);
      ɵɵcontentQuery(dirIndex, _c15, 7);
      ɵɵcontentQuery(dirIndex, _c16, 7);
      ɵɵcontentQuery(dirIndex, _c17, 7);
      ɵɵcontentQuery(dirIndex, _c18, 7);
      ɵɵcontentQuery(dirIndex, _c19, 7);
      ɵɵcontentQuery(dirIndex, _c20, 7);
      ɵɵcontentQuery(dirIndex, _c21, 7);
      ɵɵcontentQuery(dirIndex, _c22, 7);
      ɵɵcontentQuery(dirIndex, _c23, 7);
      ɵɵcontentQuery(dirIndex, _c24, 7);
      ɵɵcontentQuery(dirIndex, _c25, 7);
    }
    if (rf & 2) {
      let _t;
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.allDayHeaderContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.dayCellTopContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.dayHeaderContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.eventContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.inlineWeekNumberContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.listDayHeaderContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.moreLinkContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.noEventsContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.nowIndicatorHeaderContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.nowIndicatorLineContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.popoverCloseContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.resourceCellContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.resourceColumnHeaderContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.resourceDayHeaderContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.resourceExpanderContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.resourceGroupHeaderContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.resourceGroupLaneContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.resourceLaneBottomContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.resourceLaneTopContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.rowEventAfterContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.rowEventBeforeContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.slotHeaderContent = _t.first);
      ɵɵqueryRefresh(_t = ɵɵloadQuery()) && (ctx.weekNumberHeaderContent = _t.first);
    }
  },
  inputs: {
    options: "options",
    deepChangeDetection: "deepChangeDetection",
    events: "events",
    eventSources: "eventSources",
    resources: "resources"
  },
  standalone: false,
  decls: 2,
  vars: 2,
  consts: [[3, "containerEl", "template", "renderProps", 4, "ngFor", "ngForOf", "ngForTrackBy"], [3, "containerEl", "template", "renderProps"]],
  template: function FullCalendarComponent_Template(rf, ctx) {
    if (rf & 1) {
      ɵɵelementStart(0, "offscreen-fragment");
      ɵɵtemplate(1, FullCalendarComponent_transport_container_1_Template, 1, 3, "transport-container", 0);
      ɵɵelementEnd();
    }
    if (rf & 2) {
      ɵɵadvance();
      ɵɵproperty("ngForOf", ctx.customRenderings)("ngForTrackBy", ctx.trackCustomRendering);
    }
  },
  dependencies: [NgForOf, OffscreenFragmentComponent, TransportContainerComponent],
  encapsulation: 2
});
var FullCalendarComponent = _FullCalendarComponent;
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(FullCalendarComponent, [{
    type: Component,
    args: [{
      selector: "full-calendar",
      template: `
    <offscreen-fragment>
      <transport-container *ngFor="let customRendering of customRenderings; trackBy:trackCustomRendering"
        [containerEl]="customRendering.containerEl"
        [template]="customRendering.generatorMeta"
        [renderProps]="customRendering.renderProps"
      ></transport-container>
    </offscreen-fragment>
  `,
      encapsulation: ViewEncapsulation.None,
      changeDetection: ChangeDetectionStrategy.Default
    }]
  }], function() {
    return [{
      type: ElementRef
    }, {
      type: ChangeDetectorRef
    }];
  }, {
    options: [{
      type: Input
    }],
    deepChangeDetection: [{
      type: Input
    }],
    events: [{
      type: Input
    }],
    eventSources: [{
      type: Input
    }],
    resources: [{
      type: Input
    }],
    allDayHeaderContent: [{
      type: ContentChild,
      args: ["allDayHeaderContent", {
        static: true
      }]
    }],
    dayCellTopContent: [{
      type: ContentChild,
      args: ["dayCellTopContent", {
        static: true
      }]
    }],
    dayHeaderContent: [{
      type: ContentChild,
      args: ["dayHeaderContent", {
        static: true
      }]
    }],
    eventContent: [{
      type: ContentChild,
      args: ["eventContent", {
        static: true
      }]
    }],
    inlineWeekNumberContent: [{
      type: ContentChild,
      args: ["inlineWeekNumberContent", {
        static: true
      }]
    }],
    listDayHeaderContent: [{
      type: ContentChild,
      args: ["listDayHeaderContent", {
        static: true
      }]
    }],
    moreLinkContent: [{
      type: ContentChild,
      args: ["moreLinkContent", {
        static: true
      }]
    }],
    noEventsContent: [{
      type: ContentChild,
      args: ["noEventsContent", {
        static: true
      }]
    }],
    nowIndicatorHeaderContent: [{
      type: ContentChild,
      args: ["nowIndicatorHeaderContent", {
        static: true
      }]
    }],
    nowIndicatorLineContent: [{
      type: ContentChild,
      args: ["nowIndicatorLineContent", {
        static: true
      }]
    }],
    popoverCloseContent: [{
      type: ContentChild,
      args: ["popoverCloseContent", {
        static: true
      }]
    }],
    resourceCellContent: [{
      type: ContentChild,
      args: ["resourceCellContent", {
        static: true
      }]
    }],
    resourceColumnHeaderContent: [{
      type: ContentChild,
      args: ["resourceColumnHeaderContent", {
        static: true
      }]
    }],
    resourceDayHeaderContent: [{
      type: ContentChild,
      args: ["resourceDayHeaderContent", {
        static: true
      }]
    }],
    resourceExpanderContent: [{
      type: ContentChild,
      args: ["resourceExpanderContent", {
        static: true
      }]
    }],
    resourceGroupHeaderContent: [{
      type: ContentChild,
      args: ["resourceGroupHeaderContent", {
        static: true
      }]
    }],
    resourceGroupLaneContent: [{
      type: ContentChild,
      args: ["resourceGroupLaneContent", {
        static: true
      }]
    }],
    resourceLaneBottomContent: [{
      type: ContentChild,
      args: ["resourceLaneBottomContent", {
        static: true
      }]
    }],
    resourceLaneTopContent: [{
      type: ContentChild,
      args: ["resourceLaneTopContent", {
        static: true
      }]
    }],
    rowEventAfterContent: [{
      type: ContentChild,
      args: ["rowEventAfterContent", {
        static: true
      }]
    }],
    rowEventBeforeContent: [{
      type: ContentChild,
      args: ["rowEventBeforeContent", {
        static: true
      }]
    }],
    slotHeaderContent: [{
      type: ContentChild,
      args: ["slotHeaderContent", {
        static: true
      }]
    }],
    weekNumberHeaderContent: [{
      type: ContentChild,
      args: ["weekNumberHeaderContent", {
        static: true
      }]
    }]
  });
})();
var _FullCalendarModule = class _FullCalendarModule {
};
_FullCalendarModule.ɵfac = function FullCalendarModule_Factory(__ngFactoryType__) {
  return new (__ngFactoryType__ || _FullCalendarModule)();
};
_FullCalendarModule.ɵmod = ɵɵdefineNgModule({
  type: _FullCalendarModule,
  declarations: [FullCalendarComponent, OffscreenFragmentComponent, TransportContainerComponent],
  imports: [CommonModule],
  exports: [FullCalendarComponent]
});
_FullCalendarModule.ɵinj = ɵɵdefineInjector({
  imports: [CommonModule]
});
var FullCalendarModule = _FullCalendarModule;
(() => {
  (typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(FullCalendarModule, [{
    type: NgModule,
    args: [{
      declarations: [FullCalendarComponent, OffscreenFragmentComponent, TransportContainerComponent],
      imports: [CommonModule],
      exports: [FullCalendarComponent]
    }]
  }], null, null);
})();
export {
  CalendarController,
  FullCalendarComponent,
  FullCalendarModule,
  JsonRequestError,
  formatDate,
  formatRange,
  globalLocales,
  globalPlugins,
  joinClassNames,
  sliceEvents,
  version
};
//# sourceMappingURL=@fullcalendar_angular.js.map
