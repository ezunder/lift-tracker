// Puts a list in order by dragging a handle on each row. Only the handle drags, so the rest of a row still
// scrolls the page and responds to taps. The rows are the children of an element marked data-drag-list.

import { tick } from 'svelte';

const SETTLE_MS = 150;
/** This close to the top or bottom of the screen, dragging scrolls the page. */
const EDGE = 90;

function scrollerOf(el: Element): Element {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  }
  return document.scrollingElement ?? document.documentElement;
}

export class DragList {
  /** The row being dragged and the place it would drop into. */
  from = $state(-1);
  private to = $state(-1);
  private dy = $state(0);
  private settling = $state(false);

  private rows: { top: number; height: number }[] = [];
  private gap = 0;
  private pointer = -1;
  /** Where the finger is on the screen, and where it began on the page. */
  private y = 0;
  private startY = 0;
  private frame = 0;
  /** What scrolls: the page, or a window over it. */
  private scroller: Element = document.documentElement;
  private readonly onMove: (from: number, to: number) => void;

  constructor(onMove: (from: number, to: number) => void) {
    this.onMove = onMove;
  }

  start(e: PointerEvent, index: number) {
    if (this.from >= 0 || e.button !== 0) return;
    const handle = e.currentTarget as HTMLElement;
    const list = handle.closest('[data-drag-list]')!;
    const els = [...list.children] as HTMLElement[];
    this.scroller = scrollerOf(list);
    this.rows = els.map((el) => ({ top: el.offsetTop, height: el.offsetHeight }));
    this.gap = this.rows.length > 1 ? this.rows[1].top - this.rows[0].top - this.rows[0].height : 0;
    handle.setPointerCapture(e.pointerId);
    this.pointer = e.pointerId;
    this.y = e.clientY;
    this.startY = e.clientY + this.scroller.scrollTop;
    this.dy = 0;
    this.from = this.to = index;
    this.frame = requestAnimationFrame(this.follow);
  }

  move(e: PointerEvent) {
    if (e.pointerId === this.pointer) this.y = e.clientY;
  }

  /** Slides the row into its place, then saves. */
  end(e: PointerEvent) {
    if (e.pointerId !== this.pointer) return;
    this.y = e.clientY;
    this.place();
    this.finish(this.to);
  }

  cancel(e: PointerEvent) {
    if (e.pointerId === this.pointer) this.finish(this.from);
  }

  /** For a keyboard: the up and down arrow keys move the row. */
  key(e: KeyboardEvent, index: number, count: number) {
    const to = index + (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0);
    if (to === index || this.from >= 0) return;
    e.preventDefault();
    if (to < 0 || to >= count) return;
    const list = (e.currentTarget as HTMLElement).closest('[data-drag-list]');
    this.onMove(index, to);
    // Stay with the row that moved.
    tick().then(() => list?.children[to]?.querySelector<HTMLElement>('[data-drag-handle]')?.focus());
  }

  /** How far a row is moved from its usual place. */
  offset(i: number): string | undefined {
    const { from, to } = this;
    if (from < 0) return undefined;
    if (i === from) return `translateY(${this.dy}px)`;
    const size = this.rows[from].height + this.gap;
    if (i > from && i <= to) return `translateY(${-size}px)`;
    if (i < from && i >= to) return `translateY(${size}px)`;
    return 'translateY(0)';
  }

  /** Stops at once, for when the screen closes. */
  stop() {
    cancelAnimationFrame(this.frame);
    this.pointer = this.from = -1;
    this.settling = false;
  }

  get isSettling() {
    return this.settling;
  }

  private follow = () => {
    const bottom = window.innerHeight - EDGE;
    const speed = this.y < EDGE ? (this.y - EDGE) / 8 : this.y > bottom ? (this.y - bottom) / 8 : 0;
    if (speed) this.scroller.scrollTop += speed;
    this.place();
    this.frame = requestAnimationFrame(this.follow);
  };

  /** Moves the row with the finger, within the list, and finds the place it's over. */
  private place() {
    const { rows, from } = this;
    const own = rows[from];
    const last = rows[rows.length - 1];
    const dy = this.y + this.scroller.scrollTop - this.startY;
    this.dy = Math.max(rows[0].top - own.top, Math.min(dy, last.top + last.height - own.top - own.height));
    const top = own.top + this.dy;
    const middle = (r: { top: number; height: number }) => r.top + r.height / 2;
    let to = from;
    while (to > 0 && to <= from && top < middle(rows[to - 1])) to--;
    while (to < rows.length - 1 && to >= from && top + own.height > middle(rows[to + 1])) to++;
    this.to = to;
  }

  private finish(to: number) {
    cancelAnimationFrame(this.frame);
    this.pointer = -1;
    const { rows, from } = this;
    const between = to > from ? rows.slice(from + 1, to + 1) : rows.slice(to, from);
    this.to = to;
    this.settling = true;
    this.dy = Math.sign(to - from) * between.reduce((sum, r) => sum + r.height + this.gap, 0);
    setTimeout(() => {
      if (this.from !== from) return;
      this.stop();
      if (to !== from) this.onMove(from, to);
    }, SETTLE_MS);
  }
}
