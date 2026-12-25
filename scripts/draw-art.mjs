/**
 * Draws the app icon, the splash mark and the sample pictures. Everything is original and made from shapes.
 * Run it after changing a drawing: node scripts/draw-art.mjs <path to a folder that has sharp installed>
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

const sharp = createRequire(join(resolve(process.argv[2] ?? '.'), 'package.json'))('sharp');
const assets = new URL('../assets/', import.meta.url).pathname.replaceAll('%20', ' ');
for (const folder of ['images', 'samples']) mkdirSync(join(assets, folder), { recursive: true });
const save = (name, width, height, body) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${body}</svg>`)).png({ compressionLevel: 9, palette: name.startsWith('samples') }).toFile(join(assets, name));

const iron = '#121214';
const cream = '#F7F5F0';
const [red, blue, yellow, green] = ['#D92D20', '#1D4ED8', '#F5B700', '#15803D'];
const letters = 'M0 0H20V38L41 0H64L40 42L66 100H43L26 62L20 72V100H0Z M74 0H136V20H115V100H95V20H74Z M148 0H184C201 0 211 10 211 26C211 37 206 45 198 48C209 51 215 60 215 72C215 90 204 100 186 100H148ZM168 18V40H181C187 40 191 36 191 29C191 22 187 18 181 18ZM168 57V82H183C190 82 194 77 194 69.500C194 61.500 190 57 183 57Z';
const mark = (x, y, width, fill) => `<path transform="translate(${x} ${y}) scale(${width / 215})" fill="${fill}" fill-rule="evenodd" d="${letters}"/>`;

/** The mark as the centre of a loaded bar, as in the first scenes of the onboarding. */
function loadedMark(size, scale, colour = true) {
  const unit = (size * scale) / 1000;
  const middle = size / 2;
  const plate = (side, from, wide, half, fill) => `<rect x="${middle + (side > 0 ? from : -from - wide) * unit}" y="${middle - half * unit}" width="${wide * unit}" height="${half * 2 * unit}" rx="${16 * unit}" fill="${fill}"/>`;
  const plates = [[274, 66, 250, red], [348, 56, 205, colour ? '#3D6BF0' : cream], [412, 44, 150, yellow]];
  const bar = (x) => `<rect x="${x}" y="${middle - 13 * unit}" width="${230 * unit}" height="${26 * unit}" rx="${13 * unit}" fill="${colour ? '#8F8C85' : cream}"/>`;
  return `${bar(middle - 500 * unit)}${bar(middle + 270 * unit)}
    ${mark(middle - 246 * unit, middle - 114 * unit, 492 * unit, cream)}
    ${[-1, 1].map((side) => plates.map(([from, wide, half, fill]) => plate(side, from, wide, half, colour ? fill : cream)).join('')).join('')}`;
}
await save('images/icon.png', 1024, 1024, `<rect width="1024" height="1024" fill="${iron}"/>${loadedMark(1024, 0.86)}`);
await save('images/android-foreground.png', 1024, 1024, loadedMark(1024, 0.6));
await save('images/android-monochrome.png', 1024, 1024, loadedMark(1024, 0.6, false));
await save('images/splash.png', 645, 300, mark(0, 0, 645, iron));
await save('images/splash-dark.png', 645, 300, mark(0, 0, 645, cream));

