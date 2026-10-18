import {
  BaseComponent,
  DayGridHeaderRows,
  DayGridLayoutPrint,
  DayGridRows,
  RefMap,
  Ruler,
  Scroller,
  ViewContainer,
  afterSize,
  computeColWidth,
  computeTopFromDate,
  dayMicroWidth,
  generateClassName,
  getFooterScrollbarSticky,
  getIsHeightAuto,
  getScrollerSyncerClass,
  getTableHeaderSticky,
  setRef,
  watchHeight
} from "./chunk-EUK7ARAP.js";
import {
  classNames,
  computeViewBorderless
} from "./chunk-3WFAPTZZ.js";
import {
  M,
  S,
  u
} from "./chunk-GOSSR2CB.js";
import {
  joinClassNames
} from "./chunk-3AK7CWDL.js";
import {
  __spreadProps,
  __spreadValues
} from "./chunk-WDMUDEB6.js";

// node_modules/fullcalendar/chunks/64c4ade2.js
var DayGridHeader = class extends BaseComponent {
  render() {
    const { props } = this;
    return u("div", { role: "rowgroup", className: joinClassNames(props.className, classNames.flexCol, props.width == null && classNames.liquid), style: {
      width: props.width
    }, children: u(DayGridHeaderRows, { headerTiers: props.headerTiers, colWidth: props.colWidth, viewportWidth: props.viewportWidth, cellIsNarrow: props.cellIsNarrow, cellIsMicro: props.cellIsMicro }) });
  }
};
var DayGridLayoutNormal = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.state = {};
    this.handleScroller = (scroller) => {
      setRef(this.props.scrollerRef, scroller);
    };
    this.handleTotalWidth = (totalWidth) => {
      if (this._isUnmounting)
        return;
      this.setState({ totalWidth });
    };
    this.handleClientWidth = (clientWidth) => {
      if (this._isUnmounting)
        return;
      this.setState({ clientWidth });
    };
  }
  render() {
    const { props, state, context } = this;
    const { options } = context;
    const { borderlessX, borderlessTop, borderlessBottom } = computeViewBorderless(options);
    const { totalWidth, clientWidth } = state;
    let endScrollbarWidth = totalWidth != null && clientWidth != null ? totalWidth - clientWidth : void 0;
    if (endScrollbarWidth < 3) {
      endScrollbarWidth = 0;
    }
    const verticalScrollbars = !props.forPrint && !getIsHeightAuto(options);
    const tableHeaderSticky = !props.forPrint && getTableHeaderSticky(options);
    const colCount = props.cellRows[0].length;
    const measuredColWidth = clientWidth != null ? clientWidth / colCount : void 0;
    const cellIsMicro = measuredColWidth != null && measuredColWidth <= dayMicroWidth;
    const cellIsNarrow = cellIsMicro || measuredColWidth != null && measuredColWidth <= options.dayNarrowWidth;
    if (props.forPrint) {
      return u(DayGridLayoutPrint, { dateProfile: props.dateProfile, todayRange: props.todayRange, cellRows: props.cellRows, headerTiers: props.headerTiers, showHeader: Boolean(options.dayHeaders), fgEventSegs: props.fgEventSegs, bgEventSegs: props.bgEventSegs, businessHourSegs: props.businessHourSegs, eventSelection: props.eventSelection, dayMaxEventRows: options.dayMaxEventRows, borderlessX, borderlessTop, borderlessBottom, multiMonthColumns: 0, visibleWidth: totalWidth, cellIsNarrow, cellIsMicro, rowHeightRefMap: props.rowHeightRefMap });
    }
    return u(S, { children: [options.dayHeaders && u("div", { className: joinClassNames(generateClassName(options.tableHeaderClass, {
      isSticky: tableHeaderSticky,
      borderlessX,
      borderlessTop,
      borderlessBottom,
      multiMonthColumns: 0
    }), classNames.flexCol, tableHeaderSticky && classNames.tableHeaderSticky), children: [u("div", { className: classNames.flexRow, children: [u(DayGridHeader, { headerTiers: props.headerTiers, cellIsNarrow, cellIsMicro }), Boolean(endScrollbarWidth) && u("div", { className: joinClassNames(generateClassName(options.fillerClass, { inTableHeader: true }), classNames.borderlessY, classNames.borderlessEnd), style: { minWidth: endScrollbarWidth } })] }), u("div", { className: generateClassName(options.dayHeaderDividerClass, {
      isSticky: tableHeaderSticky,
      multiMonthColumns: 0,
      options: { allDaySlot: Boolean(options.allDaySlot) }
    }) })] }), u(Scroller, { vertical: verticalScrollbars, className: joinClassNames(
      generateClassName(options.tableBodyClass, {
        borderlessX,
        borderlessTop,
        borderlessBottom,
        multiMonthColumns: 0
      }),
      // HACK for Safari. Can't do break-inside:avoid with flexbox items, likely b/c it's not standard:
      // https://stackoverflow.com/a/60256345
      !props.forPrint && classNames.flexCol,
      verticalScrollbars && classNames.liquid
    ), ref: this.handleScroller, clientWidthRef: this.handleClientWidth, children: u(DayGridRows, {
      dateProfile: props.dateProfile,
      todayRange: props.todayRange,
      cellRows: props.cellRows,
      forPrint: props.forPrint,
      isHitComboAllowed: props.isHitComboAllowed,
      className: classNames.grow,
      dayMaxEvents: props.forPrint ? void 0 : options.dayMaxEvents,
      dayMaxEventRows: options.dayMaxEventRows,
      // content
      fgEventSegs: props.fgEventSegs,
      bgEventSegs: props.bgEventSegs,
      businessHourSegs: props.businessHourSegs,
      dateSelectionSegs: props.dateSelectionSegs,
      eventDrag: props.eventDrag,
      eventResize: props.eventResize,
      eventSelection: props.eventSelection,
      // dimensions
      visibleWidth: totalWidth,
      cellIsNarrow,
      cellIsMicro,
      // refs
      rowHeightRefMap: props.rowHeightRefMap
    }) }), u(Ruler, { widthRef: this.handleTotalWidth })] });
  }
  componentDidMount() {
    this._isUnmounting = false;
  }
  componentWillUnmount() {
    this._isUnmounting = true;
  }
};
var FooterScrollbar = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.rootElRef = M();
  }
  render() {
    const { props } = this;
    return u("div", { ref: this.rootElRef, className: joinClassNames(classNames.footerScrollbar, props.isSticky && classNames.footerScrollbarSticky), children: u(Scroller, { horizontal: true, ref: props.scrollerRef, children: u("div", { style: { minWidth: props.canvasWidth } }) }) });
  }
  componentDidMount() {
    this._isUnmounting = false;
    this.disconnectHeight = watchHeight(this.rootElRef.current, (height) => {
      if (this._isUnmounting)
        return;
      setRef(this.props.scrollbarWidthRef, height);
    });
  }
  componentWillUnmount() {
    this._isUnmounting = true;
    this.disconnectHeight();
    setRef(this.props.scrollbarWidthRef, null);
  }
};
var DayGridLayoutPannable = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.state = {};
    this.headerScrollerRef = M();
    this.bodyScrollerRef = M();
    this.footerScrollerRef = M();
    this.handleTotalWidth = (totalWidth) => {
      if (this._isUnmounting)
        return;
      this.setState({ totalWidth });
    };
    this.handleClientWidth = (clientWidth) => {
      if (this._isUnmounting)
        return;
      this.setState({ clientWidth });
    };
  }
  render() {
    const { props, state, context } = this;
    const { options } = context;
    const { borderlessX, borderlessTop, borderlessBottom } = computeViewBorderless(options);
    const { totalWidth, clientWidth } = state;
    const endScrollbarWidth = totalWidth != null && clientWidth != null ? totalWidth - clientWidth : void 0;
    const verticalScrollbars = !props.forPrint && !getIsHeightAuto(options);
    const tableHeaderSticky = !props.forPrint && getTableHeaderSticky(options);
    const footerScrollbarSticky = !props.forPrint && getFooterScrollbarSticky(options);
    const colCount = props.cellRows[0].length;
    const [canvasWidth, appliedColWidth] = computeColWidth(colCount, props.dayMinWidth, clientWidth);
    const measuredColWidth = appliedColWidth ?? (clientWidth != null ? clientWidth / colCount : void 0);
    const cellIsMicro = measuredColWidth != null && measuredColWidth <= dayMicroWidth;
    const cellIsNarrow = cellIsMicro || measuredColWidth != null && measuredColWidth <= options.dayNarrowWidth;
    if (props.forPrint) {
      return u(DayGridLayoutPrint, { dateProfile: props.dateProfile, todayRange: props.todayRange, cellRows: props.cellRows, headerTiers: props.headerTiers, showHeader: Boolean(options.dayHeaders), fgEventSegs: props.fgEventSegs, bgEventSegs: props.bgEventSegs, businessHourSegs: props.businessHourSegs, eventSelection: props.eventSelection, dayMaxEventRows: options.dayMaxEventRows, borderlessX, borderlessTop, borderlessBottom, multiMonthColumns: 0, visibleWidth: totalWidth, cellIsNarrow, cellIsMicro, rowHeightRefMap: props.rowHeightRefMap });
    }
    return u(S, { children: [options.dayHeaders && u("div", { className: joinClassNames(generateClassName(options.tableHeaderClass, {
      isSticky: tableHeaderSticky,
      borderlessX,
      borderlessTop,
      borderlessBottom,
      multiMonthColumns: 0
    }), classNames.flexCol, tableHeaderSticky && classNames.tableHeaderSticky), children: [u(Scroller, { horizontal: true, hideScrollbars: true, className: classNames.flexRow, ref: this.headerScrollerRef, children: [u(DayGridHeader, { headerTiers: props.headerTiers, colWidth: appliedColWidth, viewportWidth: clientWidth, width: canvasWidth, cellIsNarrow, cellIsMicro }), Boolean(endScrollbarWidth) && u("div", { className: joinClassNames(generateClassName(options.fillerClass, { inTableHeader: true }), classNames.borderlessY, classNames.borderlessEnd), style: { minWidth: endScrollbarWidth } })] }), u("div", { className: generateClassName(options.dayHeaderDividerClass, {
      isSticky: tableHeaderSticky,
      multiMonthColumns: 0,
      options: { allDaySlot: Boolean(options.allDaySlot) }
    }) })] }), u(Scroller, {
      vertical: verticalScrollbars,
      horizontal: true,
      hideScrollbars: footerScrollbarSticky || props.forPrint,
      className: joinClassNames(
        generateClassName(options.tableBodyClass, {
          borderlessX,
          borderlessTop,
          borderlessBottom,
          multiMonthColumns: 0
        }),
        // HACK for Safari. Can't do break-inside:avoid with flexbox items, likely b/c it's not standard:
        // https://stackoverflow.com/a/60256345
        !props.forPrint && classNames.flexCol,
        verticalScrollbars && classNames.liquid
      ),
      ref: this.bodyScrollerRef,
      clientWidthRef: this.handleClientWidth,
      children: u(DayGridRows, {
        dateProfile: props.dateProfile,
        todayRange: props.todayRange,
        cellRows: props.cellRows,
        forPrint: props.forPrint,
        isHitComboAllowed: props.isHitComboAllowed,
        className: classNames.grow,
        dayMaxEvents: props.forPrint ? void 0 : options.dayMaxEvents,
        dayMaxEventRows: options.dayMaxEventRows,
        // content
        fgEventSegs: props.fgEventSegs,
        bgEventSegs: props.bgEventSegs,
        businessHourSegs: props.businessHourSegs,
        dateSelectionSegs: props.dateSelectionSegs,
        eventDrag: props.eventDrag,
        eventResize: props.eventResize,
        eventSelection: props.eventSelection,
        // dimensions
        colWidth: appliedColWidth,
        width: canvasWidth,
        visibleWidth: totalWidth,
        cellIsNarrow,
        cellIsMicro,
        // refs
        rowHeightRefMap: props.rowHeightRefMap
      })
    }), Boolean(footerScrollbarSticky) && u(FooterScrollbar, { isSticky: true, canvasWidth, scrollerRef: this.footerScrollerRef }), u(Ruler, { widthRef: this.handleTotalWidth })] });
  }
  // Lifecycle
  // -----------------------------------------------------------------------------------------------
  componentDidMount() {
    this._isUnmounting = false;
    const ScrollerSyncer = getScrollerSyncerClass(this.context.pluginHooks);
    this.syncedScroller = new ScrollerSyncer(true);
    setRef(this.props.scrollerRef, this.syncedScroller);
    this.updateSyncedScroller();
  }
  componentDidUpdate() {
    this.updateSyncedScroller();
  }
  componentWillUnmount() {
    this._isUnmounting = true;
    this.syncedScroller.destroy();
  }
  // Scrolling
  // -----------------------------------------------------------------------------------------------
  updateSyncedScroller() {
    this.syncedScroller.handleChildren([
      this.headerScrollerRef.current,
      this.bodyScrollerRef.current,
      this.footerScrollerRef.current
    ]);
  }
};
var DayGridLayout = class extends BaseComponent {
  constructor() {
    super(...arguments);
    this.scrollerRef = M();
    this.rowHeightRefMap = new RefMap(() => {
      afterSize(this.updateScrollY);
    });
    this.scrollDate = null;
    this.updateScrollY = () => {
      if (this._isUnmounting)
        return;
      const rowHeightMap = this.rowHeightRefMap.current;
      const scroller = this.scrollerRef.current;
      if (scroller && this.scrollDate) {
        let scrollTop = computeTopFromDate(this.scrollDate, this.props.cellRows, rowHeightMap);
        if (scrollTop != null) {
          if (scrollTop) {
            scrollTop++;
          }
          scroller.scrollTo({ y: scrollTop });
        }
      }
    };
    this.handleScrollEnd = (isDevice) => {
      if (isDevice) {
        this.scrollDate = null;
      }
    };
  }
  render() {
    const { props, context } = this;
    const { options } = context;
    const { borderlessX, borderlessTop, borderlessBottom } = computeViewBorderless(options);
    const dateSelectionSegs = props.forPrint ? [] : props.dateSelectionSegs;
    const eventDrag = props.forPrint ? null : props.eventDrag;
    const eventResize = props.forPrint ? null : props.eventResize;
    const commonLayoutProps = __spreadProps(__spreadValues({}, props), {
      dateSelectionSegs,
      eventDrag,
      eventResize,
      scrollerRef: this.scrollerRef,
      rowHeightRefMap: this.rowHeightRefMap
    });
    return u(ViewContainer, { viewSpec: context.viewSpec, attrs: {
      role: "grid",
      "aria-rowcount": props.headerTiers.length + props.cellRows.length,
      "aria-colcount": props.cellRows[0].length,
      "aria-labelledby": props.labelId,
      "aria-label": props.labelStr
    }, className: joinClassNames(props.className, !props.forPrint && classNames.flexCol, !props.forPrint && generateClassName(options.tableClass, {
      borderlessX,
      borderlessTop,
      borderlessBottom,
      multiMonthColumns: 0
    })), children: options.dayMinWidth ? u(DayGridLayoutPannable, __spreadProps(__spreadValues({}, commonLayoutProps), { dayMinWidth: options.dayMinWidth })) : u(DayGridLayoutNormal, __spreadValues({}, commonLayoutProps)) });
  }
  // Lifecycle
  // -----------------------------------------------------------------------------------------------
  componentDidMount() {
    this._isUnmounting = false;
    if (!this.props.forPrint) {
      this.resetScroll();
      this.scrollerRef.current?.addScrollEndListener(this.handleScrollEnd);
    }
  }
  componentDidUpdate(prevProps) {
    if (prevProps.forPrint && !this.props.forPrint) {
      this.scrollerRef.current?.addScrollEndListener(this.handleScrollEnd);
      this.resetScroll();
    }
    if (prevProps.dateProfile !== this.props.dateProfile && this.context.options.scrollTimeReset) {
      this.resetScroll();
    }
  }
  componentWillUnmount() {
    this._isUnmounting = true;
    this.scrollerRef.current?.removeScrollEndListener(this.handleScrollEnd);
  }
  // Scrolling
  // -----------------------------------------------------------------------------------------------
  resetScroll() {
    this.scrollDate = this.props.dateProfile.currentDate;
    this.updateScrollY();
    this.scrollerRef.current?.scrollTo({ x: 0 });
  }
};

export {
  FooterScrollbar,
  DayGridLayout
};
//# sourceMappingURL=chunk-WASIKQHB.js.map
