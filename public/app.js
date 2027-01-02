// The planning app. mount() takes everything it needs from outside, so LINE and the preview share it.
import { t as tr, fmtDate, fmtDay, fmtTime, weekday, month, monthLong, dayNum } from './i18n.js';
import { COVERS, coverSvg, coverColor } from './covers.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const I = (d, w = 2.4) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  yes: I('<path d="M5 12.5 10 17.5 19.5 7"/>', 3), maybe: I('<path d="M4 13.5q4-6 8-1.5t8-1.5"/>', 3), no: I('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', 3),
  back: I('<path d="M14.5 5 7.5 12l7 7"/>'), next: I('<path d="M9.5 5l7 7-7 7"/>'), close: I('<path d="M6 6l12 12M18 6 6 18"/>'),
  share: I('<path d="M12 15V4M7.5 8 12 3.5 16.5 8M5 12.5V20h14v-7.5"/>'), bell: I('<path d="M6 17h12l-1.5-2.5V10a4.5 4.5 0 0 0-9 0v4.5zM10.3 20h3.4"/>'), more: I('<path d="M5 12h.01M12 12h.01M19 12h.01"/>', 3.6),
  pin: I('<path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.3"/>'),
  clock: I('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>'), note: I('<path d="M5 6h14M5 12h14M5 18h8"/>'), cal: I('<rect x="4" y="5.5" width="16" height="15" rx="3"/><path d="M4 10.5h16M8.5 3v4M15.5 3v4"/>'),
  chat: I('<path d="M4 6.5h16v10.5h-8L7.5 20.5V17H4z"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>', 3),
};
const FACE = ['#FFD9CF', '#CFEBDD', '#D5DDFB', '#FFE7A6', '#F9D0DE', '#CDEAF6'];
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const pic = (u) => (/^https:\/\//.test(u ?? '') ? u : '');
const face = (p) => `<span class="face" title="${esc(p.name)}" style="background:${FACE[hash(p.id) % FACE.length]}">${pic(p.picture) ? `<img src="${esc(pic(p.picture))}" alt="">` : esc([...p.name][0]?.toUpperCase())}</span>`;
const faces = (list, max = 5) => `<span class="faces">${list.slice(0, max).map(face).join('')}${list.length > max ? `<span class="face n">+${list.length - max}</span>` : ''}</span>`;
const dayAdd = (d, n) => new Date(Date.parse(d + 'T00:00Z') + n * 864e5).toISOString().slice(0, 10);
const dow = (d) => new Date(d + 'T00:00Z').getUTCDay();

/**
 * root: element to draw in. api(method, path, body). chat.post(card) -> 'sent' | 'shared' | 'none' | 'closed'.
 * params: URLSearchParams of the link that opened the app. today: 'YYYY-MM-DD' in Bangkok.
 */
export function mount(root, { api, chat, params, lang = 'en', today, origin }) {
  const L = lang === 'th' ? 'th' : 'en';
  const t = (k, ...a) => tr(L, k, ...a);
  const groupToken = params.get('g') || '';
  let view = null, plans = [], past = [], draft = null, noteOpen = false, closed = false;
  root.classList.add('wm');
  root.lang = L;
  const $ = (s) => root.querySelector(s);

  // ---------- small pieces
  let toastTimer;
  function toast(msg) {
    $('.toast')?.remove();
    root.insertAdjacentHTML('beforeend', `<div class="toast" role="status">${esc(msg)}</div>`);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('.toast')?.remove(), 2600);
  }
  function sheet(html) {
    $('.veil')?.remove();
    const from = root.ownerDocument.activeElement;
    root.insertAdjacentHTML('beforeend', `<div class="veil"><section class="sheet" role="dialog" aria-modal="true" tabindex="-1">${html}</section></div>`);
    $('.sheet').focus();
    $('.veil').from = from;
  }
  const closeSheet = () => { const v = $('.veil'); if (v) { v.remove(); v.from?.isConnected && v.from.focus(); } };
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = ['#FFC72C', '#F2543D', '#1F9A58', '#1E87B8', '#E8447A'];
    root.insertAdjacentHTML('beforeend', `<div class="confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, i) =>
      `<i style="left:${(i * 37) % 100}%;background:${c[i % 5]};animation-delay:${(i % 9) * 45}ms;--x:${((i * 53) % 120) - 60}px;--r:${200 + (i * 71) % 500}deg"></i>`).join('')}</div>`);
    setTimeout(() => $('.confetti')?.remove(), 2400);
  }
  const page = (html, foot = '') => { root.innerHTML = `<div class="scroll">${html}</div>${foot ? `<div class="foot">${foot}</div>` : ''}`; };
  const iconBtn = (act, icon, label, cls = '') => `<button class="ib ${cls}" data-act="${act}" aria-label="${esc(label)}">${ICON[icon]}</button>`;
  const hero = (v, back) => `<header class="hero" style="background:${coverColor(v.cover)}">${coverSvg(v.cover)}<div class="bar">${iconBtn(back ? 'home' : 'close', back ? 'back' : 'close', t(back ? 'back' : 'close'))}<span></span>
    ${v.status === 'cancelled' ? '' : iconBtn('share', 'share', t('share'))}${v.isHost && v.status !== 'cancelled' ? iconBtn('more', 'more', t('more')) : ''}</div></header>`;

  // ---------- home
  function drawHome() {
    const row = (e, gone) => {
      const d = e.date ?? e.options.find((o) => o.best)?.date ?? e.options[0]?.date;
      const going = e.guests.filter((g) => g.status === 'going');
      return `<li><button class="plan" data-act="open" data-id="${e.id}"><span class="thumb">${coverSvg(e.cover)}</span><span class="grow"><b>${esc(e.title)}</b>
        <small>${e.status === 'set' ? [fmtDate(d, L), fmtTime(e.time, L)].filter(Boolean).join(' · ') : t(gone ? 'noDay' : 'polling')}</small></span>${faces(e.status === 'set' ? going : [...new Map(e.options.flatMap((o) => [...o.yes, ...o.maybe, ...o.no]).map((p) => [p.id, p])).values()], 3)}</button></li>`;
    };
    page(`<div class="top"><h1>${t('myPlans')}</h1>${iconBtn('close', 'close', t('close'))}</div>
      ${plans.length ? `<ul class="plans">${plans.map((e) => row(e)).join('')}</ul>` : past.length ? `<p class="hint">${t('emptyTitle')}</p>`
      : `<div class="empty"><div class="art">${coverSvg('hotpot')}</div><h2>${t('emptyTitle')}</h2><p>${t('emptyBody')}</p></div>`}
      ${past.length ? `<h2>${t('pastPlans')}</h2><ul class="plans">${past.map((e) => row(e, true)).join('')}</ul>` : ''}`,
    `<button class="cta" data-act="new">${ICON.plus}${t('newPlan')}</button>`);
  }
  async function goHome() {
    view = null;
    ({ events: plans, past = [] } = await api('GET', `/events${groupToken ? `?g=${encodeURIComponent(groupToken)}` : ''}`));
    drawHome();
  }

  // ---------- create and edit
  const times = Array.from({ length: 48 }, (_, i) => `${String(i >> 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
  const timeField = (v) => `<select id="wm-time" data-field="time"><option value="">${t('any')}</option>${[...new Set([...times.slice(12), ...times.slice(0, 12), ...(v ? [v] : [])])].map((x) => `<option value="${x}"${x === v ? ' selected' : ''}>${fmtTime(x, L)}</option>`).join('')}</select>`;
  const coverPick = () => `<div class="covers" role="radiogroup" aria-label="${t('cover')}">${COVERS.map((c) => `<button role="radio" aria-checked="${c === draft.cover}" aria-label="${c}" data-act="cover" data-id="${c}">${coverSvg(c)}</button>`).join('')}</div>`;
  const details = () => `<label class="f" for="wm-time"><span>${ICON.clock}${t('time')}</span>${timeField(draft.time)}</label>
      <label class="f" for="wm-place"><span>${ICON.pin}${t('place')}</span><input id="wm-place" data-field="place" maxlength="120" placeholder="${t('placeHint')}" value="${esc(draft.place)}"></label>
      <label class="f" for="wm-note"><span>${ICON.note}${t('note')}</span><textarea id="wm-note" data-field="note" rows="2" maxlength="400" placeholder="${t('noteHint')}">${esc(draft.note)}</textarea></label>`;
  const titleField = () => `<input class="title" id="wm-title" data-field="title" maxlength="60" aria-label="${t('whatDoing')}" placeholder="${t('titleHint')}" value="${esc(draft.title)}" autocomplete="off">`;

  function calendar() {
    const first = draft.month + '-01', lead = (dow(first) + 6) % 7;
    const len = new Date(Date.UTC(+first.slice(0, 4), +first.slice(5, 7), 0)).getUTCDate();
    const cell = (i) => {
      const d = `${draft.month}-${String(i + 1).padStart(2, '0')}`, had = draft.old?.has(d), on = had || draft.dates.has(d);
      return `<button data-act="day" data-id="${d}" aria-pressed="${on}" aria-label="${fmtDay(d, L)}"${d < today || had ? ' disabled' : ''} class="${had ? 'had' : on ? 'on' : ''}${d === today ? ' today' : ''}"${i ? '' : ` style="grid-column:${lead + 1}"`}>${i + 1}</button>`;
    };
    return `<div class="cal"><div class="mon"><b>${monthLong(first, L)}</b>${draft.month > today.slice(0, 7) ? iconBtn('prevM', 'back', t('prev')) : ''}${draft.month < dayAdd(today, 360).slice(0, 7) ? iconBtn('nextM', 'next', t('next')) : ''}</div>
      <div class="grid">${Array.from({ length: 7 }, (_, i) => `<span>${weekday(`2024-01-0${i + 1}`, L)}</span>`).join('')}${Array.from({ length: len }, (_, i) => cell(i)).join('')}</div></div>`;
  }
  const quick = () => `<div class="chips"><button data-act="wk" data-id="0">${t('thisWeekend')}</button><button data-act="wk" data-id="7">${t('nextWeekend')}</button>${draft.dates.size ? `<button class="plain" data-act="clear">${t('clear')}</button>` : ''}</div>`;
  const createCta = () => { const n = draft.dates.size; if (draft.old) return `<button class="cta" data-act="addDays"${n ? '' : ' aria-disabled="true"'}>${n ? t('addNDays', n) : t('pickDay')}</button>`; return `<button class="cta" data-act="create"${n ? '' : ' aria-disabled="true"'}>${n > 1 ? t('askFriends', n) : n ? t('makeInvite') : t('pickDay')}</button>`; };
  function drawCreate() {
    page(`<div class="top"><h1>${t('whatDoing')}</h1>${iconBtn('home', 'close', t('close'))}</div>
      ${titleField()}${coverPick()}
      <h2>${t('whichDays')}</h2><p class="hint">${t('daysHint')}</p><div id="wm-days">${quick()}${calendar()}</div>
      <div class="fields">${details()}</div>`, createCta());
  }
  const full = (n) => draft.dates.size + (draft.old?.size ?? 0) + n > 14;
  const redrawDays = () => {
    const at = root.ownerDocument.activeElement?.dataset;
    const [act, id] = [at?.act, at?.id];
    $('#wm-days').innerHTML = quick() + calendar();
    $('.foot').innerHTML = createCta();
    if (act) $(`#wm-days [data-act="${act}"]${id ? `[data-id="${id}"]` : ''}`)?.focus({ preventScroll: true });
  };
  function startCreate() {
    view = null;
    draft = { title: (params.get('t') || '').slice(0, 60), cover: 'hotpot', dates: new Set(), month: today.slice(0, 7), time: '', place: '', note: '' };
    drawCreate();
  }
  // Same plan, new days. Anyone in the plan can start it, and they become the host.
  function startAgain() {
    const { id, title, cover, time, place } = view;
    view = null;
    draft = { from: id, title, cover, time, place, note: '', dates: new Set(), month: today.slice(0, 7) };
    drawCreate();
  }
  // Days already offered stay as they are; only new ones can be picked here.
  function startAddDays() {
    const old = view.options.map((o) => o.date);
    draft = { dates: new Set(), old: new Set(old), month: (old.find((d) => d >= today) ?? today).slice(0, 7) };
    page(`<div class="top"><h1>${t('addDays')}</h1>${iconBtn('event', 'close', t('close'))}</div>
      <div id="wm-days">${quick()}${calendar()}</div>`, createCta());
  }
  function startEdit() {
    draft = { title: view.title, cover: view.cover, time: view.time, place: view.place, note: view.note, date: view.date };
    page(`<div class="top"><h1>${t('edit')}</h1>${iconBtn('event', 'close', t('close'))}</div>${titleField()}${coverPick()}
      <div class="fields">${view.status === 'set' ? `<label class="f" for="wm-date"><span>${ICON.cal}${t('date')}</span><input type="date" id="wm-date" data-field="date" min="${today}" value="${view.date}"></label><p class="hint">${t('dateChange')}</p>` : ''}${details()}</div>`,
    `<button class="cta" data-act="saveEdit">${t('saveChanges')}</button>`);
  }

  // ---------- one plan
  const facts = (v) => {
    const li = (icon, html) => `<li>${ICON[icon]}<span>${html}</span></li>`;
    const rows = [
      v.time && v.status !== 'set' ? li('clock', fmtTime(v.time, L)) : '',
      v.place ? li('pin', `${esc(v.place)} <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.place)}" data-link target="_blank" rel="noopener">${t('map')}</a>`) : '',
      v.note ? li('note', esc(v.note).replace(/\n/g, '<br>')) : '',
    ].join('');
    return rows && `<ul class="facts">${rows}</ul>`;
  };
  const isPast = (v) => (v.date ?? v.options.at(-1).date) < today;
  const again = () => `<button class="cta" data-act="again">${t('again')}</button>`;
  const nudge = (v) => (v.isHost && !isPast(v) ? `<button class="wide" data-act="nudge">${ICON.bell}${t('nudge')}</button>` : '');
  // The link is only in the answer for people who are in, so showing it needs no check here.
  const group = (v) => `${v.chat ? `<a class="wide go" data-link href="${esc(v.chat)}" target="_blank" rel="noopener">${ICON.chat}${t('joinGroup')}</a>` : ''}${v.isHost && (v.chat || v.crew.length) ? (v.chat ? `<button class="link" data-act="group">${t('groupEdit')}</button>` : `<button class="wide" data-act="group">${ICON.chat}${t('makeGroup')}</button>`) : ''}`;
  const by = (v) => `<p class="by">${face(v.host)}${esc(t('hostedBy', v.host.name))}</p>`;

  // Anyone can suggest a place, even after one is set; the host decides. Rows use their position as id, because names can hold any character.
  const where = (v) => (v.status === 'cancelled' ? '' : `<section class="where"><h2>${t(v.place ? 'whereElse' : 'whereTo')}</h2>
    ${v.places.some((p) => p.name !== v.place) ? `<ul>${v.places.map((p, i) => p.name === v.place ? '' : `<li class="${p.best ? 'best' : ''}"><button class="spot" data-act="spot" data-id="${i}" aria-pressed="${p.mine}"><span class="tick">${ICON.yes}</span><span class="grow"><b>${esc(p.name)}</b><small>${t('nVotes', p.by.length)}</small></span>${faces(p.by, 3)}</button>${v.isHost ? `<button class="use" data-act="usePlace" data-id="${i}" aria-label="${esc(`${t('usePlace')}: ${p.name}`)}">${t('usePlace')}</button>` : ''}</li>`).join('')}</ul>` : ''}
    ${v.places.length < 8 ? `<form class="say" data-form="place"><input id="wm-spot" maxlength="120" aria-label="${t('placeEx')}" placeholder="${t('placeEx')}" autocomplete="off"><button>${t('add')}</button></form>` : ''}</section>`);

  function pollRow(o) {
    const mine = view.myVotes[o.date];
    const b = (v, label) => `<button class="${v}" data-act="vote" data-id="${o.date}" data-v="${v}" aria-pressed="${mine === v}" aria-label="${fmtDate(o.date, L)}: ${label}">${ICON[v]}</button>`;
    const some = [...o.yes, ...o.maybe];
    return `<li class="day${o.best ? ' best' : ''}"><button class="who" data-act="who" data-id="${o.date}" aria-label="${esc(`${fmtDay(o.date, L)}: ${t('nFree', o.yes.length)}. ${t('seeWho')}`)}"><div class="d"><small>${weekday(o.date, L)}</small><b>${dayNum(o.date)}</b><small>${month(o.date, L)}</small></div>
      <div class="grow">${o.best ? `<em>${t('best')}</em>` : ''}<div class="tally"><strong>${t('nFree', o.yes.length)}</strong>${o.maybe.length ? ` <span>${o.maybe.length} ${t('maybe').toLowerCase()}</span>` : ''}</div>${some.length ? faces(some, 4) : ''}</div></button>
      <div class="tri">${b('yes', t('free'))}${b('maybe', t('maybe'))}${b('no', t('cant'))}</div></li>`;
  }
  function drawEvent() {
    const v = view, keep = $('.scroll')?.scrollTop ?? 0, at = root.ownerDocument.activeElement?.dataset ?? {}, sel = at.act && `[data-act="${at.act}"]${at.id ? `[data-id="${at.id}"]` : ''}${at.v ? `[data-v="${at.v}"]` : ''}`;
    const typed = $('#wm-spot')?.value ?? '', typing = root.ownerDocument.activeElement?.id === 'wm-spot';
    let body, foot = '';
    if (v.status === 'polling') {
      body = `<h1>${esc(v.title)}</h1>${by(v)}${facts(v)}
        <div class="row"><h2>${t('tapFree')}</h2><button class="small" data-act="all">${t('allFree')}</button></div>
        <ul class="days">${v.options.map(pollRow).join('')}${v.isHost && v.options.length < 14 ? `<li><button class="day adder" data-act="moreDays"><span class="d">${ICON.plus}</span><b>${t('addDays')}</b></button></li>` : ''}</ul>
        <p class="legend"><span class="yes">${ICON.yes}${t('free')}</span><span class="maybe">${ICON.maybe}${t('maybe')}</span><span class="no">${ICON.no}${t('cant')}</span></p>
        <p class="hint">${t('answered', v.voters)}. ${t('seeWho')}</p>${nudge(v)}${where(v)}`;
      foot = isPast(v) ? again() : v.isHost ? `<button class="cta" data-act="lock">${t('lockDay')}</button>` : Object.keys(v.myVotes).length ? `<button class="cta" data-act="close">${t('done')}</button>` : '';
    } else {
      const me = v.guests.find((g) => g.isMe), off = v.status === 'cancelled' || isPast(v);
      const rb = (s, icon, label) => `<button class="${icon}" data-act="rsvp" data-v="${s}" aria-pressed="${me?.status === s}">${ICON[icon]}${label}</button>`;
      const list = (s, label) => { const g = v.guests.filter((x) => x.status === s); return g.length ? `<h3>${label} <i>${g.length}</i></h3><ul class="people">${g.map((p) => `<li>${face(p)}<span class="grow"><b>${esc(p.name)}${p.isMe ? ` <small>${t('you')}</small>` : ''}</b>${p.note ? `<q>${esc(p.note)}</q>` : ''}</span></li>`).join('')}</ul>` : ''; };
      body = `${v.status === 'cancelled' ? `<p class="off">${t('cancelled')}</p>` : ''}<h1>${esc(v.title)}</h1>
        ${v.date ? `<p class="when">${[fmtDay(v.date, L), fmtTime(v.time, L)].filter(Boolean).join(' · ')}</p>` : ''}${by(v)}${facts(v)}
        ${off ? '' : `<h2>${t('areYouIn')}</h2><div class="rsvp">${rb('going', 'yes', t('going'))}${rb('maybe', 'maybe', t('maybe'))}${rb('no', 'no', t('cant'))}</div>
        ${me ? (noteOpen ? `<form class="say" data-form="note"><input id="wm-say" maxlength="80" aria-label="${t('addNote')}" placeholder="${t('noteEx')}" value="${esc(me.note)}"><button>${t('save')}</button></form>`
          : `<button class="link" data-act="say">${esc(me.note) || t('addNote')}</button>`) : ''}
        ${me && me.status !== 'no' ? `<button class="wide" data-act="cal">${ICON.cal}${t('addCal')}</button>` : ''}${group(v)}${where(v)}`}
        <div class="guests">${list('going', t('going'))}${list('maybe', t('maybe'))}${list('no', t('cant'))}
        ${v.waiting.length && !off ? `<h3>${t('waiting')} <i>${v.waiting.length}</i></h3><div class="wait">${faces(v.waiting, 8)}</div>` : ''}</div>${off ? '' : nudge(v)}`;
      if (off) foot = again();
    }
    page(`${hero(v, plans.length + past.length > 0 || v.fresh)}<main>${body}</main>`, foot);
    $('.scroll').scrollTop = keep;
    if ($('#wm-spot')) { $('#wm-spot').value = typed; if (typing) $('#wm-spot').focus({ preventScroll: true }); }
    if (sel) $(sel)?.focus({ preventScroll: true });
  }
  let card = null, meId = null;
  function take(r) {
    const fresh = view?.fresh;
    ({ event: view, card } = r);
    view.fresh = fresh;
    if (r.me) meId = r.me;
    for (const g of view.guests) g.isMe = g.id === meId;
    return view;
  }
  async function openEvent(id) { take(await api('GET', `/events/${encodeURIComponent(id)}`)); noteOpen = false; root.innerHTML = ''; drawEvent(); }

  async function postCard(quiet, msg = card) {
    try {
      const how = await chat.post(msg);
      if (how === 'sent') toast(t('sent'));
      else if (how === 'shared') toast(t('shared'));
      else if (how === 'none' && !quiet) toast(t('shareFail'));
    } catch { toast(t('shareFail')); }
  }

  // ---------- votes save as you tap; quick taps are sent in order
  let queue = Promise.resolve(), pending = 0;
  function saveVotes(votes) {
    Object.assign(view.myVotes, votes);
    const id = view.id;
    // Show the tap straight away; the server's answer replaces it.
    for (const [d, v] of Object.entries(votes)) root.querySelectorAll(`[data-act="vote"][data-id="${d}"]`).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
    pending++;
    queue = queue.then(async () => {
      try {
        const r = await api('PUT', `/events/${id}/votes`, { votes });
        if (pending === 1 && view?.id === id) { take(r); drawEvent(); }
      } catch (e) { if (view?.id === id) await problem(e); } finally { pending--; }
    });
    return queue;
  }
  async function rsvp(status, note) {
    const was = view.guests.find((g) => g.isMe)?.status;
    take(await api('PUT', `/events/${view.id}/rsvp`, { status, note }));
    drawEvent();
    if (status === 'going' && was !== 'going') confetti();
  }
  async function votePlace(name, on) {
    await queue; // let day taps land first, so an older answer cannot overwrite this one
    take(await api('PUT', `/events/${view.id}/place`, { name, on }));
    drawEvent();
  }
  async function problem(e) {
    if (e.code === 'many_places') return toast(t('manyPlaces'));
    if (['poll_closed', 'cancelled', 'not_set'].includes(e.code) && view) { await openEvent(view.id); toast(t('closed')); return; }
    if (e.code === 'many_dates') { await openEvent(view.id); return toast(t('tooMany')); }
    if (e.code === 'bad_link') return toast(t('badLink'));
    if (e.code === 'past_date') return toast(t('pastDay'));
    if (e.code === 'not_found') { page(`<div class="empty"><h2>${t('notFound')}</h2></div>`, `<button class="cta" data-act="home">${t('myPlans')}</button>`); return; }
    console.error(e);
    toast(t('oops'));
  }

  const actions = {
    home: goHome,
    close: () => chat.close(),
    new: startCreate,
    open: (b) => openEvent(b.dataset.id),
    event: () => { root.innerHTML = ''; drawEvent(); },
    cover: (b) => { draft.cover = b.dataset.id; root.querySelectorAll('.covers button').forEach((x) => x.setAttribute('aria-checked', x === b)); },
    day: (b) => { const d = b.dataset.id; if (draft.dates.has(d)) draft.dates.delete(d); else if (full(1)) return toast(t('tooMany')); else draft.dates.add(d); redrawDays(); },
    wk: (b) => {
      const w = dow(today), sat = dayAdd(today, w === 0 ? -1 : 6 - w), s = dayAdd(sat, +b.dataset.id);
      const add = [s, dayAdd(s, 1)].filter((d) => d >= today && !draft.dates.has(d) && !draft.old?.has(d));
      if (full(add.length)) return toast(t('tooMany'));
      add.forEach((d) => draft.dates.add(d));
      draft.month = (s < today ? today : s).slice(0, 7);
      redrawDays();
    },
    clear: () => { draft.dates.clear(); redrawDays(); },
    prevM: () => { draft.month = dayAdd(draft.month + '-01', -1).slice(0, 7); redrawDays(); },
    nextM: () => { draft.month = dayAdd(draft.month + '-01', 32).slice(0, 7); redrawDays(); },
    async create() {
      if (!draft.dates.size) return toast(t('pickDay'));
      if (!draft.title.trim()) { $('#wm-title').focus(); $('.scroll').scrollTop = 0; return toast(t('addTitle')); }
      take(await api('POST', '/events', { ...draft, dates: [...draft.dates], g: groupToken, lang: L }));
      view.fresh = true;
      noteOpen = false;
      root.innerHTML = '';
      drawEvent();
      await postCard();
    },
    again: startAgain,
    async nudge() {
      await queue;
      const r = await api('GET', `/events/${view.id}`); // the names on the card should be the latest
      take(r);
      drawEvent();
      if (r.nudge) await postCard(false, r.nudge);
    },
    moreDays: startAddDays,
    async addDays() {
      if (!draft.dates.size) return toast(t('pickDay'));
      await queue;
      take(await api('POST', `/events/${view.id}/dates`, { dates: [...draft.dates] }));
      root.innerHTML = '';
      drawEvent();
      await postCard();
    },
    async saveEdit() {
      if (!draft.title.trim()) { $('#wm-title').focus(); return toast(t('addTitle')); }
      const { title, cover, time, place, note, date } = draft;
      take(await api('PATCH', `/events/${view.id}`, { title, cover, time, place, note, ...(date ? { date } : {}) }));
      root.innerHTML = '';
      drawEvent();
      toast(t('saved'));
    },
    vote: (b) => saveVotes({ [b.dataset.id]: view.myVotes[b.dataset.id] === b.dataset.v ? null : b.dataset.v }),
    all: () => saveVotes(Object.fromEntries(view.options.map((o) => [o.date, 'yes']))),
    lock: () => sheet(`<h2>${t('lockTitle')}</h2><p class="hint">${t('lockBody')}</p><div class="pick">${view.options.filter((o) => o.date >= today).map((o) => `<button data-act="pick" data-id="${o.date}" class="${o.best ? 'best' : ''}"><b>${fmtDay(o.date, L)}</b><span>${t('nFree', o.yes.length)}</span></button>`).join('') || `<p>${t('pastDay')}</p>`}</div><button class="link" data-act="shut">${t('back')}</button>`),
    async pick(b) {
      const date = b.dataset.id;
      take(await api('POST', `/events/${view.id}/pick`, { date }));
      root.innerHTML = '';
      drawEvent();
      confetti();
      await postCard();
    },
    rsvp: (b) => rsvp(b.dataset.v),
    spot: (b) => { const p = view.places[b.dataset.id]; return votePlace(p.name, !p.mine); },
    async addSpot() {
      const name = $('#wm-spot').value.trim();
      if (!name) return $('#wm-spot').focus();
      await votePlace(name, true);
      if ($('#wm-spot')) $('#wm-spot').value = '';
    },
    async usePlace(b) {
      take(await api('PATCH', `/events/${view.id}`, { place: view.places[b.dataset.id].name }));
      drawEvent();
      if (view.status === 'set') await postCard(); else toast(t('saved'));
    },
    async group() {
      await openEvent(view.id); // people may have answered since this page was opened
      if (view.status !== 'set') return;
      sheet(`<h2>${t('makeGroup')}</h2>${view.crew.length ? `<h3>${t('groupFor')} <i>${view.crew.length}</i></h3><p class="names">${view.crew.map((p) => esc(p.name)).join(', ')}</p>` : ''}
        <ol class="steps">${t('groupSteps').map((s) => `<li>${s}</li>`).join('')}</ol>
        <form class="say" data-form="group"><input id="wm-group" maxlength="600" aria-label="${t('groupLink')}" placeholder="https://line.me/ti/g/..." value="${esc(view.chat)}" autocomplete="off" autocapitalize="off"><button>${t('save')}</button></form>
        <a class="wide" data-link href="https://line.me/R/nv/chat" target="_blank" rel="noopener">${t('openChats')}</a>
        ${view.chat ? `<button class="link" data-act="groupOff">${t('groupOff')}</button>` : ''}<button class="link" data-act="shut">${t('close')}</button>`);
    },
    async saveGroup() {
      const link = $('#wm-group').value.trim();
      if (!link) return $('#wm-group').focus();
      const r = await api('PUT', `/events/${view.id}/chat`, { link });
      take(r);
      closeSheet();
      drawEvent();
      await postCard(false, r.group);
    },
    async groupOff() { take(await api('PUT', `/events/${view.id}/chat`, { link: '' })); closeSheet(); drawEvent(); toast(t('saved')); },
    say: () => { noteOpen = true; drawEvent(); $('#wm-say').focus(); },
    share: () => postCard(),
    more: () => sheet(`<button class="wide" data-act="edit">${t('edit')}</button><button class="wide bad" data-act="askCancel">${t('cancelPlan')}</button><button class="link" data-act="shut">${t('close')}</button>`),
    edit: () => { closeSheet(); startEdit(); },
    askCancel: () => sheet(`<h2>${t('cancelAsk')}</h2><p class="hint">${t('cancelBody')}</p><button class="cta bad" data-act="cancel">${t('cancelPlan')}</button><button class="link" data-act="shut">${t('keep')}</button>`),
    async cancel() { take(await api('POST', `/events/${view.id}/cancel`)); root.innerHTML = ''; drawEvent(); await postCard(); },
    async who(b) {
      await queue; // a vote still saving would redraw the page and close this
      const o = view.options.find((x) => x.date === b.dataset.id);
      const all = new Map(view.options.flatMap((x) => [...x.yes, ...x.maybe, ...x.no]).map((p) => [p.id, p]));
      for (const p of [...o.yes, ...o.maybe, ...o.no]) all.delete(p.id);
      const list = (people, label) => (people.length ? `<h3>${label} <i>${people.length}</i></h3><ul class="people">${people.map((p) => `<li>${face(p)}<span class="grow"><b>${esc(p.name)}${p.id === meId ? ` <small>${t('you')}</small>` : ''}</b></span></li>`).join('')}</ul>` : '');
      sheet(`<h2>${fmtDay(o.date, L)}</h2><div class="guests">${list(o.yes, t('free'))}${list(o.maybe, t('maybe'))}${list(o.no, t('cant'))}${list([...all.values()], t('waiting'))}</div><button class="link" data-act="shut">${t('close')}</button>`);
    },
    shut: closeSheet,
    cal() {
      const v = view, d = v.date.replaceAll('-', '');
      let range = `${d}/${dayAdd(v.date, 1).replaceAll('-', '')}`;
      if (v.time) { const s = Date.parse(`${v.date}T${v.time}:00Z`), f = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d+Z/g, ''); range = `${f(s)}/${f(s + 3 * 3600e3)}`; }
      const q = new URLSearchParams({ action: 'TEMPLATE', text: v.title, dates: range, ctz: 'Asia/Bangkok', location: v.place, details: v.note });
      sheet(`<h2>${t('addCal')}</h2><a class="wide" data-link href="https://calendar.google.com/calendar/render?${esc(q)}" target="_blank" rel="noopener">${t('gcal')}</a>
        <a class="wide" data-link href="${esc(origin)}/calendar/${v.id}.ics" target="_blank" rel="noopener">${t('ics')}</a><button class="link" data-act="shut">${t('close')}</button>`);
    },
  };

  let busy = false;
  const FAST = new Set(['vote', 'all', 'day', 'wk', 'clear', 'cover', 'prevM', 'nextM', 'shut', 'close']);
  const run = async (act, el) => {
    if (busy && !FAST.has(act)) return;
    if (!FAST.has(act)) { busy = true; root.classList.add('busy'); }
    try { await actions[act](el); } catch (e) { await problem(e).catch(console.error); } finally { if (!FAST.has(act)) { busy = false; root.classList.remove('busy'); } }
  };
  const onClick = (e) => {
    const a = e.target.closest('a[data-link]');
    if (a && chat.openLink) { e.preventDefault(); closeSheet(); return chat.openLink(a.href); }
    if (e.target.classList.contains('veil')) return closeSheet();
    const b = e.target.closest('[data-act]');
    if (b && !b.disabled) run(b.dataset.act, b);
  };
  const onInput = (e) => { const f = e.target.dataset.field; if (f && draft) draft[f] = e.target.value; };
  const onSubmit = (e) => { e.preventDefault(); if (e.target.dataset.form === 'place') return run('addSpot'); if (e.target.dataset.form === 'group') return run('saveGroup'); const v = $('#wm-say').value; noteOpen = false; rsvp(view.guests.find((g) => g.isMe).status, v).catch(problem); };
  const onKey = (e) => { if (e.key === 'Escape') closeSheet(); };
  for (const [n, h] of [['click', onClick], ['input', onInput], ['submit', onSubmit], ['keydown', onKey]]) root.addEventListener(n, h);

  const ready = (async () => {
    page(`<div class="load" aria-label="${t('loading')}"><i></i><i></i><i></i></div>`);
    try {
      const id = params.get('e');
      if (id) {
        await openEvent(id);
        const r = params.get('r'); // came from a Going / Maybe / Can't button in the chat
        if (['going', 'maybe', 'no'].includes(r) && view.status === 'set' && !closed) await rsvp(r);
      } else if (params.get('new')) startCreate();
      else await goHome();
    } catch (e) { await problem(e); if ($('.load')) page(`<div class="empty"><h2>${t('oops')}</h2></div>`, `<button class="cta" data-act="home">${t('retry')}</button>`); }
  })();
  return { ready, destroy() { closed = true; for (const [n, h] of [['click', onClick], ['input', onInput], ['submit', onSubmit], ['keydown', onKey]]) root.removeEventListener(n, h); root.innerHTML = ''; root.classList.remove('wm', 'busy'); } };
}
