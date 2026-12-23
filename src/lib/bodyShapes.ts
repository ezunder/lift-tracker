/*!
 * Body outlines adapted from react-body-highlighter (https://github.com/GV79/react-body-highlighter).
 *
 * MIT License
 *
 * Copyright (c) 2020 GV79
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import type { MuscleId } from './muscles.ts';

/** One shape: the muscle it belongs to (null for the knees) and its polygon points, in a 100 × 200 box. */
export type Shape = [MuscleId | null, string];

const MALE_FRONT: Shape[] = [
  ['chest', '51.8 41.6 51 55.1 58 58 67.8 55.5 70.6 47.3 62 41.6'],
  ['chest', '29.8 46.5 31.4 55.5 40.8 58 48.2 55.1 47.8 42 37.6 42'],
  ['obliques', '68.6 63.3 67.3 57.1 58.8 59.6 60 64.1 60.4 83.3 65.7 78.8 66.5 69.8'],
  ['obliques', '33.9 78.4 33.1 71.8 31 63.3 32.2 57.1 40.8 59.2 39.2 63.3 39.2 83.7'],
  ['abs', '56.3 59.2 58 64.1 58.4 78 58.4 92.7 56.3 98.4 55.1 104.1 51.4 107.8 51 84.5 50.6 67.3 51 57.1'],
  ['abs', '43.7 58.8 48.6 57.1 49 67.3 48.6 84.5 48.2 107.3 44.5 103.7 40.8 91.4 40.8 78.4 41.2 64.5'],
  ['biceps', '16.7 68.2 18 71.4 22.9 66.1 29 53.9 27.8 49.4 20.4 55.9'],
  ['biceps', '71.4 49.4 70.2 54.7 76.3 66.1 81.6 71.8 82.9 69 78.8 55.5'],
  ['triceps', '69.4 55.5 69.4 61.6 75.9 72.7 77.6 70.2 75.5 67.3'],
  ['triceps', '22.4 69.4 29.8 55.5 29.8 60.8 22.9 73.1'],
  ['neck', '55.5 23.7 50.6 33.5 50.6 39.2 61.6 40 70.6 44.9 69.4 36.7 63.3 35.1 58.4 30.6'],
  ['neck', '29 44.9 30.2 37.1 36.3 35.1 41.2 30.2 44.5 24.5 49 33.9 48.6 39.2 38 39.6'],
  ['front-delts', '78.4 53.1 79.6 47.8 79.2 41.2 75.9 38 71 36.3 72.2 42.9 71.4 47.3'],
  ['front-delts', '28.2 47.3 21.2 53.1 20 47.8 20.4 40.8 24.5 37.1 28.6 37.1 26.9 43.3'],
  ['abductors', '52.7 110.2 54.3 124.9 60 110.2 62 100 64.9 94.3 60 92.7 56.7 104.5'],
  ['abductors', '47.8 110.6 44.9 125.3 42 115.9 40.4 113.1 39.6 107.3 38 102.4 34.7 93.9 39.6 92.2 41.6 99.2 43.7 105.3'],
  ['quads', '34.7 98.8 37.1 108.2 37.1 127.8 34.3 137.1 31 132.7 29.4 120 28.2 111.4 29.4 100.8 32.2 94.7'],
  ['quads', '63.3 105.7 64.5 100 66.9 94.7 70.2 101.2 71 111.8 68.2 133.1 65.3 137.6 62.4 128.6 62 111.4'],
  ['quads', '38.8 129.4 38.4 112.2 41.2 118.4 44.5 129.4 42.9 135.1 40 146.1 36.3 146.5 35.5 140'],
  ['quads', '59.6 145.7 55.5 129 60.8 113.9 61.2 130.2 64.1 139.6 62.9 146.5'],
  ['quads', '32.7 138.4 26.5 145.7 25.7 136.7 25.7 127.3 26.9 114.3 29.4 133.5'],
  ['quads', '71.8 113.1 73.9 124.1 73.9 140.4 72.7 145.7 66.5 138.4 70.2 133.5'],
  [null, '33.9 140 34.7 143.3 35.5 147.3 36.3 151 35.1 156.7 29.8 156.7 27.3 152.7 27.3 147.3 30.2 144.1'],
  [null, '65.7 140 72.2 147.8 72.2 152.2 69.8 157.1 64.9 156.7 62.9 151'],
  ['calves', '71.4 160.4 73.5 153.5 76.7 161.2 79.6 167.8 78.4 187.8 79.6 195.5 74.7 195.5'],
  ['calves', '24.9 194.7 27.8 164.9 28.2 160.4 26.1 154.3 24.9 157.6 22.4 161.6 20.8 167.8 22 188.2 20.8 195.5'],
  ['calves', '72.7 195.1 69.8 159.2 65.3 158.4 64.1 162.4 64.1 165.3 65.7 177.1'],
  ['calves', '35.5 158.4 35.9 162.4 35.9 166.9 35.1 172.2 35.1 176.7 32.2 182 30.6 187.3 26.9 194.7 27.3 187.8 28.2 180.4 28.6 175.5 29 169.8 29.8 164.1 30.2 158.8'],
  ['forearms', '6.1 88.6 10.2 75.1 14.7 70.2 16.3 74.3 19.2 73.5 4.5 97.6 0 100'],
  ['forearms', '84.5 69.8 83.3 73.5 80 73.1 95.1 98.4 100 100.4 93.5 89.4 89.8 76.3'],
  ['forearms', '77.6 72.2 77.6 77.6 80.4 84.1 85.3 89.8 92.2 101.2 94.7 99.6'],
  ['forearms', '6.9 101.2 13.5 90.6 18.8 84.1 21.6 77.1 21.2 71.8 4.9 98.8'],
];

