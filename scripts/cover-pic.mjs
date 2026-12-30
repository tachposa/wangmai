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
const racket = P('M0 0V-46', C.ink, 7) + `<ellipse cx="0" cy="-78" rx="25" ry="32" fill="#E9F7EE" stroke="${C.red}" stroke-width="7"/>` + P('M-10-104v52M4-108v60M-22-86h44M-22-70h44', '#8CCBA6', 2.5);
const mic = P('M0 0 0 24', C.ink, 10) + O(0, -8, 13, '#F4F1EA') + P('M-10-8h20', '#B5AC9B', 3);
const dog = F('M-44-40h70q18 0 18 18v8h-88q-14 0-14-12t14-14z', C.cream) + P('M-44-10v26M-28-10v26M20-10v26M34-10v26', C.cream, 13) + P('M-52-34q-22-8-18-30', C.cream, 11) + O(44, -48, 24, C.cream) + F('M30-68q-18 2-16 28 14 4 22-14z', '#C98A5E') + O(64, -42, 7, C.ink) + O(48, -52, 3.6, C.ink) + P('M54-32q6 6 10-2', C.ink, 3) + P('M34-28q10 8 18 6', C.red, 7);
const note = (x, y, c) => at(x, y, 1, O(0, 0, 9, c) + P('M8 0v-34l16 6', c, 6));

const W = 'Mitr';
const word = (dx, dy, c) => `<text x="${1000 + dx}" y="${716 + dy}" text-anchor="middle" font-family="${W}" font-weight="600" font-size="290" fill="${c}">Wangmai?</text>`;
const bulbs = Array.from({ length: 19 }, (_, i) => 40 + i * 107);
const wire = (x) => 170 + 60 * Math.sin(x / 260);
const lights = P('M' + Array.from({ length: 81 }, (_, i) => `${i * 25} ${wire(i * 25).toFixed(1)}`).join('L'), '#0C443D', 6) + bulbs.map((x, i) => O(x, wire(x) + 20, 16, [C.mango, C.coral, C.cream, C.sky][i % 4])).join('');

