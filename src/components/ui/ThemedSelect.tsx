// Custom White / Orange (#ff5500) / Black Day & Night Option Selector
// 100% drop-in replacement for native HTML <select> supporting <option> and <optgroup> children.
// - PC / Desktop (>= 640px): Synchronously glued to trigger on scroll, auto-closes if trigger scrolls
//   outside any scrollable sidebar/container (never detaches), dynamic max-height, overscroll isolation.
// - Mobile (< 640px): Native-feeling touch Bottom Sheet drawer with backdrop & body scroll lock.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";
import {
  computeDesktopPopoverRect,
  isMobileViewport,
  lockBodyScroll,
} from "./popover-position";

export interface ThemedSelectOption {
  value: string;
  label: string;
  description?: string | undefined;
  disabled?: boolean | undefined;
  group?: string | undefined;
}

export interface ThemedSelectProps
  extends Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "value" | "defaultValue" | "onChange" | "type"
  > {
  value?: string | number | readonly string[] | undefined;
  defaultValue?: string | number | readonly string[] | undefined;
  onChange?: ((event: React.ChangeEvent<HTMLSelectElement>) => void) | undefined;
  onValueChange?: ((value: string) => void) | undefined;
  options?: ThemedSelectOption[] | undefined;
  placeholder?: string | undefined;
  sheetTitle?: string | undefined;
  name?: string | undefined;
  required?: boolean | undefined;
  children?: React.ReactNode;
}

function extractTextFromNode(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractTextFromNode).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractTextFromNode(node.props.children);
  }
  return "";
}

function parseOptionsFromChildren(
  children: React.ReactNode,
  currentGroup?: string
): ThemedSelectOption[] {
  const result: ThemedSelectOption[] = [];

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;

    if (child.type === React.Fragment) {
      const fragProps = child.props as { children?: React.ReactNode };
      result.push(...parseOptionsFromChildren(fragProps.children, currentGroup));
      return;
    }

    if (typeof child.type === "string" && child.type === "optgroup") {
      const grpProps = child.props as { label?: string; children?: React.ReactNode };
      result.push(...parseOptionsFromChildren(grpProps.children, grpProps.label || currentGroup));
      return;
    }

    if (typeof child.type === "string" && child.type === "option") {
      const optProps = child.props as {
        value?: string | number;
        disabled?: boolean;
        children?: React.ReactNode;
      };
      const label = extractTextFromNode(optProps.children).trim();
      const value =
        optProps.value !== undefined && optProps.value !== null
          ? String(optProps.value)
          : label;
      result.push({
        value,
        label: label || value,
        disabled: Boolean(optProps.disabled),
        group: currentGroup,
      });
    }
  });

  return result;
}

function normalizeSelectVal(
  val: string | number | readonly string[] | undefined
): string | undefined {
  if (val === undefined || val === null) return undefined;
  if (Array.isArray(val)) return val[0] !== undefined ? String(val[0]) : "";
  return String(val);
}

