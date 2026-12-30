// LINE shows only a wide strip of the cover, so everything that matters sits in the middle half (y 300 to 970).
// Draws the LINE cover photo: friends hanging out around the name, in the same colours as the profile picture.
import { createRequire } from 'node:module';
const { chromium } = createRequire(process.env.NODE_TOOLS ?? import.meta.url)('playwright');
const C = { mango: '#FFC72C', coral: '#FF6A4F', red: '#E04A31', wine: '#A3203F', blue: '#1E6F98', sky: '#5CC3E8', pink: '#F783A7', orange: '#FF8A3D', cream: '#FFF6E3', ink: '#2B2622', leaf: '#1F9A58' };
const SK = ['#F3C19B', '#EDB087', '#A9653F', '#C98A5E', '#7A4630'];
const L = (pts, c, w) => `<path d="M${pts.map((p) => p.join(' ')).join('L')}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
const P = (d, c, w) => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
const F = (d, c) => `<path d="${d}" fill="${c}"/>`;
const O = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const at = (x, y, s, art, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${art}</g>`;
const back = { // hair behind the head
  long: (c) => F('M-30-4Q-34 40-30 56H30Q34 40 30-4z', c), bob: (c) => F('M-32-4Q-36 24-28 32H28Q36 24 32-4z', c), bun: (c) => O(0, -36, 14, c),
  tail: (c) => P('M-22-16Q-54-10-46 30', c, 17), curly: (c) => O(-24, -8, 16, c) + O(24, -8, 16, c) + O(-14, -26, 16, c) + O(14, -26, 16, c) + O(0, -30, 16, c), short: () => '', cap: () => '',
};
const front = {
  cap: (c) => F('M-29-6a29 27 0 0 1 58 0z', c) + P('M24-6h20', c, 9), curly: (c) => F('M-29-4a29 27 0 0 1 58 0Q14-14 0-12T-29-4z', c),
  short: (c) => F('M-30 2a30 31 0 0 1 60-4Q12-4 2-16-8-4-22-4l-2 8z', c),
};
const fringe = (c) => F('M-30 2a30 31 0 0 1 60 0Q22-14 8-18-8-6-30 2z', c);
/** Joints are relative to the hip. armB and legB are drawn behind the body. */
function person({ skin, hair = 'short', hc = C.ink, top, bottom, shoe = C.cream, sh = [0, -84], head = [0, 0], tilt = 0, armA, armB, legA, legB, hold = '', behind = '', skirt = '', look = 1, open = false }) {
  const arm = ([e, h], dx) => { const s = [sh[0] + dx, sh[1] + 10]; return L([s, e, h], skin, 19) + L([s, [(s[0] + e[0] * 3) / 4, (s[1] + e[1] * 3) / 4]], top, 25); };
  const leg = ([k, f, toe = 16], dx) => L([[dx, 0], k, f], bottom, 28) + L([[f[0], f[1] + 8], [f[0] + toe, f[1] + 8]], shoe, 17);
  const hx = sh[0] + head[0], hy = sh[1] - 46 + head[1];
  return behind + arm(armB, 20) + leg(legB, 9) + leg(legA, -9)
    + L([[sh[0], sh[1] - 4], [hx, hy + 14]], skin, 19) + L([[sh[0] - 9, sh[1] + 12], [-7, -4]], top, 42) + L([[sh[0] + 9, sh[1] + 12], [7, -4]], top, 42) + skirt
    + `<g transform="translate(${hx} ${hy}) rotate(${tilt})">${(back[hair] ?? back.short)(hc)}${O(0, 0, 28, skin)}${(front[hair] ?? fringe)(hc)}${O(-8 + look * 6, 4, 3.4, C.ink)}${O(9 + look * 6, 4, 3.4, C.ink)}${open ? F(`M${-7 + look * 6} 11h16a8 9 0 0 1-16 0z`, '#8F2216') : P(`M${-5 + look * 6} 13q6 6 12 0`, C.ink, 3.4)}</g>`
    + hold + arm(armA, -20);
}
const cocktail = F('M-17-24h34l-5 48h-24z', '#fff') + F('M-14-10h28l-4 30h-20z', C.coral) + P('M4-12 14-40', C.blue, 5) + O(-16, -24, 10, C.orange) + O(-16, -24, 6, '#FFE0AE');
const wine = P('M0 0v26', '#fff', 5) + P('M-11 28h22', '#fff', 5) + F('M-17-38h34q6 42-17 44-23-2-17-44z', '#fff') + F('M-15-18h30q2 20-15 21-17-1-15-21z', C.wine);
const mic = P('M0 0 0 24', C.ink, 10) + O(0, -8, 13, '#F4F1EA') + P('M-10-8h20', '#B5AC9B', 3);
const dog = F('M-44-40h70q18 0 18 18v8h-88q-14 0-14-12t14-14z', C.cream) + P('M-44-10v26M-28-10v26M20-10v26M34-10v26', C.cream, 13) + P('M-52-34q-22-8-18-30', C.cream, 11) + O(44, -48, 24, C.cream) + F('M30-68q-18 2-16 28 14 4 22-14z', '#C98A5E') + O(64, -42, 7, C.ink) + O(48, -52, 3.6, C.ink) + P('M54-32q6 6 10-2', C.ink, 3) + P('M34-28q10 8 18 6', C.red, 7);
const note = (x, y, c) => at(x, y, 1, O(0, 0, 9, c) + P('M8 0v-34l16 6', c, 6));