const MALE_BACK: Shape[] = [
  ['traps', '44.7 21.7 47.7 21.7 47.2 38.3 47.7 64.7 38.3 53.2 35.3 40.9 31.1 36.6 39.1 33.2 43.8 27.2'],
  ['traps', '52.3 21.7 55.7 21.7 56.6 27.2 60.9 32.8 68.9 36.6 64.7 40.4 61.7 53.2 52.3 64.7 53.2 38.3'],
  ['rear-delts', '29.4 37 23 39.1 17.4 44.3 18.3 53.6 24.3 49.4 27.2 46.4'],
  ['rear-delts', '71.1 37 78.3 39.6 82.6 44.7 81.7 53.6 74.9 48.9 72.3 45.1'],
  ['upper-back', '31.1 38.7 28.1 48.9 28.5 55.3 34 75.3 47.2 71.1 47.2 66.4 36.6 54 33.6 41.3'],
  ['upper-back', '68.9 38.7 71.9 49.4 71.5 56.2 66 75.3 52.8 71.1 52.8 66.4 63.4 54.5 66.4 41.7'],
  ['triceps', '26.8 49.8 17.9 55.7 14.5 72.3 16.6 81.7 21.7 63.8 26.8 55.7'],
  ['triceps', '73.6 50.2 82.1 55.7 86 73.2 83.4 82.1 77.9 63 73.2 55.7'],
  ['triceps', '26.8 58.3 26.8 68.5 23 75.3 19.1 77.4 22.6 65.5'],
  ['triceps', '72.8 58.3 77 64.7 80.4 77.4 76.6 75.3 72.8 68.9'],
  ['lower-back', '47.7 72.8 34.5 77 35.3 83.4 49.4 102.1 46.8 83'],
  ['lower-back', '52.3 72.8 65.5 77 64.7 83.4 50.6 102.1 53.2 83.8'],
  ['forearms', '86.4 75.7 91.1 83.4 93.2 94 100 106.4 96.2 104.3 88.1 89.4 84.3 83.8'],
  ['forearms', '13.6 75.7 8.9 83.8 6.8 93.6 0 106.4 3.8 104.3 12.3 88.5 15.7 83'],
  ['forearms', '81.3 79.6 77.4 77.9 79.1 84.7 91.1 103.8 93.2 108.9 94.5 104.7'],
  ['forearms', '18.7 79.6 22.1 77.9 20.9 84.3 9.4 103 6.8 108.5 5.1 104.7'],
  ['glutes', '44.7 99.6 30.2 108.5 29.8 118.7 31.5 126 47.2 121.3 49.4 114.9'],
  ['glutes', '55.3 99.1 51.1 114.5 52.3 120.9 68.1 126 69.8 119.1 69.4 108.5'],
  ['adductors', '48.1 123 44.7 123 41.3 125.5 45.1 144.3 48.5 135.7 48.9 129.4'],
  ['adductors', '51.9 122.6 55.7 123.4 59.1 126 54.9 144.3 51.9 136.2 51.1 129.4'],
  ['hamstrings', '28.9 122.1 31.1 129.4 36.6 126 35.3 135.3 34.5 150.2 29.4 158.3 28.9 146.8 27.7 141.3 27.2 131.5'],
  ['hamstrings', '71.5 121.7 69.4 128.9 63.8 126 65.5 136.6 66.4 150.2 71.1 158.3 71.5 147.7 72.8 142.1 73.6 131.9'],
  ['hamstrings', '38.7 125.5 44.3 146 40.4 166.8 36.2 152.8 37 135.3'],
  ['hamstrings', '61.7 125.5 63.4 136.2 64.3 153.2 60 166.8 56.2 146.4'],
  [null, '34.5 153.2 31.1 159.1 33.6 166.4 37.4 162.6'],
  [null, '66.4 153.6 63 163 66.8 166.4 69.4 159.1'],
  ['calves', '29.4 160.4 28.5 167.2 24.7 179.6 23.8 192.8 25.5 197 28.5 193.2 29.8 180 31.9 171.1 31.9 166.8'],
  ['calves', '37.4 165.1 35.3 167.7 33.2 171.9 31.1 180.4 30.2 191.9 34 200 38.7 190.6 39.1 168.9'],
  ['calves', '63 165.1 61.3 168.5 61.7 190.6 66.4 199.6 70.6 191.9 68.9 179.6 66.8 170.2'],
  ['calves', '70.6 160.4 72.3 168.5 75.7 179.1 76.6 192.8 74.5 196.6 72.3 193.6 70.6 179.6 68.1 168.1'],
  ['calves', '28.5 195.7 30.2 195.7 33.6 201.7 30.6 220 28.5 213.6 26.8 198.3'],
  ['calves', '69.8 195.7 71.9 195.7 73.6 198.3 71.9 213.2 70.2 219.6 67.2 202.1'],
];

