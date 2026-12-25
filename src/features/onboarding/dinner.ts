/** Jollof rice, fried plantain and chicken, seen from above on a plate with a radius of 100. Drawn once. */
import type { SkCanvas, Skia } from '@shopify/react-native-skia';

export function drawDinner(skia: typeof Skia, canvas: SkCanvas): void {
  const paint = skia.Paint();
  paint.setAntiAlias(true);
  const colour = (value: string) => {
    paint.setColor(skia.Color(value));
    return paint;
  };
  const oval = (x: number, y: number, rx: number, ry: number, value: string) => canvas.drawOval(skia.XYWHRect(x - rx, y - ry, rx * 2, ry * 2), colour(value));
  const shape = (svg: string, value: string) => {
    const path = skia.Path.MakeFromSVGString(svg);
    if (path) canvas.drawPath(path, colour(value));
  };
  const turned = (x: number, y: number, degrees: number, draw: () => void) => {
    canvas.save();
    canvas.translate(x, y);
    canvas.rotate(degrees, 0, 0);
    draw();
    canvas.restore();
  };
  // The same "random" numbers each time, so the meal never changes.
  let seed = 7;
  const next = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // The plate keeps the yellow rim of the gym plate that it was a moment ago.
  oval(0, 0, 100, 100, '#F5B700');
  oval(0, 0, 91, 91, '#FFFDF9');
  oval(0, 2, 74, 74, '#DDD6C6');
  oval(0, 0, 73, 73, '#F4EFE4');

  // Rice.
  shape('M-60 -8C-64 -44 -34 -64 -2 -60C26 -58 34 -38 26 -12C20 12 -4 30 -28 28C-48 26 -58 12 -60 -8Z', '#A93A14');
  shape('M-58 -12C-61 -44 -34 -62 -3 -58C22 -56 31 -38 23 -14C17 8 -5 24 -28 23C-46 22 -56 8 -58 -12Z', '#CF4F1E');
  const grains = ['#E9692F', '#F58A48', '#D9571F', '#F9A566', '#C2461A'];
  for (let grain = 0; grain < 230; grain += 1) {
    const angle = next() * Math.PI * 2;
    const far = Math.sqrt(next());
    const x = -17 + Math.cos(angle) * far * 38;
    const y = -18 + Math.sin(angle) * far * 38;
    turned(x, y, next() * 180, () => canvas.drawRRect(skia.RRectXY(skia.XYWHRect(-3.6, -1.35, 7.2, 2.7), 1.35, 1.35), colour(grains[Math.floor(next() * grains.length)] ?? '#E9692F')));
  }
  [[-34, -34], [-6, -42], [-22, -8], [6, -20], [-42, -12]].forEach(([x = 0, y = 0]) => oval(x, y, 2.6, 2.6, '#3F8F3F'));

  // Plantain.
  [[-24, 47, -8], [0, 52, 4], [23, 46, 18], [-42, 32, -30]].forEach(([x = 0, y = 0, degrees = 0]) =>
    turned(x, y, degrees, () => {
      oval(1.5, 3, 16.5, 11.5, '#7E4B0B');
      oval(0, 0, 16.5, 11.5, '#A9650F');
      oval(0, -0.6, 14.4, 9.6, '#F0B43B');
      oval(0, -0.6, 10, 6, '#F7C75B');
      [-5, 0, 5].forEach((dot) => oval(dot, -0.6 + (dot ? 1 : -1), 1.1, 1.6, '#9A5E12'));
    }),
  );

  // Chicken.
  turned(40, 2, 62, () => {
    canvas.drawRRect(skia.RRectXY(skia.XYWHRect(24, -4, 30, 8), 4, 4), colour('#EADBBE'));
    oval(54, -3.6, 5.4, 5.4, '#F6EAD2');
    oval(54, 3.8, 5.4, 5.4, '#F6EAD2');
    shape('M-32 4C-34 -20 -10 -28 10 -19C22 -14 30 -7 33 0C27 9 18 16 6 21C-14 29 -30 23 -32 4Z', '#5E2A0E');
    shape('M-31 1C-33 -21 -10 -28 10 -20C21 -15 29 -8 32 -1C26 7 17 13 5 18C-14 25 -29 20 -31 1Z', '#9B4B18');
    shape('M-25 -4C-23 -18 -8 -22 8 -15C2 -12 -14 -13 -19 1C-22 3 -25 1 -25 -4Z', '#C97A38');
    [[-10, 4], [2, 6], [12, 0], [-2, -4], [-16, 10]].forEach(([x = 0, y = 0]) => oval(x, y, 1.7, 1.2, '#5E2A0E'));
  });
}
