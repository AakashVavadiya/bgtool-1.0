// Custom White / Orange (#ff5500) / Black Day & Night Date & DateTime Selector
// Drop-in replacement for native <input type="date"> and <input type="datetime-local">.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import {
  computeDesktopPopoverRect,
  isMobileViewport,
  lockBodyScroll,
} from "./popover-position";

export interface ThemedDatePickerProps {
  /** ISO string: "YYYY-MM-DD" for mode="date", or "YYYY-MM-DDTHH:mm" for mode="datetime" */
  value: string;
  onChange: (value: string) => void;
  mode?: "date" | "datetime" | undefined;
  id?: string | undefined;
  placeholder?: string | undefined;
  disabled?: boolean | undefined;
  /** Optional wrapper className (useful for grid spans like sm:col-span-8 or col-span-5) */
  className?: string | undefined;
  /** Optional trigger button className override */
  inputClassName?: string | undefined;
  /** Allow clearing the value back to "" */
  clearable?: boolean | undefined;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;

const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => i);

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

interface ParsedDateTime {
  year: number;
  month: number; // 0-indexed (0..11)
  day: number; // 1..31
  hour24: number; // 0..23
  minute: number; // 0..59
}

function parseIsoValue(raw: string): ParsedDateTime | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(trimmed);
  if (!match) return null;
  const year = parseInt(match[1]!, 10);
  const month = parseInt(match[2]!, 10) - 1;
  const day = parseInt(match[3]!, 10);
  const hour24 = match[4] !== undefined ? parseInt(match[4], 10) : 0;
  const minute = match[5] !== undefined ? parseInt(match[5], 10) : 0;
  if (
    !Number.isFinite(year) ||
    month < 0 ||
    month > 11 ||
    day < 1 ||
    day > 31 ||
    hour24 < 0 ||
    hour24 > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }
  return { year, month, day, hour24, minute };
}

function formatIsoValue(p: ParsedDateTime, mode: "date" | "datetime"): string {
  const datePart = `${p.year}-${pad2(p.month + 1)}-${pad2(p.day)}`;
  if (mode === "date") return datePart;
  return `${datePart}T${pad2(p.hour24)}:${pad2(p.minute)}`;
}

function formatDisplayLabel(p: ParsedDateTime | null, mode: "date" | "datetime"): string {
  if (!p) return "";
  const dateStr = `${pad2(p.day)} ${MONTH_SHORT[p.month]} ${p.year}`;
  if (mode === "date") return dateStr;
  const ampm = p.hour24 >= 12 ? "PM" : "AM";
  const h12 = p.hour24 % 12 === 0 ? 12 : p.hour24 % 12;
  return `${dateStr} • ${pad2(h12)}:${pad2(p.minute)} ${ampm}`;
}

function getNowParsed(): ParsedDateTime {
  const d = new Date();
  return {
    year: d.getFullYear(),
    month: d.getMonth(),
    day: d.getDate(),
    hour24: d.getHours(),
    minute: d.getMinutes(),
  };
}

interface CalendarCell {
  year: number;
  month: number;
  day: number;
  inCurrentMonth: boolean;
}

function buildCalendarGrid(viewYear: number, viewMonth: number): CalendarCell[] {
  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  // Monday = 0 ... Sunday = 6
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const cells: CalendarCell[] = [];

  // Leading days from previous month
  const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
  const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
  for (let i = startOffset - 1; i >= 0; i--) {
    cells.push({
      year: prevYear,
      month: prevMonth,
      day: daysInPrevMonth - i,
      inCurrentMonth: false,
    });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      year: viewYear,
      month: viewMonth,
      day: d,
      inCurrentMonth: true,
    });
  }

  // Trailing days from next month to fill 42 cells (6 rows)
  const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
  const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
  let nextDay = 1;
  while (cells.length < 42) {
    cells.push({
      year: nextYear,
      month: nextMonth,
      day: nextDay++,
      inCurrentMonth: false,
    });
  }

  return cells;
}