const friends = (T) => {
  const sit = (x, y, o, s = 1.12) => at(x, y - 12 * s, s, person(o));
  return {
    back: '',
    onLetters:
      sit(T.W, T.cap, { skin: SK[1], hair: 'bob', hc: '#5A2E1C', top: C.leaf, bottom: C.cream, shoe: C.red, armA: [[-44, -50], [-34, -8]], armB: [[58, -70], [96, -104]], legA: [[34, 8], [31, 46]], legB: [[56, 8], [60, 44]], hold: at(99, -122, 1, cocktail, 10), tilt: 6 })
      + `<g transform="translate(${T.n} ${T.x - 14}) scale(-1.12 1.12)">${person({ skin: SK[2], hair: 'short', top: C.blue, bottom: C.ink, shoe: C.mango, armA: [[-44, -50], [-34, -8]], armB: [[58, -78], [104, -118]], legA: [[34, 8], [31, 46]], legB: [[56, 8], [60, 44]], hold: at(106, -134, 1, wine, 8), tilt: 6 })}</g>`
      + sit(T.m, T.x, { skin: SK[0], hair: 'curly', hc: '#8A4B2F', top: C.cream, bottom: C.wine, shoe: C.sky, armA: [[-46, -48], [-8, -34]], armB: [[52, -52], [66, -76]], legA: [[34, 8], [31, 46]], legB: [[56, 8], [60, 44]], tilt: -8, open: true, hold: at(4, -34, 1, P('M10 0H74', '#8A4B2F', 9) + P('M76-5v10', C.ink, 13) + O(-14, 0, 24, C.orange) + O(12, 0, 18, C.orange) + O(4, 0, 8, '#6B3A2B'), -32) })
      + sit(T.a, T.x, { skin: SK[3], hair: 'long', top: C.pink, bottom: C.blue, armA: [[-30, -40], [10, -44]], armB: [[40, -40], [30, -58]], legA: [[34, 8], [31, 46]], legB: [[56, 8], [60, 44]], look: 1, tilt: 10, hold: F('M14-74h38v30h-38z', '#fff') + P('M33-72v26', '#D2CBBE', 3) }),
    front:
      // badminton
      `<g transform="translate(196 806) scale(-1.2 1.2)">${person({ skin: SK[0], hair: 'tail', hc: C.ink, top: C.coral, bottom: C.cream, shoe: C.mango, armA: [[-52, -60], [-70, -22]], armB: [[62, -104], [78, -152]], legA: [[-34, 44], [-74, 74], -14], legB: [[36, 40], [32, 104]], hold: at(80, -156, 1, racket, 22), look: 1, tilt: -8, open: true })}</g>`
      + at(150, 428, 1.3, F('M-9-4 -17-30h34L9-4z', '#fff') + O(0, 0, 9, C.mango) + P('M-40-34l-14-8M-38-14l-18 0', '#8FD1B8', 5), 24)
      // hotpot trio
      + at(520, 890, .98, person({ skin: SK[4], hair: 'curly', hc: '#17110E', top: C.mango, bottom: C.wine, shoe: C.cream, armA: [[-10, -34], [40, -34]], armB: [[54, -58], [88, -50]], legA: [[56, 14], [8, 36]], legB: [[64, 24], [22, 42]], hold: P('M84-50 122-22M90-54 128-28', '#FFE3A8', 5), tilt: 6 }))
      + `<g transform="translate(840 890) scale(-.98 .98)">${person({ skin: SK[1], hair: 'bun', hc: '#8A4B2F', top: C.sky, bottom: C.ink, shoe: C.coral, armA: [[-10, -34], [40, -34]], armB: [[56, -62], [90, -66]], hold: P('M86-66 124-34M92-70 130-40', '#FFE3A8', 5), legA: [[56, 14], [8, 36]], legB: [[64, 24], [22, 42]], tilt: 6, open: true })}</g>`
      + at(680, 898, 1.06, `<ellipse cx="0" cy="18" rx="112" ry="26" fill="#8A4B2F"/><path d="M-88 26v30M88 26v30" stroke="#6B3A2B" stroke-width="14" stroke-linecap="round"/>` + F('M-58-32h116q0 46-36 46h-44q-36 0-36-46z', C.ink) + `<ellipse cx="0" cy="-32" rx="58" ry="14" fill="${C.coral}"/>` + O(-20, -33, 8, C.cream) + O(-20, -33, 3.500, C.orange) + F('M4-36q14-12 28 0-14 10-28 0z', '#2F9E5B') + P('M-14-62q-10-12 0-24t0-24M14-62q-10-12 0-24t0-24', '#CFEBDD', 6) + [-84, 84].map((x) => F(`M${x - 17} 2h34q-2 17-12 17h-10q-10 0-12-17z`, '#fff')).join(''))
      // karaoke
      + at(1862, 800, 1.2, person({ skin: SK[2], hair: 'cap', hc: C.red, top: C.cream, bottom: C.blue, shoe: C.mango, armA: [[-54, -100], [-78, -146]], armB: [[50, -70], [26, -104]], legA: [[-20, 50], [-34, 106], -14], legB: [[26, 48], [30, 106]], look: 1, tilt: -10, open: true }) + at(27, -112, 1, mic, -40))
      + note(1730, 560, C.mango) + note(1955, 500, C.coral)
      // dog walk
      + at(1500, 910, 1.2, dog) + at(1640, 846, 1, O(0, 0, 19, C.coral) + P('M-15-9q14 8 13 27', '#fff', 5)),
  };
};
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2000, height: 1270 } });
const css = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mitr:wght@600&display=block"><style>body{margin:0;font-family:Mitr}svg{display:block}</style>`;
await p.setContent(`${css}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 1270">${word(0, 0, '#000')}</svg>`, { waitUntil: 'networkidle' });
const box = await p.evaluate(async () => { await document.fonts.ready; const t = document.querySelector('text'); return { ok: document.fonts.check('600 200px Mitr'), n: document.fonts.size, c: [...'Wangmai?'].map((_, i) => { const r = t.getExtentOfChar(i); return [r.x, r.width]; }) }; });
console.log(JSON.stringify(box));
const mid = (i) => box.c[i][0] + box.c[i][1] / 2;
const T = { W: box.c[0][0] + 46, n: mid(1) + 24, m: mid(4) - 20, a: mid(5) + 6, cap: 716 - 290 * .69, x: 716 - 290 * .52 };
const f = friends(T);
const art = `<rect width="2000" height="1270" fill="#14645A"/>${O(1000, 560, 620, '#1A7468')}${lights}
 <path d="M0 780Q500 660 1000 690T2000 760V1270H0z" fill="#1F8A5B"/><path d="M0 940Q560 860 1150 890T2000 930V1270H0z" fill="#25996A"/>
 ${word(0, 14, '#C98E00')}${word(0, 0, C.mango)}${f.onLetters}${f.front}${[[120, 1060], [430, 1130], [760, 1050], [1080, 1150], [1390, 1060], [1690, 1140], [1900, 1040], [250, 1210], [1540, 1220], [920, 1230]].map(([x, y], i) => [0, 72, 144, 216, 288].map((a) => O(x + 13 * Math.sin(a / 57.3), y - 13 * Math.cos(a / 57.3), 9, [C.cream, '#FFD9CF', C.mango][i % 3])).join('') + O(x, y, 8, C.orange)).join('')}`;
await p.setContent(`${css}<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 1270">${art}</svg>`, { waitUntil: 'networkidle' });
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: process.argv[2] ?? 'cover-pic.png' });
await b.close();