// The silhouettes drawn behind the muscles, with hands and feet. These are original, not from the
// package above. Each lists one half of the body, from the crown down to the crotch; the other half
// is its mirror image around x = 50. The part between the bars is the arm.
const FRONT_HALF =
  '50 -2.5 56.3 -0.8 60 4.5 60.6 11 59.4 17.5 57.6 22.5 58.2 26.5 61 31 65.5 33.6 72 34.8 | 78.5 37 82 42 82.2 49 82.8 56 85 64 88 70.5 92.2 77 95.8 88 102 98 ' +
  '103.6 100.2 105.6 101.8 107.4 104 108.3 106.5 108 108.4 107.8 110 107.1 111.8 105.9 113.1 104.5 113.9 102.9 114.8 101.3 115.3 99.5 115.5 97 114.6 94.8 112.1 93.6 108.5 92.2 103.8 ' +
  '88.5 98 83 91 78 85 75.5 78.5 72.5 71.5 | 69.6 65.5 68.8 71 67.8 79 66.6 86 68 92.5 71.5 99.5 74 109 76 119 76.4 130 76 141 74.8 149 76 156 ' +
  '80 163.5 82 171 81.5 181 80.8 190 81.6 197 85 203.5 88 208.5 86 212 79 212.6 73.5 211.5 72 206 72.4 200 70 193 66 184 62.8 175 61.8 165 62.6 157 60.8 150 ' +
  '57 142 54 132 51.8 121 50 114';
const BACK_HALF =
  '50 -2.5 56.8 -0.8 60.7 5 60.9 12 59.3 18 57.8 22.5 58.6 27 62.2 31.4 70 34.4 | 79 37.2 84.3 42.5 84.6 51 86.2 60 88.4 72 93 81.5 95.8 92.5 101.5 104 ' +
  '104.4 107.1 107 109.6 108.6 112.8 108.8 115.7 107.6 117.2 106.1 118.7 104.6 119.6 103.1 120.6 101.2 121 99.3 121.4 96.8 120.5 94.5 118 93.2 114.5 91.8 109.8 ' +
  '88 103.5 82 94 77 86 75.2 78.5 72.8 72 | 71.2 64 69.8 70 67.8 78 66.8 85 68 93 71.2 101 72.6 110 73.8 120 75.9 131 75.2 142 73.8 151 74 160 ' +
  '76 170 78.6 180 79.2 191 77 201 75 212 75.5 219 79 225 78 229.5 71.5 230.5 65.8 229 65.2 222 66 212 64 202 60 193 59 181 58.8 170 56.8 159 ' +
  '53.6 148 50.8 138 50 123';

/** Finger and thumb lines on the right-hand fist; the other fist is the mirror image. */
const FRONT_FIST = ['M103 104.4Q101.3 103.8 101.2 106Q99.1 105.1 98.8 107.3Q96.7 106.5 96.5 108.7Q94.4 107.8 94.3 110.4', 'M101.2 106L105.3 113.2M98.8 107.3L103 114.5M96.5 108.7L100.3 115.4', 'M108 108.4C107.2 109.2 105.8 108.8 104.9 107.1S103 103.6 100.6 102.4'];
const BACK_FIST = ['M106.3 115.8L107.1 117.1M103.6 118.1L104.3 119.4M100.3 119.5L101 120.8'];

type Point = [number, number];
const round = (v: number) => Math.round(v * 10) / 10;

/** Straight-line interpolation in a table of [y, value] rows. */
function lookup(table: Point[], y: number): number {
  const i = table.findIndex(([ty]) => ty >= y);
  if (i < 0) return table[table.length - 1][1];
  if (i === 0) return table[0][1];
  const [[y0, v0], [y1, v1]] = [table[i - 1], table[i]];
  return v0 + ((v1 - v0) * (y - y0)) / (y1 - y0);
}