export function ThemedDatePicker({
  value,
  onChange,
  mode = "date",
  id,
  placeholder,
  disabled = false,
  className = "",
  inputClassName = "",
  clearable = true,
}: ThemedDatePickerProps) {
  const parsed = useMemo(() => parseIsoValue(value), [value]);
  const today = useMemo(() => getNowParsed(), []);

  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [viewMode, setViewMode] = useState<"calendar" | "monthYear">("calendar");
  const [viewYear, setViewYear] = useState<number>(() => parsed?.year ?? today.year);
  const [viewMonth, setViewMonth] = useState<number>(() => parsed?.month ?? today.month);
  const [yearPageStart, setYearPageStart] = useState<number>(() => Math.floor((parsed?.year ?? today.year) / 12) * 12);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const hourColRef = useRef<HTMLDivElement>(null);
  const minColRef = useRef<HTMLDivElement>(null);

  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({
    position: "fixed",
    top: -9999,
    left: -9999,
    opacity: 0,
  });

  // Sync calendar view whenever opened or value changes externally
  useEffect(() => {
    if (open) {
      const target = parsed ?? getNowParsed();
      setViewYear(target.year);
      setViewMonth(target.month);
      setYearPageStart(Math.floor(target.year / 12) * 12);
      setViewMode("calendar");
    }
  }, [open, parsed?.year, parsed?.month]);

  // Synchronously glue popover to trigger on desktop; auto-close if trigger scrolls out of container
  const syncDesktopPosition = useCallback(
    (allowCloseIfClipped: boolean) => {
      const triggerEl = triggerRef.current;
      if (!triggerEl || typeof window === "undefined") return;

      const mobileNow = isMobileViewport();
      setIsMobile(mobileNow);
      if (mobileNow) return;

      const popW = mode === "datetime" ? 416 : 286;
      const popH = popoverRef.current?.offsetHeight || (mode === "datetime" ? 368 : 352);

      const pos = computeDesktopPopoverRect(triggerEl, {
        preferredWidth: popW,
        preferredHeight: popH,
        minHeight: 280,
        gap: 6,
        viewportPad: 10,
      });

      if (!pos.visible) {
        if (allowCloseIfClipped) setOpen(false);
        return;
      }

      if (popoverRef.current) {
        popoverRef.current.style.top = `${pos.top}px`;
        popoverRef.current.style.left = `${pos.left}px`;
        popoverRef.current.style.width = `${pos.width}px`;
        popoverRef.current.style.opacity = "1";
      }

      setPopoverStyle({
        position: "fixed",
        top: pos.top,
        left: pos.left,
        width: pos.width,
        zIndex: 9999,
        opacity: 1,
      });
    },
    [mode]
  );

  useEffect(() => {
    if (!open) return;
    const mobileNow = isMobileViewport();
    setIsMobile(mobileNow);

    let unlockBody = () => {};
    if (mobileNow) {
      unlockBody = lockBodyScroll();
    } else {
      syncDesktopPosition(false);
    }

    const raf = requestAnimationFrame(() => {
      if (!mobileNow) syncDesktopPosition(false);
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "Tab") {
        setOpen(false);
      }
    };
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleScroll = (e: Event) => {
      if (isMobileViewport()) return;
      const scrollTarget = e.target as Node | null;
      if (scrollTarget && popoverRef.current?.contains(scrollTarget)) return;
      syncDesktopPosition(true);
    };
    const handleResize = () => {
      const m = isMobileViewport();
      setIsMobile(m);
      if (!m) syncDesktopPosition(true);
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleScroll, true);

    return () => {
      cancelAnimationFrame(raf);
      unlockBody();
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [open, syncDesktopPosition]);

  // Auto-scroll active hour & minute into center of their columns on open
  useEffect(() => {
    if (!open || mode !== "datetime") return;
    const timer = window.setTimeout(() => {
      const scrollActive = (container: HTMLDivElement | null) => {
        if (!container) return;
        const active = container.querySelector<HTMLElement>("[data-active='true']");
        if (active) {
          container.scrollTop = Math.max(
            0,
            active.offsetTop - container.clientHeight / 2 + active.clientHeight / 2
          );
        }
      };
      scrollActive(hourColRef.current);
      scrollActive(minColRef.current);
    }, 20);
    return () => window.clearTimeout(timer);
  }, [open, mode]);

  const cells = useMemo(() => buildCalendarGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const activeTime = useMemo(() => {
    const base = parsed ?? today;
    const isPm = base.hour24 >= 12;
    const hour12 = base.hour24 % 12 === 0 ? 12 : base.hour24 % 12;
    return { hour24: base.hour24, hour12, minute: base.minute, isPm };
  }, [parsed, today]);

  const handleSelectDay = (cell: CalendarCell) => {
    const base = parsed ?? getNowParsed();
    const next: ParsedDateTime = {
      year: cell.year,
      month: cell.month,
      day: cell.day,
      hour24: base.hour24,
      minute: base.minute,
    };
    onChange(formatIsoValue(next, mode));
    setViewYear(cell.year);
    setViewMonth(cell.month);
    if (mode === "date") {
      setOpen(false);
    }
  };

  const handleSetHour12 = (h12: number) => {
    const base = parsed ?? getNowParsed();
    const isPm = base.hour24 >= 12;
    const h24 = isPm ? (h12 === 12 ? 12 : h12 + 12) : h12 === 12 ? 0 : h12;
    onChange(formatIsoValue({ ...base, hour24: h24 }, mode));
  };

  const handleSetMinute = (m: number) => {
    const base = parsed ?? getNowParsed();
    onChange(formatIsoValue({ ...base, minute: m }, mode));
  };

  const handleSetAmPm = (targetPm: boolean) => {
    const base = parsed ?? getNowParsed();
    const curPm = base.hour24 >= 12;
    if (curPm === targetPm) return;
    const nextH24 = targetPm ? (base.hour24 + 12) % 24 : (base.hour24 - 12 + 24) % 24;
    onChange(formatIsoValue({ ...base, hour24: nextH24 }, mode));
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleToday = () => {
    const now = getNowParsed();
    onChange(formatIsoValue(now, mode));
    setViewYear(now.year);
    setViewMonth(now.month);
    if (mode === "date") setOpen(false);
  };

  const handleClear = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    onChange("");
    setOpen(false);
  };

  const displayText = formatDisplayLabel(parsed, mode);
  const resolvedPlaceholder =
    placeholder || (mode === "datetime" ? "Select date & time..." : "Select date...");

  const pickerBody = (
    <>
      {/* Top accent bar */}
      <div className="h-1 w-full bg-gradient-to-r from-[#ff5500] via-[#ff7733] to-foreground/80 shrink-0" />

      {isMobile && (
        <div className="flex flex-col shrink-0 border-b border-border">
          <div className="flex justify-center pt-2 pb-1">
            <span className="h-1 w-10 rounded-full bg-border" />
          </div>
          <div className="flex items-center justify-between px-4 pb-2.5">
            <span className="text-xs font-black uppercase tracking-wider text-foreground">
              {mode === "datetime" ? "Select Date & Time" : "Select Date"}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close picker"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-foreground hover:bg-[#ff5500] hover:text-white transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div
        className={`flex ${mode === "datetime" ? "flex-col sm:flex-row" : "flex-col"} ${
          isMobile ? "overflow-y-auto overscroll-contain max-h-[65dvh]" : ""
        }`}
      >
              {/* LEFT: Calendar or Month/Year Selector */}
              <div className="flex-1 p-3.5 min-w-[264px]">
                {/* Header */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode((m) => (m === "calendar" ? "monthYear" : "calendar"));
                      setYearPageStart(Math.floor(viewYear / 12) * 12);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-black tracking-tight text-foreground hover:bg-[#ff5500]/10 hover:text-[#ff5500] transition cursor-pointer"
                  >
                    <span>
                      {MONTH_NAMES[viewMonth]} {viewYear}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[#ff5500] transition-transform ${
                        viewMode === "monthYear" ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {viewMode === "calendar" ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handlePrevMonth}
                        title="Previous month"
                        className="flex h-7 w-7 items-center justify-center rounded-xl border border-border bg-secondary/50 text-foreground hover:border-[#ff5500] hover:bg-[#ff5500]/10 hover:text-[#ff5500] transition cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextMonth}
                        title="Next month"
                        className="flex h-7 w-7 items-center justify-center rounded-xl border border-border bg-secondary/50 text-foreground hover:border-[#ff5500] hover:bg-[#ff5500]/10 hover:text-[#ff5500] transition cursor-pointer"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setYearPageStart((y) => y - 12)}
                        title="Previous 12 years"
                        className="flex h-7 w-7 items-center justify-center rounded-xl border border-border bg-secondary/50 text-foreground hover:border-[#ff5500] hover:text-[#ff5500] transition cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setYearPageStart((y) => y + 12)}
                        title="Next 12 years"
                        className="flex h-7 w-7 items-center justify-center rounded-xl border border-border bg-secondary/50 text-foreground hover:border-[#ff5500] hover:text-[#ff5500] transition cursor-pointer"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {viewMode === "calendar" ? (
                  <>
                    {/* Weekday labels */}
                    <div className="grid grid-cols-7 gap-1 mb-1.5">
                      {WEEKDAYS.map((wd) => (
                        <div
                          key={wd}
                          className="text-center text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground py-1"
                        >
                          {wd}
                        </div>
                      ))}
                    </div>

                    {/* 6x7 Day grid */}
                    <div className="grid grid-cols-7 gap-1">
                      {cells.map((cell, idx) => {
                        const isSelected =
                          parsed !== null &&
                          parsed.year === cell.year &&
                          parsed.month === cell.month &&
                          parsed.day === cell.day;
                        const isToday =
                          today.year === cell.year &&
                          today.month === cell.month &&
                          today.day === cell.day;

                        return (
                          <button
                            key={`${cell.year}-${cell.month}-${cell.day}-${idx}`}
                            type="button"
                            onClick={() => handleSelectDay(cell)}
                            className={`h-8 w-full rounded-xl text-[11.5px] font-bold transition-all cursor-pointer flex items-center justify-center ${
                              isSelected
                                ? "bg-[#ff5500] text-white font-black shadow-md shadow-[#ff5500]/30 scale-[1.03]"
                                : isToday
                                  ? "border border-[#ff5500]/70 bg-[#ff5500]/10 text-[#ff5500] font-black hover:bg-[#ff5500]/20"
                                  : cell.inCurrentMonth
                                    ? "text-foreground hover:bg-[#ff5500]/12 hover:text-[#ff5500]"
                                    : "text-muted-foreground/35 hover:bg-secondary hover:text-muted-foreground"
                            }`}
                          >
                            {cell.day}
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  /* Fast Month & Year Switcher */
                  <div className="space-y-3">
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1.5 px-1">
                        Year ({yearPageStart} – {yearPageStart + 11})
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {Array.from({ length: 12 }, (_, i) => yearPageStart + i).map((yr) => {
                          const activeYr = yr === viewYear;
                          return (
                            <button
                              key={yr}
                              type="button"
                              onClick={() => setViewYear(yr)}
                              className={`rounded-xl py-1.5 text-[11px] font-mono font-bold transition cursor-pointer ${
                                activeYr
                                  ? "bg-foreground text-background shadow-sm"
                                  : "bg-secondary/50 text-foreground hover:bg-[#ff5500]/12 hover:text-[#ff5500]"
                              }`}
                            >
                              {yr}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-muted-foreground mb-1.5 px-1">
                        Month
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {MONTH_SHORT.map((mLabel, mIdx) => {
                          const activeM = mIdx === viewMonth;
                          return (
                            <button
                              key={mLabel}
                              type="button"
                              onClick={() => {
                                setViewMonth(mIdx);
                                setViewMode("calendar");
                              }}
                              className={`rounded-xl py-1.5 text-[11px] font-bold transition cursor-pointer ${
                                activeM
                                  ? "bg-[#ff5500] text-white shadow-sm shadow-[#ff5500]/30"
                                  : "bg-secondary/50 text-foreground hover:bg-[#ff5500]/12 hover:text-[#ff5500]"
                              }`}
                            >
                              {mLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT: Time Columns (Only when mode="datetime") */}
              {mode === "datetime" && (
                <div className="border-t sm:border-t-0 sm:border-l border-border bg-secondary/20 p-3 flex flex-col w-full sm:w-[146px] shrink-0">
                  <div className="flex items-center justify-center gap-1.5 pb-2 mb-2 border-b border-border/70">
                    <Clock className="h-3.5 w-3.5 text-[#ff5500]" />
                    <span className="text-[11px] font-mono font-black text-foreground">
                      {pad2(activeTime.hour12)}:{pad2(activeTime.minute)}{" "}
                      {activeTime.isPm ? "PM" : "AM"}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1 h-[222px]">
                    {/* Hours 12..11 */}
                    <div
                      ref={hourColRef}
                      onWheel={(e) => e.stopPropagation()}
                      className="overflow-y-auto overscroll-contain pr-0.5 space-y-0.5 [scrollbar-width:thin]"
                    >
                      {HOURS_12.map((h) => {
                        const isActive = activeTime.hour12 === h;
                        return (
                          <button
                            key={h}
                            type="button"
                            data-active={isActive ? "true" : "false"}
                            onClick={() => handleSetHour12(h)}
                            className={`w-full rounded-lg py-1.5 text-[11px] font-mono font-bold transition cursor-pointer ${
                              isActive
                                ? "bg-[#ff5500] text-white font-black shadow-sm shadow-[#ff5500]/30"
                                : "text-foreground/80 hover:bg-[#ff5500]/12 hover:text-[#ff5500]"
                            }`}
                          >
                            {pad2(h)}
                          </button>
                        );
                      })}
                    </div>

                    {/* Minutes 00..59 */}
                    <div
                      ref={minColRef}
                      onWheel={(e) => e.stopPropagation()}
                      className="overflow-y-auto overscroll-contain pr-0.5 space-y-0.5 [scrollbar-width:thin]"
                    >
                      {MINUTES_60.map((m) => {
                        const isActive = activeTime.minute === m;
                        return (
                          <button
                            key={m}
                            type="button"
                            data-active={isActive ? "true" : "false"}
                            onClick={() => handleSetMinute(m)}
                            className={`w-full rounded-lg py-1.5 text-[11px] font-mono font-bold transition cursor-pointer ${
                              isActive
                                ? "bg-[#ff5500] text-white font-black shadow-sm shadow-[#ff5500]/30"
                                : "text-foreground/80 hover:bg-[#ff5500]/12 hover:text-[#ff5500]"
                            }`}
                          >
                            {pad2(m)}
                          </button>
                        );
                      })}
                    </div>

                    {/* AM / PM */}
                    <div className="flex flex-col gap-1">
                      {(["AM", "PM"] as const).map((period) => {
                        const isActive = period === "PM" ? activeTime.isPm : !activeTime.isPm;
                        return (
                          <button
                            key={period}
                            type="button"
                            onClick={() => handleSetAmPm(period === "PM")}
                            className={`w-full rounded-lg py-2 text-[11px] font-black transition cursor-pointer ${
                              isActive
                                ? "bg-foreground text-background shadow-sm"
                                : "bg-card border border-border text-muted-foreground hover:border-[#ff5500] hover:text-[#ff5500]"
                            }`}
                          >
                            {period}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Action Strip */}
            <div className="flex items-center justify-between gap-2 border-t border-border bg-secondary/35 px-3.5 py-2.5">
              {clearable ? (
                <button
                  type="button"
                  onClick={() => handleClear()}
                  className="text-[11px] font-bold text-muted-foreground hover:text-destructive transition cursor-pointer"
                >
                  Clear
                </button>
              ) : (
                <span />
              )}

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToday}
                  className="rounded-xl bg-[#ff5500]/12 hover:bg-[#ff5500]/20 px-2.5 py-1 text-[11px] font-extrabold text-[#ff5500] transition cursor-pointer"
                >
                  {mode === "datetime" ? "Now" : "Today"}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl bg-foreground text-background hover:opacity-90 px-3 py-1 text-[11px] font-extrabold transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
    </>
  );

  const popoverNode =
    open && typeof document !== "undefined"
      ? createPortal(
          isMobile ? (
            <div className="fixed inset-0 z-[9998] flex flex-col justify-end">
              <div
                onClick={() => setOpen(false)}
                className="fixed inset-0 bg-black/55 backdrop-blur-[2px] animate-in fade-in duration-150"
              />
              <div
                ref={popoverRef}
                role="dialog"
                aria-label={mode === "datetime" ? "Date and time picker" : "Date picker"}
                className="relative z-[9999] flex flex-col max-h-[86dvh] rounded-t-3xl border-t border-border bg-card text-foreground shadow-2xl overflow-hidden select-none pb-[max(0.75rem,env(safe-area-inset-bottom))] animate-in slide-in-from-bottom duration-200"
              >
                {pickerBody}
              </div>
            </div>
          ) : (
            <div
              ref={popoverRef}
              style={popoverStyle}
              role="dialog"
              aria-label={mode === "datetime" ? "Date and time picker" : "Date picker"}
              className="rounded-2xl border border-border bg-card text-foreground shadow-2xl shadow-black/20 dark:shadow-black/60 overflow-hidden select-none animate-in fade-in zoom-in-95 duration-120"
            >
              {pickerBody}
            </div>
          ),
          document.body
        )
      : null;

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between gap-2 rounded-xl border bg-background px-3 py-2 text-left text-xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          open
            ? "border-[#ff5500] ring-2 ring-[#ff5500]/20"
            : "border-border hover:border-[#ff5500]/60 focus:border-[#ff5500] focus:outline-none focus:ring-2 focus:ring-[#ff5500]/20"
        } ${inputClassName}`}
      >
        <span
          className={`truncate font-mono ${
            displayText ? "font-bold text-foreground" : "font-medium text-muted-foreground/70"
          }`}
        >
          {displayText || resolvedPlaceholder}
        </span>

        <span className="flex items-center gap-1 shrink-0">
          {clearable && displayText && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              title="Clear date"
              onClick={handleClear}
              className="flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition"
            >
              <X className="h-3 w-3" />
            </span>
          )}
          <Calendar className={`h-3.5 w-3.5 transition-colors ${open ? "text-[#ff5500]" : "text-[#ff5500]/80"}`} />
        </span>
      </button>

      {popoverNode}
    </div>
  );
}
