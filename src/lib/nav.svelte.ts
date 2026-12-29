// Makes the phone's back gesture (and the browser's back button) close the screen on top,
// instead of leaving the app. Each screen opened over another is a "layer" with a browser
// history entry; going back pops it.
//
//   openLayer(() => (editing = null));   // when a sub-screen opens
//   goBack();                            // from the screen's own Back / Done button

import { answer } from './dialog.svelte.ts';

interface Layer {
  close: () => void;
  /** A small menu over the screen, rather than a screen of its own. */
  menu: boolean;
}

const stack: Layer[] = [];
/** A check the open editor can set, e.g. "discard your changes?". Resolve false to stay. */
type Guard = () => boolean | Promise<boolean>;
let guard: Guard | null = null;
/** How many layers were open when the guard was set: it applies only while that one is on top. */
let guardDepth = 0;
/** Set while the app itself goes back, so the guard isn't asked twice. */
let skipGuard = false;
/** Set while goBack() waits for its layer to close, and called when it has. */
let closed: (() => void) | null = null;
let closing: Promise<void> | null = null;

/** How many layers are open, leaving out small menus; 0 is the start screen. */
export const nav = $state({ depth: 0 });
const countLayers = () => (nav.depth = stack.filter((l) => !l.menu).length);

export function openLayer(close: () => void, menu = false): void {
  stack.push({ close, menu });
  countLayers();
  history.pushState({ layer: stack.length }, '');
}

/**
 * Close the top layer, as the back gesture would. Skips the leave check: the caller has already decided.
 * A second call before the layer has closed, such as from a double tap, doesn't close another.
 */
export function goBack(): Promise<void> {
  if (stack.length === 0) return Promise.resolve();
  if (closing) return closing;
  skipGuard = true;
  closing = new Promise((resolve) => {
    closed = () => {
      closed = closing = null;
      resolve();
    };
    history.back();
  });
  return closing;
}

/** While an editor is open: asked before the back gesture closes it. Returns a function to remove it. */
export function setLeaveGuard(check: Guard): () => void {
  guard = check;
  guardDepth = stack.length;
  return () => {
    if (guard === check) guard = null;
  };
}

addEventListener('popstate', async () => {
  const top = stack[stack.length - 1];
  // Back while a pop-up is open just closes the pop-up.
  if (!skipGuard && answer(false)) {
    if (top) history.pushState({ layer: stack.length }, '');
    return;
  }
  if (!top) return;
  if (!skipGuard && guard && stack.length === guardDepth) {
    // Stay for now: put back the history entry the gesture just used up, then ask.
    history.pushState({ layer: stack.length }, '');
    const check = guard;
    if (await check()) {
      if (guard === check) guard = null;
      await goBack();
    }
    return;
  }
  skipGuard = false;
  stack.pop();
  countLayers();
  top.close();
  closed?.();
});
