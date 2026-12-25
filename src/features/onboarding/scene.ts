/**
 * The whole onboarding is one drawing. `drawScene` paints a single frame from a handful of numbers, and the
 * finger moves the most important one, so half a swipe is always half a movement and swiping back undoes it.
 * Everything here runs on the UI thread. It imports no code, so `scripts/preview-scene.mjs` can draw frames too.
 */
import type { SkCanvas, SkColor, SkFont, Skia, SkPaint, SkPath, SkPicture } from '@shopify/react-native-skia';

export interface SceneColours {
  wall: SkColor; floor: SkColor; ink: SkColor; soft: SkColor; iron: SkColor; steel: SkColor; steelLight: SkColor; steelDark: SkColor;
  red: SkColor; redDark: SkColor; blue: SkColor; blueDark: SkColor; yellow: SkColor; yellowDark: SkColor; white: SkColor; black: SkColor; progress: SkColor;
  /** What the lift turns the background into, and the text on it. */
  flood: SkColor;
}
export interface SceneKit {
  width: number;
  height: number;
  colours: SceneColours;
  mark: SkPath;
  /** The dinner, drawn once at a radius of 100. */
  dinner: SkPicture;
  large: SkFont;
  figure: SkFont;
  small: SkFont;
}
export interface SceneState {
  /** Where the swipe is: 0 is the first scene and 4 is the last. */
  p: number;
  /** How far the bar has grown out of the mark, from 0 to 1. */
  grow: number;
  /** How far the bar is above its place, as a part of the screen's height. */
  above: number;
  /** The swing of the bar's ends after a knock, in points. */
  swing: number;
  /** The hold in the last scene, from 0 on the floor to 1 locked out. */
  lift: number;
  spin: number;
  flood: number;
  /** The life of a puff of chalk after a landing, from 0 to 1. Nothing is drawn at 0 and 1. */
  chalk: number;
}

const barAt = [0.42, 0.44, 0.5, 0.53, 0.655];
/** Weights of the sample chart, from 0 at the bottom to 1 at the top. */
const chart = [0.1, 0.05, 0.2, 0.17, 0.34, 0.31, 0.5, 0.56, 0.53, 0.76, 0.9];
/** Distance from the middle, radius and thickness of each plate. The heaviest is on the inside. */
const plates = { red: [110, 92, 27], blue: [141, 82, 23], yellow: [168, 72, 19] } as const;
export type PlateName = keyof typeof plates;
/** The moment, in scenes, at which each pair locks onto the bar. The screen knocks and vibrates there. */
export const locksAt = { red: 0.55, blue: 1.45, yellow: 3.55 } as const;

function part(value: number, from: number, to: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (value - from) / (to - from)));
}
function mix(a: number, b: number, t: number): number {
  'worklet';
  return a + (b - a) * t;
}
function smooth(t: number): number {
  'worklet';
  return t * t * (3 - 2 * t);
}
function out(t: number): number {
  'worklet';
  return 1 - (1 - t) ** 3;
}
function along(stops: readonly number[], p: number): number {
  'worklet';
  const index = Math.min(stops.length - 2, Math.max(0, Math.floor(p)));
  return mix(stops[index] ?? 0, stops[index + 1] ?? 0, smooth(part(p, index, index + 1)));
}

/** Android leaves its navigation bar out of the height of the window. The floor goes on below it. */
export const belowScreen = 120;
/** Points per unit of the drawing, so that a small phone shows the same picture. */
export function unitOf(width: number, height: number): number {
  'worklet';
  return Math.min(1.3, Math.max(0.74, Math.min(width / 393, height / 800)));
}

/** Where the middle of the bar is, and how much it bends. Login uses the same numbers to carry on from here. */
export function barPlace(state: SceneState, width: number, height: number): { y: number; bend: number; rest: number } {
  'worklet';
  const unit = unitOf(width, height);
  const rest = along(barAt, state.p) * height;
  // The bar gives way before the plates leave the floor. That is what makes it look heavy.
  const strain = smooth(part(state.lift, 0, 0.3)) * (1 - 0.35 * smooth(part(state.lift, 0.75, 1)));
  const travel = smooth(part(state.lift, 0.22, 1));
  const bend = state.swing * unit + 5 * unit + strain * 40 * unit;
  return { rest, bend, y: rest - state.above * height - strain * 17 * unit - travel * height * 0.31 };
}