export const ThemedSelect = React.forwardRef<HTMLButtonElement, ThemedSelectProps>(
  function ThemedSelect(
    {
      value,
      defaultValue,
      onChange,
      onValueChange,
      options: explicitOptions,
      placeholder = "Select option...",
      sheetTitle,
      name,
      id,
      disabled = false,
      className = "",
      children,
      onClick,
      onKeyDown,
      ...restProps
    },
    forwardedRef
  ) {
    const parsedOptions = useMemo(
      () => (explicitOptions ? explicitOptions : parseOptionsFromChildren(children)),
      [explicitOptions, children]
    );

    const controlledVal = normalizeSelectVal(value);
    const isControlled = controlledVal !== undefined;
    const [uncontrolledVal, setUncontrolledVal] = useState<string>(() => {
      const def = normalizeSelectVal(defaultValue);
      if (def !== undefined) return def;
      return parsedOptions[0]?.value ?? "";
    });

    const currentValue = isControlled ? controlledVal : uncontrolledVal;

    const [open, setOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);
    const [listMaxHeight, setListMaxHeight] = useState<number>(268);

    const localTriggerRef = useRef<HTMLButtonElement | null>(null);
    const popoverRef = useRef<HTMLDivElement | null>(null);
    const listRef = useRef<HTMLDivElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);

    const setTriggerRefs = useCallback(
      (el: HTMLButtonElement | null) => {
        localTriggerRef.current = el;
        if (typeof forwardedRef === "function") {
          forwardedRef(el);
        } else if (forwardedRef) {
          forwardedRef.current = el;
        }
      },
      [forwardedRef]
    );

    const [desktopStyle, setDesktopStyle] = useState<React.CSSProperties>({
      position: "fixed",
      top: -9999,
      left: -9999,
      opacity: 0,
    });

    const showSearch = parsedOptions.length > 12;

    const filteredOptions = useMemo(() => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return parsedOptions;
      return parsedOptions.filter(
        (opt) =>
          opt.label.toLowerCase().includes(q) ||
          opt.value.toLowerCase().includes(q) ||
          (opt.description && opt.description.toLowerCase().includes(q)) ||
          (opt.group && opt.group.toLowerCase().includes(q))
      );
    }, [parsedOptions, searchQuery]);

    const selectedOption = useMemo(
      () => parsedOptions.find((opt) => opt.value === currentValue) || null,
      [parsedOptions, currentValue]
    );

    /**
     * Synchronously computes and applies desktop popover placement.
     * Auto-closes immediately if the trigger has scrolled outside its scrollable parent container.
     */
    const syncDesktopPosition = useCallback(
      (allowCloseIfClipped: boolean) => {
        const triggerEl = localTriggerRef.current;
        if (!triggerEl || typeof window === "undefined") return;

        const mobileNow = isMobileViewport();
        setIsMobile(mobileNow);
        if (mobileNow) return;

        const searchHeaderH = showSearch ? 50 : 0;
        const estimatedContentH = Math.min(
          280 + searchHeaderH,
          (popoverRef.current?.scrollHeight || parsedOptions.length * 36 + 18 + searchHeaderH)
        );

        const pos = computeDesktopPopoverRect(triggerEl, {
          minWidth: 185,
          preferredHeight: estimatedContentH,
          minHeight: 150,
          gap: 6,
          viewportPad: 10,
        });

        if (!pos.visible) {
          if (allowCloseIfClipped) {
            setOpen(false);
          }
          return;
        }

        const availListH = Math.max(100, pos.maxHeight - searchHeaderH - 16);
        setListMaxHeight(availListH);

        // Apply directly to DOM node when mounted for zero-lag 60fps scroll tracking
        if (popoverRef.current) {
          popoverRef.current.style.top = `${pos.top}px`;
          popoverRef.current.style.left = `${pos.left}px`;
          popoverRef.current.style.width = `${pos.width}px`;
          popoverRef.current.style.opacity = "1";
        }

        setDesktopStyle({
          position: "fixed",
          top: pos.top,
          left: pos.left,
          width: pos.width,
          zIndex: 9999,
          opacity: 1,
        });
      },
      [parsedOptions.length, showSearch]
    );

    const emitSelect = useCallback(
      (opt: ThemedSelectOption) => {
        if (opt.disabled) return;
        if (!isControlled) {
          setUncontrolledVal(opt.value);
        }
        onValueChange?.(opt.value);
        if (onChange) {
          const fakeTarget = {
            value: opt.value,
            name: name || "",
            id: id || "",
          };
          const syntheticEvent = {
            target: fakeTarget,
            currentTarget: fakeTarget,
            preventDefault: () => {},
            stopPropagation: () => {},
          } as unknown as React.ChangeEvent<HTMLSelectElement>;
          onChange(syntheticEvent);
        }
        setOpen(false);
        setSearchQuery("");
        localTriggerRef.current?.focus();
      },
      [isControlled, onChange, onValueChange, name, id]
    );

    // Initialize state, mobile scroll lock & scroll active option into view on open
    useEffect(() => {
      if (!open) return;
      const mobileNow = isMobileViewport();
      setIsMobile(mobileNow);
      setSearchQuery("");
      const selIdx = parsedOptions.findIndex((o) => o.value === currentValue);
      setHighlightedIdx(selIdx >= 0 ? selIdx : 0);

      let unlockBody = () => {};
      if (mobileNow) {
        unlockBody = lockBodyScroll();
      } else {
        syncDesktopPosition(false);
      }

      const raf = requestAnimationFrame(() => {
        if (!mobileNow) syncDesktopPosition(false);
        if (showSearch && !mobileNow) {
          searchInputRef.current?.focus();
        }
        const activeEl = listRef.current?.querySelector<HTMLElement>("[data-selected='true']");
        if (activeEl && listRef.current) {
          listRef.current.scrollTop = Math.max(
            0,
            activeEl.offsetTop - listRef.current.clientHeight / 2 + activeEl.clientHeight / 2
          );
        }
      });

      return () => {
        cancelAnimationFrame(raf);
        unlockBody();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    // Global outside-click, keyboard navigation & smart scroll tracking while open
    useEffect(() => {
      if (!open) return;

      const handleOutsidePointer = (e: PointerEvent) => {
        const target = e.target as Node | null;
        if (!target) return;
        if (localTriggerRef.current?.contains(target)) return;
        if (popoverRef.current?.contains(target)) return;
        setOpen(false);
      };

      const handleGlobalKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          setOpen(false);
          localTriggerRef.current?.focus();
        } else if (e.key === "Tab") {
          setOpen(false);
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          setHighlightedIdx((prev) => {
            if (filteredOptions.length === 0) return -1;
            let next = prev;
            for (let step = 0; step < filteredOptions.length; step++) {
              next = (next + 1) % filteredOptions.length;
              if (!filteredOptions[next]?.disabled) return next;
            }
            return prev;
          });
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setHighlightedIdx((prev) => {
            if (filteredOptions.length === 0) return -1;
            let next = prev < 0 ? 0 : prev;
            for (let step = 0; step < filteredOptions.length; step++) {
              next = (next - 1 + filteredOptions.length) % filteredOptions.length;
              if (!filteredOptions[next]?.disabled) return next;
            }
            return prev;
          });
        } else if (e.key === "Enter" && !showSearch) {
          e.preventDefault();
          const chosen = filteredOptions[highlightedIdx];
          if (chosen && !chosen.disabled) emitSelect(chosen);
        }
      };

      const handleScroll = (e: Event) => {
        if (isMobileViewport()) return;
        // Ignore scrolls occurring INSIDE the dropdown's own option list!
        const scrollTarget = e.target as Node | null;
        if (scrollTarget && popoverRef.current?.contains(scrollTarget)) return;
        // Ancestor container or page scrolled: follow trigger 1:1 or close if clipped!
        syncDesktopPosition(true);
      };

      const handleResize = () => {
        const mobileNow = isMobileViewport();
        setIsMobile(mobileNow);
        if (!mobileNow) syncDesktopPosition(true);
      };

      document.addEventListener("pointerdown", handleOutsidePointer, true);
      window.addEventListener("keydown", handleGlobalKey);
      window.addEventListener("resize", handleResize);
      window.addEventListener("scroll", handleScroll, true);

      return () => {
        document.removeEventListener("pointerdown", handleOutsidePointer, true);
        window.removeEventListener("keydown", handleGlobalKey);
        window.removeEventListener("resize", handleResize);
        window.removeEventListener("scroll", handleScroll, true);
      };
    }, [open, syncDesktopPosition, showSearch, filteredOptions, highlightedIdx, emitSelect]);

    // Keep highlighted item scrolled into view during keyboard navigation
    useEffect(() => {
      if (!open || highlightedIdx < 0 || !listRef.current) return;
      const el = listRef.current.querySelector<HTMLElement>(`[data-idx="${highlightedIdx}"]`);
      el?.scrollIntoView({ block: "nearest" });
    }, [open, highlightedIdx]);

    // Group options while preserving exact display order
    const groupedEntries = useMemo(() => {
      const rows: Array<
        | { kind: "group"; label: string }
        | { kind: "option"; opt: ThemedSelectOption; flatIdx: number }
      > = [];
      let lastGroup: string | undefined = undefined;
      filteredOptions.forEach((opt, flatIdx) => {
        if (opt.group && opt.group !== lastGroup) {
          rows.push({ kind: "group", label: opt.group });
          lastGroup = opt.group;
        }
        rows.push({ kind: "option", opt, flatIdx });
      });
      return rows;
    }, [filteredOptions]);

    const handleTriggerClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      onClick?.(e);
      if (e.defaultPrevented || disabled) return;
      setOpen((prev) => !prev);
    };

    const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      onKeyDown?.(e);
      if (e.defaultPrevented || disabled) return;
      if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        setOpen(true);
      }
    };

    const optionListContent = (
      <>
        {showSearch && (
          <div className="p-2 border-b border-border bg-secondary/25 shrink-0">
            <div className="relative flex items-center">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setHighlightedIdx(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const chosen = filteredOptions[highlightedIdx] || filteredOptions[0];
                    if (chosen && !chosen.disabled) emitSelect(chosen);
                  }
                }}
                placeholder="Filter options..."
                className="w-full rounded-xl border border-border bg-background pl-8 pr-2.5 py-1.5 text-xs font-semibold text-foreground placeholder:text-muted-foreground outline-none focus:border-[#ff5500]"
              />
            </div>
          </div>
        )}

        <div
          ref={listRef}
          onWheel={(e) => e.stopPropagation()}
          style={!isMobile ? { maxHeight: `${listMaxHeight}px` } : undefined}
          className={`overflow-y-auto overscroll-contain p-1.5 space-y-0.5 [scrollbar-width:thin] ${
            isMobile ? "flex-1 min-h-0 px-3 py-2 space-y-1" : ""
          }`}
        >
          {groupedEntries.length === 0 ? (
            <div className="py-6 text-center text-xs font-semibold text-muted-foreground">
              No matching options
            </div>
          ) : (
            groupedEntries.map((row, rowIdx) => {
              if (row.kind === "group") {
                return (
                  <div
                    key={`grp-${row.label}-${rowIdx}`}
                    className="px-2.5 pt-2 pb-1 text-[10px] font-black uppercase tracking-wider text-muted-foreground"
                  >
                    {row.label}
                  </div>
                );
              }
              const { opt, flatIdx } = row;
              const isSelected = opt.value === currentValue;
              const isHighlighted = flatIdx === highlightedIdx;
              return (
                <button
                  key={`opt-${opt.value}-${flatIdx}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-selected={isSelected ? "true" : "false"}
                  data-idx={flatIdx}
                  disabled={opt.disabled}
                  onMouseEnter={() => {
                    if (!isMobile) setHighlightedIdx(flatIdx);
                  }}
                  onClick={() => emitSelect(opt)}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    isMobile ? "px-3.5 py-3 text-sm" : "px-2.5 py-2 text-xs"
                  } ${
                    isSelected
                      ? "bg-[#ff5500] text-white font-extrabold shadow-sm shadow-[#ff5500]/25"
                      : isHighlighted
                        ? "bg-[#ff5500]/12 text-[#ff5500] font-bold"
                        : "text-foreground font-semibold hover:bg-[#ff5500]/10 hover:text-[#ff5500]"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate">{opt.label}</div>
                    {opt.description && (
                      <div
                        className={`text-[10px] truncate mt-0.5 ${
                          isSelected ? "text-white/85" : "text-muted-foreground"
                        }`}
                      >
                        {opt.description}
                      </div>
                    )}
                  </div>
                  {isSelected && <Check className="h-4 w-4 shrink-0 stroke-[2.75]" />}
                </button>
              );
            })
          )}
        </div>
      </>
    );

    const popoverNode =
      open && typeof document !== "undefined"
        ? createPortal(
            isMobile ? (
              /* MOBILE BOTTOM SHEET DRAWER */
              <div className="fixed inset-0 z-[9998] flex flex-col justify-end">
                <div
                  onClick={() => setOpen(false)}
                  className="fixed inset-0 bg-black/55 backdrop-blur-[2px] animate-in fade-in duration-150"
                />
                <div
                  ref={popoverRef}
                  role="listbox"
                  className="relative z-[9999] flex flex-col max-h-[80dvh] rounded-t-3xl border-t border-border bg-card text-foreground shadow-2xl overflow-hidden select-none pb-[max(0.75rem,env(safe-area-inset-bottom))] animate-in slide-in-from-bottom duration-200"
                >
                  <div className="h-[3px] w-full bg-gradient-to-r from-[#ff5500] via-[#ff7733] to-foreground/70 shrink-0" />
                  <div className="flex flex-col items-center pt-2 pb-1 shrink-0">
                    <span className="h-1 w-10 rounded-full bg-border" />
                  </div>
                  <div className="flex items-center justify-between px-4 pb-2.5 border-b border-border shrink-0">
                    <span className="text-xs font-black uppercase tracking-wider text-foreground truncate">
                      {sheetTitle || placeholder}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Close selector"
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-foreground hover:bg-[#ff5500] hover:text-white transition cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {optionListContent}
                </div>
              </div>
            ) : (
              /* PC / DESKTOP ANCHORED POPOVER */
              <div
                ref={popoverRef}
                style={desktopStyle}
                role="listbox"
                className="flex flex-col rounded-2xl border border-border bg-card text-foreground shadow-2xl shadow-black/20 dark:shadow-black/60 overflow-hidden select-none animate-in fade-in zoom-in-95 duration-120"
              >
                <div className="h-[2px] w-full bg-gradient-to-r from-[#ff5500] via-[#ff7733] to-foreground/70 shrink-0" />
                {optionListContent}
              </div>
            ),
            document.body
          )
        : null;

    return (
      <>
        <button
          {...restProps}
          ref={setTriggerRefs}
          id={id}
          name={name}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          disabled={disabled}
          onClick={handleTriggerClick}
          onKeyDown={handleTriggerKeyDown}
          className={`inline-flex items-center justify-between gap-2 text-left transition-all cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed ${className} ${
            open
              ? "!border-[#ff5500] ring-2 ring-[#ff5500]/20"
              : "hover:border-[#ff5500]/60 focus:border-[#ff5500] focus:outline-none focus:ring-2 focus:ring-[#ff5500]/20"
          }`}
        >
          <span className={`truncate flex-1 ${selectedOption ? "" : "opacity-60"}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
              open ? "rotate-180 text-[#ff5500]" : "text-[#ff5500]/80"
            }`}
          />
        </button>
        {popoverNode}
      </>
    );
  }
);
