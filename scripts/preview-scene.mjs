/** Draws frames of the onboarding to a PNG, without a phone: node scripts/preview-scene.mjs <out.png> [dark] [width height] */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { drawDinner } from '../src/features/onboarding/dinner.ts';
import { sceneColours } from '../src/features/onboarding/colours.ts';
import { drawScene } from '../src/features/onboarding/scene.ts';

const load = createRequire(import.meta.url);
const CanvasKit = await load('canvaskit-wasm/bin/full/canvaskit.js')();
const { JsiSkApi } = load('@shopify/react-native-skia/lib/commonjs/skia/web/JsiSkia.js');
const skia = JsiSkApi(CanvasKit);
const [out = 'scene.png', mode = 'light', w = '393', h = '852'] = process.argv.slice(2);
const [width, height] = [Number(w), Number(h)];
const still = { p: 0, grow: 1, above: 0, swing: 0, lift: 0, spin: 0, flood: 0, chalk: 0 };
const frames = [
  { grow: 0, above: -0.08 }, { above: 0.22 }, { swing: 26 }, {}, { p: 0.25 }, { p: 0.45 }, { p: 0.7 }, { p: 1 },
  { p: 1.25 }, { p: 1.6 }, { p: 1.8 }, { p: 2 }, { p: 2.35 }, { p: 2.55 }, { p: 2.7 }, { p: 3 },
  { p: 3.2 }, { p: 3.4 }, { p: 4 }, { p: 4, lift: 0.25 }, { p: 4, lift: 0.6 }, { p: 4, lift: 1, spin: 1 }, { p: 4, lift: 1, spin: 2, flood: 0.4 }, { p: 4, lift: 1, flood: 1 },
];
const face = skia.Typeface.MakeFreeTypeFaceFromData(skia.Data.fromBytes(new Uint8Array(readFileSync(new URL('../assets/fonts/Bricolage-Figure.ttf', import.meta.url)))));
const body = skia.Typeface.MakeFreeTypeFaceFromData(skia.Data.fromBytes(new Uint8Array(readFileSync(new URL('../assets/fonts/Instrument-SemiBold.ttf', import.meta.url)))));
const recorder = skia.PictureRecorder();
drawDinner(skia, recorder.beginRecording(skia.XYWHRect(-100, -100, 200, 200)));
const markPath = /markPath =\s*'([^']+)'/.exec(readFileSync(new URL('../src/components/logo.tsx', import.meta.url), 'utf8'))[1];
const mark = skia.PathBuilder.Make().addPath(skia.Path.MakeFromSVGString(markPath)).setFillType(1).detach();
const kit = { width, height, colours: sceneColours(skia, mode === 'dark'), mark, dinner: recorder.finishRecordingAsPicture(), large: skia.Font(face, 66), figure: skia.Font(face, 40), small: skia.Font(body, 16) };
const columns = 8;
const scale = 0.6;
const surface = skia.Surface.Make(Math.ceil(width * columns * scale), Math.ceil(height * Math.ceil(frames.length / columns) * scale));
const canvas = surface.getCanvas();
canvas.scale(scale, scale);
const started = performance.now();
frames.forEach((frame, index) => {
  canvas.save();
  canvas.translate((index % columns) * width, Math.floor(index / columns) * height);
  canvas.clipRect(skia.XYWHRect(0, 0, width - 6, height - 6), 1, true);
  drawScene(skia, canvas, kit, { ...still, ...frame });
  canvas.restore();
});
surface.flush();
writeFileSync(out, surface.makeImageSnapshot().encodeToBytes());
console.log(`Drew ${frames.length} frames in ${Math.round(performance.now() - started)} ms`);