/** A jointed drawing figure in gym clothes. `step` 0 to 2 changes the shoulders and waist a little. */
function figure(pose, step) {
  const clay = '#c9a27e';
  const shade = '#b48c69';
  const cloth = '#2d2b26';
  const shoulder = 128 + step * 7;
  const waist = 84 - step * 4;
  const wall = `<rect width="900" height="1200" fill="#d8d0bf"/><rect y="1010" width="900" height="190" fill="#b9ae98"/><rect y="1004" width="900" height="8" fill="#a59a84"/><ellipse cx="450" cy="1090" rx="190" ry="26" fill="#a0957f"/>`;
  const limb = (points, width, fill = clay) => `<polyline points="${points}" fill="none" stroke="${fill}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (pose === 'side') {
    const chest = 62 + step * 4;
    return `${wall}${limb('462,690 470,880 456,1070', 74, shade)}${limb('440,690 446,880 432,1072', 78)}${limb('432,1078 500,1082', 34)}
      <path d="M${450 - chest} 390C${450 - chest - 10} 470 ${412 + step * 4} 560 404 690H498C${500 - step * 3} 590 ${450 + chest + 8} 500 ${450 + chest} 390C${450 + chest - 10} 330 ${450 - chest + 10} 330 ${450 - chest} 390Z" fill="${cloth}"/>
      <path d="M400 660H502L500 800H404Z" fill="#5a5548"/>${limb('450,400 440,530 470,660', 46)}
      <rect x="432" y="280" width="42" height="70" rx="20" fill="${shade}"/><ellipse cx="458" cy="222" rx="62" ry="76" fill="${clay}"/><path d="M398 214C396 130 520 124 520 196C500 176 440 170 430 214L424 262C404 256 399 236 398 214Z" fill="${cloth}"/>`;
  }
  const back = pose === 'back';
  return `${wall}${limb('410,700 404,880 400,1070', 80)}${limb('490,700 496,880 500,1070', 80)}${limb('398,1080 384,1086', 34)}${limb('502,1080 516,1086', 34)}
    ${limb(`${450 - shoulder + 18},400 ${430 - shoulder},540 ${424 - shoulder},680`, 50)}${limb(`${450 + shoulder - 18},400 ${470 + shoulder},540 ${476 + shoulder},680`, 50)}
    <path d="M${450 - shoulder} 394C${450 - shoulder + 10} 350 410 344 450 344C490 344 ${450 + shoulder - 10} 350 ${450 + shoulder} 394C${450 + shoulder - 14} 480 ${450 + waist} 540 ${450 + waist} 620L548 700H352L${450 - waist} 620C${450 - waist} 540 ${450 - shoulder + 14} 480 ${450 - shoulder} 394Z" fill="${cloth}"/>
    <path d="M${450 - waist - 6} 640H${450 + waist + 6}L556 800H462L450 720L438 800H344Z" fill="#5a5548"/>
    ${back ? `<path d="M450 370V610" stroke="#45423a" stroke-width="6" stroke-linecap="round"/><path d="M390 420C410 460 410 500 396 530M510 420C490 460 490 500 504 530" stroke="#45423a" stroke-width="6" fill="none" stroke-linecap="round"/>` : `<path d="M416 344C420 378 480 378 484 344" fill="${clay}"/>`}
    <rect x="424" y="286" width="52" height="68" rx="22" fill="${shade}"/><ellipse cx="450" cy="222" rx="64" ry="78" fill="${clay}"/>
    ${back ? `<path d="M386 226C380 120 520 120 514 226C510 284 490 300 450 300C410 300 390 284 386 226Z" fill="${cloth}"/>` : `<path d="M386 214C382 120 518 120 514 214C500 176 400 176 386 214Z" fill="${cloth}"/>`}`;
}
for (const pose of ['front', 'side', 'back']) for (const step of [0, 1, 2]) await save(`samples/body-${pose}-${step}.png`, 900, 1200, figure(pose, step));

/** Always the same "random" numbers, so a drawing never changes by itself. */
function numbers(seed) {
  let value = seed;
  return () => ((value = (value * 16807) % 2147483647) - 1) / 2147483646;
}
const table = `<rect width="1200" height="900" fill="#3a372f"/>${Array.from({ length: 9 }, (_, i) => `<rect y="${i * 100}" width="1200" height="3" fill="#2f2c26"/>`).join('')}`;
const dish = (cx, cy, r) => `<ellipse cx="${cx + 14}" cy="${cy + 22}" rx="${r}" ry="${r}" fill="#1c1b17" opacity=".45"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#f6f1e7"/><circle cx="${cx}" cy="${cy}" r="${r * 0.8}" fill="#e6decd"/><circle cx="${cx}" cy="${cy}" r="${r * 0.76}" fill="#f1ebdd"/>`;
function rice(cx, cy, rx, ry, seed) {
  const next = numbers(seed);
  const colours = ['#e2622a', '#f07f3c', '#c94c1d', '#f49a55'];
  const grains = Array.from({ length: 420 }, () => {
    const [angle, far] = [next() * Math.PI * 2, Math.sqrt(next())];
    const [x, y] = [cx + Math.cos(angle) * far * rx, cy + Math.sin(angle) * far * ry];
    return `<rect x="${x - 11}" y="${y - 4}" width="22" height="8" rx="4" transform="rotate(${next() * 180} ${x} ${y})" fill="${colours[Math.floor(next() * 4)]}"/>`;
  });
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#b8431a"/>${grains.join('')}`;
}
const plantain = (x, y, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})"><ellipse cx="4" cy="7" rx="64" ry="40" fill="#8a5a12" opacity=".5"/><ellipse rx="64" ry="40" fill="#b8730f"/><ellipse rx="56" ry="33" fill="#eab03a"/><path d="M-30 0H30" stroke="#a8690e" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 13"/></g>`;
const chicken = (x, y, turn) => `<g transform="translate(${x} ${y}) rotate(${turn})"><rect x="78" y="-13" width="110" height="26" rx="13" fill="#f3e6cd"/><circle cx="190" cy="-11" r="17" fill="#f3e6cd"/><circle cx="190" cy="13" r="17" fill="#f3e6cd"/><path d="M-110 6C-116 -70 -30 -96 34 -58C70 -38 90 -20 104 0C84 26 60 48 24 64C-44 94 -104 74 -110 6Z" fill="#9c4f1b"/><path d="M-84 -10C-76 -54 -20 -66 26 -40" fill="none" stroke="#d08a45" stroke-width="16" stroke-linecap="round"/></g>`;
await save('samples/meal-jollof.png', 1200, 900, `${table}${dish(600, 450, 390)}${rice(520, 400, 215, 170, 7)}${plantain(690, 660, -18)}${plantain(590, 690, 6)}${plantain(790, 600, -34)}${chicken(740, 390, 28)}<path d="M400 640c40-30 90-20 120 10-40 26-90 24-120-10z" fill="${green}"/>`);
const swallow = (x, y) => `<ellipse cx="${x + 8}" cy="${y + 14}" rx="130" ry="112" fill="#a89a72" opacity=".6"/><ellipse cx="${x}" cy="${y}" rx="130" ry="112" fill="#efe0ac"/><path d="M${x - 80} ${y - 20}C${x - 50} ${y - 80} ${x + 30} ${y - 84} ${x + 70} ${y - 44}" fill="none" stroke="#fbf2cd" stroke-width="18" stroke-linecap="round"/>`;
const next = numbers(21);
const soup = Array.from({ length: 90 }, () => { const [a, f] = [next() * 6.28, Math.sqrt(next()) * 175]; return `<circle cx="${810 + Math.cos(a) * f}" cy="${450 + Math.sin(a) * f}" r="${8 + next() * 16}" fill="${['#d8a02c', '#e8bb4c', '#2f6b35', '#c4841d', '#3f8443'][Math.floor(next() * 5)]}"/>`; }).join('');
await save('samples/meal-egusi.png', 1200, 900, `${table}${dish(340, 450, 280)}${swallow(340, 440)}${dish(810, 450, 300)}<circle cx="810" cy="450" r="205" fill="#b8771a"/>${soup}<path d="M730 420c30-40 100-40 130 0 14 50-20 90-66 90s-80-44-64-90z" fill="#6d3a1d"/><path d="M755 420c20-20 60-22 80-2" stroke="#93562f" stroke-width="12" fill="none" stroke-linecap="round"/>`);
console.log('Drawn');
