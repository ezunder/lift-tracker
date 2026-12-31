// Sideways swipes that change what's on screen: the old page follows the finger, then slides out as the new one
// slides in. Use the handlers on the element that is swiped, and `into` and `out` as its transitions.
import { cubicOut } from 'svelte/easing';

const SLIDE_MS = 240;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export class Swipe {
  /** How far a finger has dragged it. */
  drag = $state(0);
  dragging = $state(false);
  /** 1: the next one comes in from the right. -1: the previous one, from the left. 0: no slide. */
  direction = 0;
  /** Where the finger let go, so the old page slides on from there. */
  private released = 0;
  private from: { x: number; y: number } | null = null;
  private readonly onStep: (delta: 1 | -1) => void;

  constructor(onStep: (delta: 1 | -1) => void) {
    this.onStep = onStep;
  }

  start = (e: TouchEvent) => {
    this.from = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    if (!this.from) this.stop();
  };
  move = (e: TouchEvent) => {
    if (!this.from) return;
    const dx = e.touches[0].clientX - this.from.x;
    const dy = e.touches[0].clientY - this.from.y;
    if (!this.dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) this.dragging = true;
    if (this.dragging) this.drag = dx;
  };
  end = () => {
    const dx = this.drag;
    this.cancel();
    if (Math.abs(dx) <= 40) return;
    this.released = dx;
    this.onStep(dx < 0 ? 1 : -1);
  };
  cancel = () => {
    this.from = null;
    this.stop();
  };

  /** Before a change that isn't a swipe, such as a tap on a list. */
  slide(direction: number) {
    this.released = 0;
    this.direction = direction;
  }

  get style(): string | undefined {
    return this.drag ? `translateX(${this.drag}px)` : undefined;
  }

  into = (_: Element) => {
    const start = this.direction * 100;
    return { duration: this.duration(), easing: cubicOut, css: (_t: number, u: number) => `transform: translateX(${start * u}%)` };
  };
  out = (_: Element) => {
    const to = -this.direction * 100;
    const start = this.released;
    return { duration: this.duration(), easing: cubicOut, css: (t: number, u: number) => `transform: translateX(calc(${start * t}px + ${to * u}%))` };
  };

  private duration() {
    return this.direction && !calm.matches ? SLIDE_MS : 0;
  }
  private stop() {
    this.dragging = false;
    this.drag = 0;
  }
}