export function drawScene(skia: typeof Skia, canvas: SkCanvas, kit: SceneKit, state: SceneState): void {
  'worklet';
  const { width, height, colours } = kit;
  const { p } = state;
  const unit = unitOf(width, height);
  const middle = width / 2;
  const half = middle + 24;
  const { y: barY, bend, rest } = barPlace(state, width, height);
  const radius = plates.red[1] * unit;
  const floorY = rest + radius;
  const heightAt = (x: number) => barY + bend * (x / half) ** 2;
  const slopeAt = (x: number) => (Math.atan((2 * bend * x) / half ** 2) * 180) / Math.PI;

  const paint: SkPaint = skia.Paint();
  paint.setAntiAlias(true);
  const line: SkPaint = skia.Paint();
  line.setAntiAlias(true);
  line.setStyle(1);
  line.setStrokeCap(1);
  line.setStrokeJoin(1);
  const fill = (colour: SkColor, alpha = 1): SkPaint => {
    paint.setColor(colour);
    if (alpha < 1) paint.setAlphaf(alpha);
    return paint;
  };
  const stroke = (colour: SkColor, wide: number, alpha = 1): SkPaint => {
    line.setColor(colour);
    if (alpha < 1) line.setAlphaf(alpha);
    line.setStrokeWidth(wide);
    return line;
  };
  const box = (x: number, y: number, w: number, h: number) => skia.XYWHRect(x, y, w, h);
  const oval = (x: number, y: number, rx: number, ry: number, colour: SkPaint) => canvas.drawOval(box(x - rx, y - ry, rx * 2, ry * 2), colour);
  const write = (text: string, x: number, y: number, font: SkFont, colour: SkColor, alpha: number, anchor: 0 | 0.5 | 1) => {
    if (alpha <= 0) return;
    canvas.drawText(text, x - font.getTextWidth(text) * anchor, y, fill(colour, alpha), font);
  };

  // The room: a wall and a floor. The lift floods both with one colour from the middle of the bar.
  canvas.drawRect(box(0, 0, width, height + belowScreen), fill(colours.wall));
  canvas.drawRect(box(0, floorY, width, height + belowScreen - floorY), fill(colours.floor));
  const flooded = state.flood > 0;
  if (flooded) canvas.drawCircle(middle, barY, state.flood * Math.hypot(width, height + belowScreen), fill(colours.flood));

  /** A soft patch on the floor below something, weaker the higher it hangs. */
  const shadow = (x: number, wide: number, bottom: number) => {
    const gap = Math.max(0, floorY - bottom);
    const strength = Math.max(0, 1 - gap / (height * 0.3)) * (1 - state.flood);
    if (strength > 0) oval(x, floorY + 5 * unit, wide * (1 + gap / (height * 0.5)), 7 * unit, fill(colours.black, 0.2 * strength));
  };

  // The scene's own clock for every part.
  const roll = (name: PlateName, from: number, to: number, place: number) => {
    const t = part(p, from, to);
    // Fast on the floor, then a slower push along the sleeve.
    const x = mix(half + radius * 1.1, place, out(t));
    return { t, x };
  };
  // The red plates stop further out, which leaves room for the split bar. The blue ones then push them in.
  const redPlace = mix(Math.min(152 * unit, middle - 34 * unit), plates.red[0] * unit, smooth(part(p, 1.2, locksAt.blue)));
  const red = roll('red', 0.08, locksAt.red, redPlace);
  // The edge of each red plate looks around the corner of the first scene, as an invitation to swipe.
  const waiting = half + 34 * unit + part(state.above, 0, 0.02) * 60 * unit + (1 - part(state.grow, 0.9, 1)) * 60 * unit;
  red.x = mix(waiting, redPlace, out(red.t));
  const blue = roll('blue', 1.05, locksAt.blue, plates.blue[0] * unit);
  const yellow = roll('yellow', 3.2, locksAt.yellow, plates.yellow[0] * unit);

  // Two stands hold the empty bar. They sink away once the red plates can carry it.
  const sunk = smooth(part(p, 0.28, 0.5));
  if (sunk < 1) {
    const landed = 1 - part(state.above, 0, 0.02);
    for (const side of [-1, 1]) {
      const x = middle + side * 104 * unit;
      const top = mix(rest + 8 * unit, floorY, sunk);
      shadow(x, 30 * unit, floorY);
      const stand = skia.PathBuilder.Make();
      stand.moveTo(x - 9 * unit, top).lineTo(x + 9 * unit, top).lineTo(x + 20 * unit, floorY).lineTo(x - 20 * unit, floorY).close();
      const seen = state.grow * (0.4 + 0.6 * landed);
      canvas.drawPath(stand.detach(), fill(colours.steelDark, seen));
      canvas.drawRRect(skia.RRectXY(box(x - 14 * unit, top - 1, 28 * unit, 8 * unit * (1 - sunk)), 3, 3), fill(colours.iron, seen));
    }
  }

  // The steel. A curve through three points is exact here, because a loaded bar bends like a parabola.
  const reach = half * state.grow;
  const steel = (wide: number, colour: SkColor, lift: number) => {
    if (reach < 1) return;
    const drop = bend * (reach / half) ** 2;
    const path = skia.PathBuilder.Make();
    path.moveTo(middle - reach, barY + drop - lift).quadTo(middle, barY - drop - lift, middle + reach, barY + drop - lift);
    canvas.drawPath(path.detach(), stroke(colour, wide));
  };
  steel(13 * unit, colours.steelDark, 0);
  steel(10.6 * unit, colours.steel, 0.6 * unit);
  steel(2.8 * unit, colours.steelLight, 2.8 * unit);

  /** The thicker end of the bar in front of a plate's face, from `x` outwards. */
  const sleeve = (side: number, x: number) => {
    const end = half * state.grow;
    if (x >= end) return;
    const path = skia.PathBuilder.Make();
    path.moveTo(middle + side * x, heightAt(x)).quadTo(middle + side * (x + (end - x) / 2), heightAt(x + (end - x) / 2) - bend * ((end - x) / (2 * half)) ** 2 * 0.5, middle + side * end, heightAt(end));
    const shape = path.detach();
    line.setStrokeCap(0);
    canvas.drawPath(shape, stroke(colours.steelDark, 20 * unit));
    canvas.drawPath(shape, stroke(colours.steel, 17 * unit));
    canvas.save();
    canvas.translate(0, -4.6 * unit);
    canvas.drawPath(shape, stroke(colours.steelLight, 3 * unit));
    canvas.restore();
    line.setStrokeCap(1);
  };
  const bareEnd = redPlace - 12 * unit;
  for (const side of [-1, 1]) {
    if (state.grow < 0.5) break;
    const x = bareEnd;
    sleeve(side, x);
    canvas.save();
    canvas.rotate(slopeAt(x) * side, middle + side * x, heightAt(x));
    canvas.drawRRect(skia.RRectXY(box(middle + side * x - 5 * unit, heightAt(x) - 17 * unit, 10 * unit, 34 * unit), 3, 3), fill(colours.steelDark));
    canvas.restore();
  }

  /**
   * A plate seen at an angle. `turn` is 1 when it faces you and 0 when you see only its edge.
   * `side` is the end of the bar that it belongs to, so the outside face is the one that shows.
   */
  const plate = (x: number, y: number, r: number, thick: number, turn: number, angle: number, side: number, face: SkColor, dark: SkColor) => {
    const rx = r * turn;
    const edge = thick * Math.sqrt(Math.max(0, 1 - turn * turn));
    const front = x + (side * edge) / 2;
    const back = x - (side * edge) / 2;
    // The shadow that this plate throws on the one behind it.
    oval(back - side * 5 * unit, y + 3 * unit, rx + 1, r, fill(colours.black, 0.13 * (1 - state.flood * 0.6)));
    oval(back, y, rx, r, fill(dark));
    if (edge > 0.5) canvas.drawRect(box(Math.min(front, back), y - r, edge, r * 2), fill(dark));
    oval(front, y, rx, r, fill(face));
    oval(front, y, rx * 0.93, r * 0.93, stroke(dark, 1.6 * unit, 0.55));
    // The deep ring, with a thin light on its upper edge.
    oval(front, y, rx * 0.72, r * 0.72, stroke(dark, 7 * unit * Math.max(0.35, turn), 0.8));
    oval(front - side * 0.6, y + 1.4 * unit, rx * 0.68, r * 0.68, stroke(colours.white, 1.4 * unit, 0.28));
    // Three grips show that it rolls.
    for (let grip = 0; grip < 3; grip += 1) {
      const a = angle + (grip * Math.PI * 2) / 3;
      oval(front + Math.cos(a) * rx * 0.5, y + Math.sin(a) * r * 0.5, Math.max(1.2, r * 0.1 * Math.max(turn, 0.25)), r * 0.1, fill(dark, 0.9));
    }
    oval(front, y, rx * 0.25, r * 0.25, fill(colours.steelDark));
    oval(front, y, rx * 0.21, r * 0.21, fill(colours.steel));
    return front;
  };
  const pair = (name: PlateName, move: { t: number; x: number }, face: SkColor, dark: SkColor) => {
    if (move.t <= 0) return;
    const [, r, thick] = plates[name];
    const turn = mix(0.8, 0.31, smooth(part(move.t, 0.25, 0.95)));
    const y = heightAt(move.x);
    for (const side of [-1, 1]) {
      const angle = side * (move.x / (r * unit)) + side * state.spin;
      shadow(middle + side * move.x, r * unit * Math.max(0.3, turn), y + r * unit);
      canvas.save();
      canvas.rotate(slopeAt(move.x) * side, middle + side * move.x, y);
      const front = plate(middle + side * move.x, y, r * unit, thick * unit, turn, angle, side, face, dark);
      canvas.restore();
      sleeve(side, (front - middle) * side);
    }
  };
  pair('red', { t: Math.max(red.t, 0.0001), x: red.x }, colours.red, colours.redDark);
  pair('blue', blue, colours.blue, colours.blueDark);
  pair('yellow', yellow, colours.yellow, colours.yellowDark);

  // Lifters chalk their hands, and a bar that lands shakes it off.
  if (state.chalk > 0 && state.chalk < 1) {
    const age = state.chalk;
    const from = p < 0.3 ? 104 * unit : (p < 1 ? redPlace : p < 3 ? plates.blue[0] * unit : plates.yellow[0] * unit);
    const at = p < 0.3 ? rest + 6 * unit : floorY;
    for (const side of [-1, 1]) {
      for (let grain = 0; grain < 16; grain += 1) {
        // A fixed spread that looks loose: each grain has its own direction, speed and size.
        const angle = -Math.PI * (0.06 + 0.88 * ((grain * 0.618) % 1));
        const speed = (34 + ((grain * 37) % 58)) * unit;
        const far = out(age) * speed;
        const x = middle + side * from + Math.cos(angle) * far * 1.25;
        const y = at + Math.sin(angle) * far * 0.8 + age * age * 26 * unit;
        const size = (1.6 + ((grain * 13) % 5) * 0.8) * unit * (1 + age * 0.9);
        oval(x, y, size, size, fill(colours.soft, 0.5 * (1 - age) ** 1.4));
      }
    }
  }

  // Scene 2: the bar between the plates opens into KTB's split bar.
  const open = out(part(p, 0.56, 0.74)) * (1 - smooth(part(p, 1.02, 1.28)));
  if (open > 0) {
    const inner = redPlace - 32 * unit;
    const tall = mix(9, 62, open) * unit;
    const top = barY - tall / 2;
    const frame = skia.RRectXY(box(middle - inner, top, inner * 2, tall), 10 * unit, 10 * unit);
    canvas.drawRRect(frame, fill(colours.iron));
    canvas.save();
    canvas.clipRRect(frame, 1, true);
    const mine = smooth(part(p, 0.68, 0.94));
    const theirs = smooth(part(p, 0.74, 1)) * 0.7;
    canvas.drawRect(box(middle - inner, top, (inner - 1.5) * mine, tall), fill(colours.red));
    canvas.drawRect(box(middle + inner - (inner - 1.5) * theirs, top, (inner - 1.5) * theirs, tall), fill(colours.blue));
    for (let rep = 1; rep < 10; rep += 1) {
      const step = (rep / 10) * (inner - 1.5);
      for (const x of [middle - inner + step, middle + inner - step]) canvas.drawLine(x, top + tall * 0.7, x, top + tall, stroke(colours.white, 1.2 * unit, 0.45));
    }
    canvas.drawRect(box(middle - 1.5, top, 3, tall), fill(colours.white));
    canvas.restore();
    canvas.drawRRect(frame, stroke(colours.iron, 2.5 * unit));
    const seen = part(p, 0.66, 0.8) * (1 - part(p, 1, 1.14));
    const count = barY - 70 * unit;
    const place = inner * 0.5;
    write(String(Math.round(10 * mine)), middle - place, count, kit.large, colours.ink, seen, 0.5);
    write(String(Math.round(10 * theirs)), middle + place, count, kit.large, colours.ink, seen, 0.5);
    write('of 10', middle - place, count + 23 * unit, kit.small, colours.soft, seen, 0.5);
    write('of 10', middle + place, count + 23 * unit, kit.small, colours.soft, seen, 0.5);
  }

  // Scene 3: the marks on the bar stretch up and become the days of a weight chart.
  const stretch = smooth(part(p, 1.5, 1.8)) * (1 - smooth(part(p, 2.02, 2.24)));
  const marks = part(p, 1.25, 1.45) * (1 - part(p, 2.2, 2.34));
  if (marks > 0) {
    const [left, right, top, bottom] = [44 * unit, width - 52 * unit, height * 0.19, height * 0.335];
    const points = chart.map((value, index) => {
      const t = index / (chart.length - 1);
      const start = middle + mix(-66, 66, t) * unit;
      return { x: mix(start, mix(left, right, t), stretch), y: mix(barY - 5 * unit, mix(bottom, top, value), stretch), start };
    });
    points.forEach(({ x, y, start }) => canvas.drawLine(start, barY + 4 * unit, x, y, stroke(colours.steelDark, mix(2.6, 1.6, stretch) * unit, marks * mix(1, 0.34, stretch))));
    const drawn = smooth(part(p, 1.72, 2)) * (1 - part(p, 2.02, 2.2)) * (points.length - 1);
    if (drawn > 0) {
      const path = skia.PathBuilder.Make();
      const [first] = points;
      let [endX, endY] = [first?.x ?? 0, first?.y ?? 0];
      path.moveTo(endX, endY);
      points.slice(1).forEach((point, index) => {
        const t = Math.min(1, drawn - index);
        if (t <= 0) return;
        const from = points[index] ?? point;
        [endX, endY] = [mix(from.x, point.x, t), mix(from.y, point.y, t)];
        path.lineTo(endX, endY);
      });
      canvas.drawPath(path.detach(), stroke(colours.progress, 5 * unit));
      points.forEach((point, index) => {
        if (index <= drawn) oval(point.x, point.y, 3.4 * unit, 3.4 * unit, fill(colours.progress));
      });
      oval(endX, endY, 9 * unit, 9 * unit, fill(colours.wall));
      oval(endX, endY, 6.5 * unit, 6.5 * unit, fill(colours.progress));
      const done = part(p, 1.86, 1.98) * (1 - part(p, 2.02, 2.12));
      write('66.4 kg', right + 12 * unit, top - 14 * unit, kit.figure, colours.ink, done, 1);
      write('62 kg', left - 6 * unit, bottom + 26 * unit, kit.small, colours.soft, done, 0);
    }
  }

  // Scene 4: a yellow plate rolls in, faces you, and turns out to be dinner. Then it rolls away to its place on the bar.
  if (p > 2.12 && p < 3.34) {
    const come = part(p, 2.12, 2.62);
    const leave = smooth(part(p, 3.1, 3.32));
    const arrive = out(come);
    const r = mix(plates.yellow[1], 122, smooth(part(come, 0.45, 1)) * (1 - leave)) * unit;
    const home = middle - 58 * unit;
    const x = leave > 0 ? mix(home, half + r * 1.2, leave) : mix(half + r * 1.2, home, arrive);
    const low = floorY - r;
    const y = mix(low, height * 0.285, smooth(part(come, 0.5, 1)) * (1 - smooth(part(leave, 0, 0.8))));
    const flip = smooth(part(p, 2.62, 2.82)) * (1 - smooth(part(p, 3.02, 3.14)));
    const angle = Math.cos(flip * Math.PI);
    shadow(x, r * 0.8, y + r);
    if (angle >= 0) plate(x, y, r, 20 * unit, Math.max(0.02, angle), (x - home) / r, -1, colours.yellow, colours.yellowDark);
    else {
      oval(x + 6 * unit, y + 8 * unit, r * -angle, r, fill(colours.black, 0.16));
      canvas.save();
      canvas.translate(x, y);
      canvas.scale((-angle * r) / 100, r / 100);
      canvas.drawPicture(kit.dinner);
      canvas.restore();
    }
    const count = smooth(part(p, 2.76, 2.98));
    const seen = part(p, 2.74, 2.84) * (1 - part(p, 3.01, 3.1));
    const beside = home + 122 * unit + 14 * unit;
    write(String(Math.round(count * 65) * 10), beside, y + 4 * unit, kit.figure, colours.ink, seen, 0);
    write('kcal', beside + 1, y + 27 * unit, kit.small, colours.soft, seen, 0);
    write(`${Math.round(count * 52) * 10} to ${Math.round(count * 80) * 10}`, beside + 1, y + 51 * unit, kit.small, colours.soft, seen, 0);
  }

  // Scene 1: the KTB mark is the middle of the bar. The first swipe presses it into the steel.
  const pressed = smooth(part(p, 0.02, 0.36));
  if (pressed < 1) {
    const wide = 172 * unit;
    const scale = mix(1, wide / 172, part(state.grow, 0, 1));
    canvas.save();
    canvas.translate(middle, barY);
    canvas.scale((scale * 172) / 215, ((scale * 172) / 215) * mix(1, 0.08, pressed));
    canvas.translate(-107.5, -50);
    canvas.drawPath(kit.mark, fill(colours.ink, 1 - part(p, 0.24, 0.36)));
    canvas.restore();
  }
}
