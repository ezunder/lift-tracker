export interface Video {
  id: string;
  /** A vertical YouTube Short. */
  short: boolean;
}

/** The video in a YouTube link: watch?v=, youtu.be/, shorts/, embed/ or live/. null for anything else. */
export function youtubeVideo(url: string): Video | null {
  const m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|(shorts)\/|embed\/|live\/|v\/))([\w-]{11})(?![\w-])/i.exec(url);
  return m ? { id: m[2], short: !!m[1] } : null;
}

/** Preview pictures to try, best first: not every video has the larger ones. */
export const videoPreviews = ({ id, short }: Video) =>
  [short ? 'oardefault' : 'maxresdefault', 'hqdefault'].map((size) => `https://i.ytimg.com/vi/${id}/${size}.jpg`);

/** An exercise's web links: one, or several separated by spaces or new lines. "https://" is added where missing. */
export const splitLinks = (text: string) =>
  text
    .split(/\s+/)
    .filter(Boolean)
    .map((u) => (/^https?:\/\//i.test(u) ? u : `https://${u}`));

/** "muscleandstrength.com" for showing a link. */
export function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
