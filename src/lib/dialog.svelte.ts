// The app's own pop-up, used instead of the browser's confirm() and alert(), which show the
// web address and look out of place in an app.
//
//   if (!(await ask({ title: 'End workout?', message: '…', ok: 'End workout' }))) return;
//   await tell("Couldn't save: …");

export interface DialogOptions {
  title: string;
  message?: string;
  /** Text of the confirming button. */
  ok?: string;
  /** Text of the button that backs out. Leave out for a message with just an OK button. */
  cancel?: string;
  /** Show the confirming button in red, for things that delete or throw away. */
  danger?: boolean;
}

interface Open extends DialogOptions {
  resolve: (yes: boolean) => void;
}

export const dialog = $state<{ open: Open | null }>({ open: null });

/** Asks a yes/no question. Resolves true if the confirming button was tapped. */
export function ask(opts: DialogOptions): Promise<boolean> {
  dialog.open?.resolve(false);
  return new Promise((resolve) => {
    dialog.open = { ok: 'OK', cancel: 'Cancel', ...opts, resolve };
  });
}

/** Shows a message with a single OK button. */
export async function tell(title: string, message?: string): Promise<void> {
  dialog.open?.resolve(false);
  await new Promise<boolean>((resolve) => {
    dialog.open = { title, message, ok: 'OK', resolve };
  });
}

/** The common "unsaved changes" question, used by the editors. */
export const askDiscard = () =>
  ask({ title: 'Discard changes?', message: "Your changes haven't been saved.", ok: 'Discard', cancel: 'Keep editing', danger: true });

/** Closes the open dialog with the given answer. Returns false if none was open. */
export function answer(yes: boolean): boolean {
  const d = dialog.open;
  if (!d) return false;
  dialog.open = null;
  d.resolve(yes);
  return true;
}
