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

export interface Link {
  /** Empty for a line of plain text, such as a book. */
  url: string;
  /** Empty when only a web address was given. */
  label: string;
}

const isUrl = (w: string) => /^https?:\/\//i.test(w);
const isBareUrl = (w: string) => /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}([/?#]|$)/i.test(w);

/**
 * Reads a list of links, one per line: "Title https://example.com", or only the address. A line may
 * also hold several addresses separated by spaces. "https://" is added where missing.
 */
export function parseLinks(text: string): Link[] {
  return text.split('\n').flatMap((line): Link[] => {
    const words = line.split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    if (words.every((w) => isUrl(w) || isBareUrl(w))) return words.map((w) => ({ url: isUrl(w) ? w : `https://${w}`, label: '' }));
    const url = words.findLast(isUrl) ?? '';
    return [{ url, label: words.filter((w) => w !== url).join(' ') }];
  });
}

/** Back to text, one link per line. */
export const linksText = (links: Link[]) => links.map((l) => [l.label, l.url].filter(Boolean).join(' ')).join('\n');

export type LinkKind = 'video' | 'web' | 'journal';

const VIDEO_LABEL = /^video:\s*/i;

function linkKind({ url, label }: Link): LinkKind {
  return VIDEO_LABEL.test(label) || /^(youtu\.be|((m|music)\.)?youtube(-nocookie)?\.com|(player\.)?vimeo\.com)$/.test(siteName(url)) ? 'video' : 'web';
}

/**
 * Links in the order they're shown: articles, then videos, each from A to Z. The icon says which ones
 * are videos, so a title's "Video:" is left out.
 */
export function sortedLinks(text: string, journals = false): (Link & { kind: LinkKind })[] {
  const shown = (l: Link) => l.label || siteName(l.url);
  return parseLinks(text)
    .map((l) => ({ ...l, kind: journals ? ('journal' as const) : linkKind(l), label: l.url ? l.label.replace(VIDEO_LABEL, '') : l.label }))
    .sort((a, b) => Number(a.kind === 'video') - Number(b.kind === 'video') || shown(a).localeCompare(shown(b), undefined, { numeric: true, sensitivity: 'base', ignorePunctuation: true }));
}

/** "muscleandstrength.com" for showing a link. */
export function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
