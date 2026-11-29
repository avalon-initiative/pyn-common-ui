// Fakes the layout PynTabs measures: the nav's rect width, each probe tab's width and a ResizeObserver to replay.
export interface TabWidths {
  avail: number
  tab: number
  more: number
}

export function mockTabWidths(widths: TabWidths) {
  const size = { ...widths }
  const observers: { cb: ResizeObserverCallback; self: ResizeObserver }[] = []
  const saved = {
    ro: globalThis.ResizeObserver,
    rect: HTMLElement.prototype.getBoundingClientRect,
  }
  globalThis.ResizeObserver = class {
    constructor(cb: ResizeObserverCallback) {
      observers.push({ cb, self: this as unknown as ResizeObserver })
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
    const probe = this.parentElement?.hasAttribute('data-probe')
    const w =
      this.tagName === 'NAV'
        ? size.avail
        : !probe
          ? 0
          : this === this.parentElement!.lastElementChild
            ? size.more
            : size.tab
    return { width: w, height: 0, top: 0, left: 0, right: w, bottom: 0, x: 0, y: 0 } as DOMRect
  }
  return {
    observers,
    /** Changes widths without notifying observers, as a font swap does before anything re-measures. */
    set(next: Partial<TabWidths>) {
      Object.assign(size, next)
    },
    resize(avail: number) {
      size.avail = avail
      for (const o of observers) o.cb([], o.self)
    },
    restore() {
      globalThis.ResizeObserver = saved.ro
      HTMLElement.prototype.getBoundingClientRect = saved.rect
    },
  }
}
