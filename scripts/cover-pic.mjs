// Draws the LINE cover photo: a shared table from above, in the same colours as the profile picture.
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.NODE_TOOLS ?? import.meta.url)('playwright');
const at = (x, y, s, r, art) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${art}</g>`;
const ring = (r, f) => `<circle r="${r}" fill="${f}"/>`;
const line = (d, c, w) => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
const leaf = (x, y, r, c = '#2F9E5B') => `<path transform="translate(${x} ${y}) rotate(${r})" d="M-38 0Q0-34 38 0 0 34-38 0z" fill="${c}"/>`;
const egg = (x, y) => `<g transform="translate(${x} ${y})">${ring(34, '#FFF6E3')}${ring(16, '#FF8A3D')}</g>`;
const orange = ring(42, '#FF8A3D') + ring(31, '#FFE0AE') + line('M-26 0h52M0-26v52M-18-18l36 36M18-18l-36 36', '#FF8A3D', 5);
const tofu = '<rect x="-34" y="-34" width="68" height="68" rx="12" fill="#FFF6E3" transform="rotate(16)"/><rect x="-22" y="-22" width="44" height="44" rx="8" fill="#F3D9A8" transform="rotate(16)"/>';
const shroom = '<path d="M-14 0h28v34q-14 12-28 0z" fill="#FFF6E3"/><path d="M-44 6Q-40-40 0-40T44 6Q0 20-44 6z" fill="#8A4B2F"/>' + line('M-14-18l28 10M14-20l-26 14', '#F3D9A8', 6);
const pot = `<path d="M-228-44h-58q-26 0-26 26v36q0 26 26 26h58zM228-44h58q26 0 26 26v36q0 26-26 26h-58z" fill="#171310"/>${ring(238, '#2B2622')}${ring(206, '#4A423B')}
  <clipPath id="soup"><circle r="194"/></clipPath><g clip-path="url(#soup)"><rect x="-200" y="-200" width="400" height="400" fill="#FF6A4F"/><path d="M0-200C90-110-90-70 0 0S-90 110 0 200H200V-200z" fill="#FFE3A8"/></g>
  ${egg(94, -72)}${egg(-112, 66)}${leaf(110, 34, -30)}${leaf(66, 84, 24, '#1F8A4C')}${leaf(-60, -118, 18)}${leaf(-126, -34, 70, '#1F8A4C')}
  <g transform="translate(-44 -14)">${tofu}</g><g transform="translate(-6 130) rotate(-14)">${shroom}</g>
  <g transform="translate(24 -132)">${ring(22, '#FFF6E3')}<path d="M-9 0h18M0-9v18" stroke="#F783A7" stroke-width="6" stroke-linecap="round"/></g>
  ${ring(9, '#E04A31').replace('<circle', '<circle cx="142" cy="-10"')}${ring(8, '#C92F62').replace('<circle', '<circle cx="34" cy="38"')}${ring(8, '#FFA794').replace('<circle', '<circle cx="-84" cy="136"')}`;
const plate = (rim, dish) => ring(112, '#fff') + ring(84, rim);
const rice = ring(84, '#1E6F98') + ring(70, '#fff') + line('M-26-20l10 6M6-30l12 2M24 6l-10 8M-20 22l12 2M-2 0l12-4', '#DCD5C8', 6);
const chop = line('M0-130V130', '#FFE3A8', 13) + line('M26-130 16 130', '#FFE3A8', 13) + line('M0-130v44M26-130l-2 44', '#E04A31', 13);
const cocktail = ring(66, '#fff') + ring(54, '#FF6A4F') + `<rect x="-34" y="-26" width="32" height="32" rx="7" fill="#FFA794" transform="rotate(14)"/>` + line('M4 14 70-62', '#1E6F98', 12) + `<g transform="translate(-44 40) scale(.8)">${orange}</g>`;
const wine = ring(64, '#fff') + ring(50, '#A3203F') + `<path d="M12-48.500A50 50 0 0 1 12 48.500Q44 0 12-48.500z" fill="#7F1530"/>` + line('M-32-14q6-18 20-24', '#EFE3D2', 8);
const greens = plate('#FFC72C') + leaf(-30, -14, -30) + leaf(18, -36, 40, '#1F8A4C') + leaf(30, 20, 10) + leaf(-18, 34, 70, '#1F8A4C');
const dumplings = plate('#FFD9CF') + [[-34, -26, -20], [34, -22, 24], [0, 36, 0]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-36 14Q-34-26 0-26T36 14Q0 26-36 14z" fill="#FFF6E3"/>${line('M-18-8q4-6 8-8M0-12v-6M18-8q-4-6-8-8', '#E5CFA6', 5)}</g>`).join('');
const sauce = ring(48, '#fff') + ring(36, '#7A2E1D') + ring(6, '#FFC72C') + ring(5, '#2F9E5B').replace('<circle', '<circle cx="14" cy="12"');
const mango = plate('#CFEBDD') + ring(30, '#fff').replace('<circle', '<circle cx="-26" cy="8"') + [-22, 0, 22].map((y) => line(`M18 ${y}h32`, '#FF9F1C', 20)).join('');
const art = `<rect width="1080" height="878" fill="#14645A"/><circle cx="540" cy="392" r="420" fill="#1A7468"/>
 ${at(540, 380, 1, 0, pot)}
 ${at(196, 178, 1.12, 0, greens)}${at(890, 172, 1.12, 0, dumplings)}${at(150, 560, 1.12, 0, rice)}${at(930, 566, 1.12, 0, mango)}
 ${at(424, 74, 1, -8, sauce)}${at(690, 82, .95, 0, cocktail)}${at(330, 676, 1.05, 0, wine)}${at(748, 684, 1, 0, sauce)}
 ${at(48, 372, 1, 14, chop)}${at(1022, 372, 1, -14, chop)}${at(540, 738, 1, 82, chop)}
 ${at(34, 800, 1.2, 0, cocktail)}${at(1050, 812, 1.2, 0, wine)}${at(206, 822, .9, 0, orange)}${at(890, 800, .9, 20, orange)}`;
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 878 } });
await p.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 878">${art}</svg>`);
await p.screenshot({ path: process.argv[2] ?? 'cover-pic.png' });
await b.close();
