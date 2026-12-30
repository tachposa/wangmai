// Draws the LINE Flex Message JSON the bot really sends. Covers the parts our cards use.
import { coverSvg } from '../public/covers.js';
const SIZE = { xxs: 11, xs: 13, sm: 14, md: 16, lg: 19, xl: 22, xxl: 29 }, GAP = { none: 0, xs: 2, sm: 4, md: 8, lg: 12, xl: 16, xxl: 20 };
const px = (v) => (v in GAP ? GAP[v] + 'px' : v);
function node(c, parent) {
  const el = document.createElement('div'), s = el.style, row = parent === 'horizontal';
  if (c.margin) s[row ? 'marginLeft' : 'marginTop'] = px(c.margin);
  if (row) s.flex = c.width ? 'none' : `${c.flex ?? 1} 1 0`;
  if (c.type === 'text') {
    el.textContent = c.text;
    Object.assign(s, { color: c.color, fontSize: SIZE[c.size] + 'px', fontWeight: c.weight === 'bold' ? 700 : 400, textAlign: c.align ?? 'start', lineHeight: 1.35, overflowWrap: 'anywhere' });
    if (!c.wrap) Object.assign(s, { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' });
  }
  if (c.type === 'box') {
    Object.assign(s, { display: 'flex', flexDirection: c.layout === 'horizontal' ? 'row' : 'column', background: c.backgroundColor ?? '', borderRadius: c.cornerRadius ?? '', width: c.width ?? '', height: c.height ?? '', alignItems: c.alignItems ?? '', padding: c.paddingAll ?? '' });
    for (const [k, v] of [['paddingTop', c.paddingTop], ['paddingBottom', c.paddingBottom], ['paddingLeft', c.paddingStart], ['paddingRight', c.paddingEnd]]) if (v) s[k] = v;
    c.contents.forEach((x, i) => { const n = node(x, c.layout); if (i && c.spacing && !x.margin) n.style[c.layout === 'horizontal' ? 'marginLeft' : 'marginTop'] = px(c.spacing); el.append(n); });
  }
  act(el, c.action);
  return el;
}
function act(el, a) { if (a) { el.dataset.uri = a.uri; el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', a.label); } }
function bubble(b) {
  const el = document.createElement('div');
  el.className = `fx ${b.size}`;
  if (b.hero) { const h = document.createElement('div'); h.className = 'hero'; h.innerHTML = coverSvg(b.hero.url.match(/(\w+)\.png$/)[1]); act(h, b.hero.action); el.append(h); }
  el.append(node(b.body));
  return el;
}
export function drawFlex({ contents }) {
  if (contents.type === 'bubble') return bubble(contents);
  const c = document.createElement('div');
  c.className = 'car';
  c.append(...contents.contents.map(bubble));
  return c;
}
