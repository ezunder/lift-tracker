/** For number fields: Enter (or the phone keyboard's Done key) closes the keyboard and leaves the field. */
export function closeOnEnter(e: KeyboardEvent & { currentTarget: HTMLInputElement }): void {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  e.currentTarget.blur();
}
