// Black-and-white line drawings are shown reversed in the dark theme (see .drawing in app.css).
// They're recognized by looking at the picture, so it works for people's own pictures too.

const SIZE = 160;

/** Shares of the picture, from 0 to 1, that are colored, white, and gray. */
export function measure(img: HTMLImageElement): { color: number; white: number; gray: number } {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  // Unsmoothed, so thin black lines on white don't turn gray.
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.drawImage(img, 0, 0, SIZE, SIZE);
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE);
  let color = 0;
  let white = 0;
  let gray = 0;
  for (let i = 0; i < data.length; i += 4) {
    const high = Math.max(data[i], data[i + 1], data[i + 2]);
    const low = Math.min(data[i], data[i + 1], data[i + 2]);
    if (high - low > 24) color++;
    else if (low > 225) white++;
    else if (high > 70) gray++;
  }
  const all = SIZE * SIZE;
  return { color: color / all, white: white / all, gray: gray / all };
}

/** Photos have color or a lot of gray. Drawings are nearly all white, with black lines. */
export function isDrawing(img: HTMLImageElement): boolean {
  const { color, white, gray } = measure(img);
  return color < 0.005 && white > 0.6 && gray < 0.1;
}

/** For an exercise picture: use:drawing. It stays hidden until it's checked, so it never flashes white first. */
export function drawing(img: HTMLImageElement) {
  const check = () => {
    try {
      img.classList.toggle('drawing', isDrawing(img));
    } catch {
      // Shown as it is.
    }
    img.style.visibility = '';
  };
  const failed = () => (img.style.visibility = '');
  img.addEventListener('load', check);
  img.addEventListener('error', failed);
  if (img.complete && img.naturalWidth) check();
  else img.style.visibility = 'hidden';
  return {
    destroy() {
      img.removeEventListener('load', check);
      img.removeEventListener('error', failed);
    },
  };
}
