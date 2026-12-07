// Shared PC Anchor-Tracking, Scroll-Container Clip Detection & Mobile Sheet Helpers
// Ensures floating popovers on desktop stay 1:1 glued to their trigger while scrolling,
// auto-close immediately if the trigger scrolls out of any scrollable parent container,
// and switch cleanly to a touch-friendly bottom sheet on mobile viewports (< 640px).

export const MOBILE_BREAKPOINT_PX = 640;

export function isMobileViewport(): boolean {
  if (typeof window === "undefined") return false;
  return window.innerWidth < MOBILE_BREAKPOINT_PX;
}

export interface ClipBounds {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/**
 * Walks all scrollable/clipping ancestor containers of `el` and computes
 * the visible clipped rectangle intersected with the browser viewport.
 */
export function getVisibleClipBounds(el: HTMLElement): ClipBounds {
  let top = 0;
  let bottom = window.innerHeight;
  let left = 0;
  let right = window.innerWidth;

  let parent = el.parentElement;
  while (parent && parent !== document.body && parent !== document.documentElement) {
    const style = window.getComputedStyle(parent);
    const overflowY = style.overflowY;
    const overflowX = style.overflowX;
    const clipsY =
      overflowY === "auto" ||
      overflowY === "scroll" ||
      overflowY === "hidden" ||
      overflowY === "clip";
    const clipsX =
      overflowX === "auto" ||
      overflowX === "scroll" ||
      overflowX === "hidden" ||
      overflowX === "clip";

    if (clipsY || clipsX) {
      const r = parent.getBoundingClientRect();
      if (clipsY) {
        top = Math.max(top, r.top);
        bottom = Math.min(bottom, r.bottom);
      }
      if (clipsX) {
        left = Math.max(left, r.left);
        right = Math.min(right, r.right);
      }
    }
    parent = parent.parentElement;
  }

  return { top, bottom, left, right };
}

/**
 * Returns true if the trigger element is still sufficiently visible inside all
 * scrollable parent containers and the browser viewport. Returns false as soon
 * as the trigger scrolls above or below a sidebar/container boundary.
 */
export function isTriggerVisibleInContainers(triggerEl: HTMLElement): boolean {
  const rect = triggerEl.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return false;
  const clip = getVisibleClipBounds(triggerEl);

  // Trigger must remain visibly inside its scrollable parent & viewport (with tiny 4px tolerance)
  const verticallyVisible = rect.top >= clip.top - 4 && rect.bottom <= clip.bottom + 4;
  const horizontallyVisible = rect.right > clip.left + 8 && rect.left < clip.right - 8;
  return verticallyVisible && horizontallyVisible;
}

export interface ComputedDesktopPopover {
  visible: boolean;
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: "bottom" | "top";
}

/**
 * Computes exact desktop popover geometry anchored directly below or above the trigger,
 * never detaching or overlapping its own trigger button.
 */
export function computeDesktopPopoverRect(
  triggerEl: HTMLElement,
  opts: {
    minWidth?: number;
    preferredWidth?: number;
    maxWidth?: number;
    preferredHeight: number;
    minHeight?: number;
    gap?: number;
    viewportPad?: number;
  }
): ComputedDesktopPopover {
  const gap = opts.gap ?? 6;
  const pad = opts.viewportPad ?? 10;
  const rect = triggerEl.getBoundingClientRect();

  if (!isTriggerVisibleInContainers(triggerEl)) {
    return {
      visible: false,
      top: -9999,
      left: -9999,
      width: rect.width,
      maxHeight: opts.preferredHeight,
      placement: "bottom",
    };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const baseW = opts.preferredWidth ?? Math.max(rect.width, opts.minWidth ?? 180);
  const cappedW = opts.maxWidth ? Math.min(baseW, opts.maxWidth) : baseW;
  const width = Math.min(cappedW, vw - pad * 2);

  const spaceBelow = Math.max(0, vh - rect.bottom - gap - pad);
  const spaceAbove = Math.max(0, rect.top - gap - pad);
  const minH = opts.minHeight ?? 160;

  let placement: "bottom" | "top" = "bottom";
  if (spaceBelow < Math.min(opts.preferredHeight, minH) && spaceAbove > spaceBelow) {
    placement = "top";
  }

  const availableH = placement === "bottom" ? spaceBelow : spaceAbove;
  const maxHeight = Math.max(120, Math.min(opts.preferredHeight, availableH));
  const actualH = Math.min(opts.preferredHeight, maxHeight);

  const top =
    placement === "bottom"
      ? rect.bottom + gap
      : Math.max(pad, rect.top - actualH - gap);

  let left = rect.left;
  if (left + width > vw - pad) {
    left = Math.max(pad, rect.right - width);
  }
  if (left + width > vw - pad) {
    left = Math.max(pad, vw - width - pad);
  }

  return {
    visible: true,
    top,
    left,
    width,
    maxHeight,
    placement,
  };
}

/** Lock body scroll cleanly while a mobile bottom sheet is open */
export function lockBodyScroll(): () => void {
  if (typeof document === "undefined") return () => {};
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  return () => {
    document.body.style.overflow = prevOverflow;
  };
}