// The female figure is the male one reshaped, so both keep the same muscles and style.
/** Width at each height, compared with the male figure: slimmer shoulders and waist, wider hips. */
const FEMALE_WIDTH: Point[] = [
  [-3, 0.97], [12, 0.94], [20, 0.88], [27, 0.78], [34, 0.85], [46, 0.88], [57, 0.86], [68, 0.82], [82, 0.79], [90, 0.88],
  [99, 1], [109, 1.06], [118, 1.06], [130, 1.02], [145, 0.95], [160, 0.9], [180, 0.86], [200, 0.84],
];
/** The middle of the arm at each height, as a distance from the body's center line. */
const ARM_MIDDLE: Point[] = [[45, 26], [60, 28], [71, 30.5], [85, 36], [100, 46], [116, 53]];
const ARM_MUSCLES: (MuscleId | null)[] = ['front-delts', 'rear-delts', 'biceps', 'triceps', 'forearms'];

function toFemale([x, y]: Point, arm: boolean): Point {
  const side = x < 50 ? -1 : 1;
  const d = Math.abs(x - 50);
  const middle = lookup(ARM_MIDDLE, y);
  return [50 + side * (arm ? middle + (d - middle) * 0.84 - 3.6 : d * lookup(FEMALE_WIDTH, y)), y];
}

/** Applies toFemale to every "x y" pair in polygon points or a path. */
const reshape = (text: string, arm: boolean) =>
  text.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => toFemale([+x, +y], arm).map(round).join(' '));

const FEMALE_CHEST = [
  [1.4, 42], [10, 41.8], [15.2, 43.8], [17.7, 47.6], [17.2, 53], [14.4, 57.2], [10, 59], [5, 58], [1.6, 55],
];

function femaleShapes(shapes: Shape[]): Shape[] {
  const chest = [1, -1].map((side): Shape => ['chest', FEMALE_CHEST.map(([d, y]) => `${50 + side * d} ${y}`).join(' ')]);
  const rest = shapes
    .filter(([id]) => id !== 'chest')
    .map(([id, points]): Shape => {
      const p = reshape(points, ARM_MUSCLES.includes(id));
      // The stomach muscles start a little lower, to make room for the chest.
      const lower = (y: number) => (y < 61 ? y + 2 : y);
      return [id, id === 'abs' || id === 'obliques' ? p.replace(/(\S+) (\S+)/g, (_, x, y) => `${x} ${round(lower(+y))}`) : p];
    });
  return shapes.some(([id]) => id === 'chest') ? [...chest, ...rest] : rest;
}

/** A smooth closed curve through the half's points and their mirror image. */
function silhouette(half: string, female: boolean): string {
  const right = half.split('|').flatMap((part, section) => {
    const n = part.trim().split(/\s+/).map(Number);
    const pts: Point[] = [];
    for (let i = 0; i < n.length; i += 2) pts.push(female ? toFemale([n[i], n[i + 1]], section === 1) : [n[i], n[i + 1]]);
    return pts;
  });
  const pts = [...right, ...right.slice(1, -1).reverse().map(([x, y]): Point => [100 - x, y])];
  const at = (i: number) => pts[(i + pts.length) % pts.length];
  let d = `M${at(0).map(round).join(' ')}`;
  for (let i = 0; i < pts.length; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${round(b[0] + (c[0] - a[0]) / 6)} ${round(b[1] + (c[1] - a[1]) / 6)} ${round(c[0] - (e[0] - b[0]) / 6)} ${round(c[1] - (e[1] - b[1]) / 6)} ${round(c[0])} ${round(c[1])}`;
  }
  return d + 'Z';
}

/** One view of the body: its silhouette, the lines on the fists, and the muscles. */
export interface Figure {
  outline: string;
  fist: string[];
  shapes: Shape[];
}
export type BodyType = 'male' | 'female';

export const FIGURES: Record<BodyType, { front: Figure; back: Figure }> = {
  male: {
    front: { outline: silhouette(FRONT_HALF, false), fist: FRONT_FIST, shapes: MALE_FRONT },
    back: { outline: silhouette(BACK_HALF, false), fist: BACK_FIST, shapes: MALE_BACK },
  },
  female: {
    front: { outline: silhouette(FRONT_HALF, true), fist: FRONT_FIST.map((l) => reshape(l, true)), shapes: femaleShapes(MALE_FRONT) },
    back: { outline: silhouette(BACK_HALF, true), fist: BACK_FIST.map((l) => reshape(l, true)), shapes: femaleShapes(MALE_BACK) },
  },
};
