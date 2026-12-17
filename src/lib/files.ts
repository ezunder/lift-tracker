import { tell } from './dialog.svelte.ts';

/**
 * Backup files and picture packs hold JSON but are saved as .txt, because Chrome's share sheet
 * only accepts a short list of file types (pictures, media, PDF and plain text), not .json.
 */
export const DATA_FILE_TYPE = 'text/plain';
export const DATA_FILE_EXT = '.txt';
/** For the file picker: new .txt files and older .json ones. */
export const DATA_FILE_ACCEPT = '.txt,text/plain,.json,application/json';

/**
 * Saves a file. On phones this opens the share sheet (Files, iCloud, Google Drive, email…);
 * elsewhere, or where sharing isn't available for this kind of file, the browser downloads it.
 */
export async function saveFile(blob: Blob, filename: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], filename, { type: blob.type });
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return 'cancelled';
      // Otherwise fall through to a download.
    }
  }
  if (touch) {
    // On a phone a download lands quietly in Downloads, so say where it went.
    void tell('Saved to Downloads', `This kind of file can't go to the share sheet, so "${filename}" was saved in your Downloads folder.\n\nTo put it in Google Drive, open the Files app, long-press the file, then tap Share and choose Drive.`);
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return 'downloaded';
}

/** Opens the file picker and resolves with the chosen file, or null. */
export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}