const W = 'Mitr';
const word = (dx, dy, c) => `<text x="${1000 + dx}" y="${716 + dy}" text-anchor="middle" font-family="${W}" font-weight="600" font-size="290" fill="${c}">Wangmai?</text>`;
const bulbs = Array.from({ length: 19 }, (_, i) => 40 + i * 107);
const wire = (x) => 170 + 60 * Math.sin(x / 260);
const lights = P('M' + Array.from({ length: 81 }, (_, i) => `${i * 25} ${wire(i * 25).toFixed(1)}`).join('L'), '#0C443D', 6) + bulbs.map((x, i) => O(x, wire(x) + 20, 16, [C.mango, C.coral, C.cream, C.sky][i % 4])).join('');

const flip = (x, y, s, art) => `<g transform="translate(${x} ${y}) scale(${-s} ${s})">${art}</g>`;
const DOWN = [[34, 8], [31, 46]], DOWN2 = [[56, 8], [60, 44]], CROSS = [[56, 14], [8, 36]], CROSS2 = [[64, 24], [22, 42]];
const sticks = P('M84-50 122-22M90-54 128-28', '#FFE3A8', 5);
const cards = (x, y) => [-24, 0, 24].map((r, i) => at(x, y, 1, `<rect x="-9" y="-34" width="18" height="28" rx="4" fill="${['#fff', C.cream, '#fff'][i]}" stroke="${C.red}" stroke-width="2.500"/>`, r)).join('');
const friends = (T) => {
  const top = (y) => y - 13;
  const drinks = at(T.W, top(T.cap), 1.12, person({ skin: SK[1], hair: 'bob', hc: '#5A2E1C', top: C.leaf, bottom: C.cream, shoe: C.red, armA: [[-44, -50], [-34, -8]], armB: [[58, -70], [96, -104]], legA: DOWN, legB: DOWN2, hold: at(99, -122, 1, cocktail, 10), tilt: 6 }))
    + flip(T.a, top(T.x), 1.12, person({ skin: SK[2], top: C.blue, bottom: C.ink, shoe: C.coral, armA: [[-44, -50], [-34, -8]], armB: [[58, -78], [104, -118]], legA: DOWN, legB: DOWN2, hold: at(106, -134, 1, wine, 8), tilt: 6 }));
  const song = at(T.m, top(T.x), 1.12, person({ skin: SK[0], hair: 'curly', hc: '#8A4B2F', top: C.cream, bottom: C.wine, shoe: C.sky, armA: [[-46, -48], [-8, -34]], armB: [[52, -52], [66, -76]], legA: DOWN, legB: DOWN2, tilt: 6, open: true, hold: at(4, -34, 1, P('M10 0H74', '#8A4B2F', 9) + P('M76-5v10', C.ink, 13) + O(-14, 0, 24, C.orange) + O(12, 0, 18, C.orange) + O(4, 0, 8, '#6B3A2B'), -32) }))
    + flip(T.a2, top(T.x), 1.12, person({ skin: SK[3], hair: 'long', top: C.pink, bottom: C.blue, armA: [[12, -34], [50, -70]], armB: [[54, -48], [58, -78]], legA: DOWN, legB: DOWN2, tilt: 8, open: true })) + note((T.m + T.a2) / 2 + 4, 392, C.mango);
  const five = at(82, 806, 1.12, person({ skin: SK[0], hair: 'tail', top: C.coral, bottom: C.cream, shoe: C.mango, armA: [[-46, -52], [-38, -10]], armB: [[48, -106], [64, -156]], legA: [[-22, 50], [-40, 104], -14], legB: [[24, 48], [22, 106]], tilt: 4, open: true }))
    + flip(226, 806, 1.12, person({ skin: SK[4], hair: 'curly', hc: '#17110E', top: C.sky, bottom: C.ink, shoe: C.cream, armA: [[-46, -52], [-38, -10]], armB: [[48, -106], [64, -156]], legA: [[-22, 50], [-40, 104], -14], legB: [[24, 48], [22, 106]], tilt: 4, open: true }))
    + P('M154 596v-34M122 604l-18-28M186 604l18-28', '#fff', 11);
  const hotpot = at(680, 874, .98, person({ skin: SK[3], hair: 'bob', hc: C.ink, top: C.coral, bottom: C.ink, armA: [[-42, -44], [-20, -14]], armB: [[44, -44], [30, -16]], legA: [[0, 0], [0, 0], 0], legB: [[0, 0], [0, 0], 0], look: 0, open: true }))
    + at(520, 890, .98, person({ skin: SK[4], hair: 'short', hc: '#17110E', top: C.mango, bottom: C.wine, armA: [[-10, -34], [40, -34]], armB: [[54, -58], [88, -50]], legA: CROSS, legB: CROSS2, hold: sticks, tilt: 6 }))
    + flip(840, 890, .98, person({ skin: SK[1], hair: 'bun', hc: '#8A4B2F', top: C.sky, bottom: C.ink, shoe: C.coral, armA: [[-10, -34], [40, -34]], armB: [[54, -58], [88, -50]], legA: CROSS, legB: CROSS2, hold: sticks, tilt: 6, open: true }))
    + at(680, 898, 1.06, `<ellipse cx="0" cy="18" rx="112" ry="26" fill="#8A4B2F"/>` + P('M-88 26v30M88 26v30', '#6B3A2B', 14) + F('M-58-32h116q0 46-36 46h-44q-36 0-36-46z', C.ink) + `<ellipse cx="0" cy="-32" rx="58" ry="14" fill="${C.coral}"/>` + O(-20, -33, 8, C.cream) + O(-20, -33, 3.5, C.orange) + F('M4-36q14-12 28 0-14 10-28 0z', '#2F9E5B') + [-84, 84].map((x) => F(`M${x - 17} 2h34q-2 17-12 17h-10q-10 0-12-17z`, '#fff')).join(''));
  const game = `<ellipse cx="1322" cy="934" rx="210" ry="30" fill="${C.coral}"/>`
    + at(1190, 892, .98, person({ skin: SK[1], hair: 'cap', hc: C.mango, top: C.wine, bottom: C.blue, armA: [[-6, -34], [52, -44]], armB: [[52, -50], [76, -52]], legA: CROSS, legB: CROSS2, hold: cards(72, -48), tilt: 8 }))
    + flip(1454, 892, .98, person({ skin: SK[2], hair: 'long', top: C.cream, bottom: C.leaf, shoe: C.mango, armA: [[-6, -34], [52, -44]], armB: [[52, -50], [76, -52]], legA: CROSS, legB: CROSS2, hold: cards(72, -48), tilt: 8, open: true }))
    + at(1322, 926, 1, `<rect x="-26" y="-10" width="24" height="16" rx="4" fill="#fff"/><rect x="4" y="-6" width="24" height="16" rx="4" fill="#FFE0AE"/>`) + flip(1624, 908, 1.1, dog);
  const duet = at(1788, 806, 1.12, person({ skin: SK[2], hair: 'cap', hc: C.red, top: C.cream, bottom: C.blue, shoe: C.mango, armA: [[-46, -108], [-50, -156]], armB: [[50, -62], [54, -92]], legA: [[-20, 50], [-32, 106], -14], legB: [[22, 48], [22, 106]], tilt: 6, open: true }))
    + flip(1914, 806, 1.12, person({ skin: SK[0], hair: 'bob', hc: '#8A4B2F', top: C.mango, bottom: C.wine, armA: [[-46, -108], [-50, -156]], armB: [[50, -58], [56, -80]], legA: [[-20, 50], [-32, 106], -14], legB: [[22, 48], [22, 106]], tilt: 6, open: true }))
    + at(1851, 690, 1.15, mic) + note(1768, 560, C.coral) + note(1904, 540, C.sky);
  return drinks + song + five + hotpot + game + duet;
};
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2000, height: 1270 } });
await p.addStyleTag({ url: 'https://fonts.googleapis.com/css2?family=Mitr:wght@600&display=block' });
const draw = (art) => p.evaluate(async (a) => {
  document.body.style.margin = 0;
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 2000 1270');
  el.style.display = 'block';
  el.innerHTML = a;
  document.body.replaceChildren(el);
  await document.fonts.load('600 200px Mitr', 'Wangmai?');
  await document.fonts.ready;
  if (![...document.fonts].some((f) => f.status === 'loaded')) throw new Error('Mitr font did not load');
  const t = el.querySelector('text');
  return [...'Wangmai?'].map((_, i) => { const r = t.getExtentOfChar(i); return [r.x, r.width]; });
}, art);
const box = await draw(word(0, 0, '#000'));
const mid = (i) => box[i][0] + box[i][1] / 2;
const T = { W: box[0][0] + 46, a: mid(1) + 24, m: mid(4) - 34, a2: mid(5) + 34, cap: 716 - 290 * .69, x: 716 - 290 * .52 };
const art = `<rect width="2000" height="1270" fill="#14645A"/>${O(1000, 560, 620, '#1A7468')}${lights}
 <path d="M0 780Q500 660 1000 690T2000 760V1270H0z" fill="#1F8A5B"/><path d="M0 940Q560 860 1150 890T2000 930V1270H0z" fill="#25996A"/>
 ${word(0, 14, '#C98E00')}${word(0, 0, C.mango)}${friends(T)}${[[120, 1060], [430, 1130], [760, 1050], [1080, 1150], [1390, 1060], [1690, 1140], [1900, 1040], [250, 1210], [1540, 1220], [920, 1230]].map(([x, y], i) => [0, 72, 144, 216, 288].map((a) => O(x + 13 * Math.sin(a / 57.3), y - 13 * Math.cos(a / 57.3), 9, [C.cream, '#FFD9CF', C.mango][i % 3])).join('') + O(x, y, 8, C.orange)).join('')}`;
await draw(art);
await p.screenshot({ path: process.argv[2] ?? 'cover-pic.png' });
await b.close();
