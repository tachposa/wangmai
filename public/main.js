// Connects the app to LINE.
import { mount } from './app.js';
const liff = window.liff;
const app = document.getElementById('app');
const call = async (method, path, body, token) => {
  const res = await fetch('/api' + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error), { code: data.error, status: res.status });
  return data;
};

async function start() {
  const { liffId } = await call('GET', '/config');
  await liff.init({ liffId, withLoginOnExternalBrowser: true });
  let session = null;
  const login = async () => {
    try { session = (await call('POST', '/session', { accessToken: liff.getAccessToken() })).token; }
    catch (e) {
      // LINE's token ran out: sign in again, once per visit.
      if (e.status === 401 && !sessionStorage.getItem('retried')) { sessionStorage.setItem('retried', '1'); liff.logout(); liff.login({ redirectUri: location.href }); await new Promise(() => {}); }
      throw e;
    }
    sessionStorage.removeItem('retried');
  };
  await login();
  const api = async (m, p, b) => {
    try { return await call(m, p, b, session); }
    catch (e) { if (e.status !== 401) throw e; await login(); return call(m, p, b, session); }
  };
  const chat = {
    async post(card) {
      // Opened from a chat: post straight into it, as the person. Otherwise ask where to send it.
      if (liff.isInClient() && ['group', 'room'].includes(liff.getContext()?.type)) {
        try { await liff.sendMessages([card]); return 'sent'; } catch (e) { console.warn('sendMessages', e.code); }
      }
      if (!liff.isApiAvailable('shareTargetPicker')) return 'none';
      return (await liff.shareTargetPicker([card], { isMultiple: true })) ? 'shared' : 'closed';
    },
    close: () => (liff.isInClient() ? liff.closeWindow() : location.assign('/')),
    // LINE opens its own links itself; maps and calendars go to the phone's browser.
    openLink: (url) => liff.openWindow({ url, external: !url.startsWith('https://line.me/') }),
  };
  mount(app, {
    api, chat, params: new URLSearchParams(location.search), lang: (navigator.language || 'en').startsWith('th') ? 'th' : 'en',
    today: new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10), origin: location.origin,
  });
}
start().catch((e) => { console.error(e); app.textContent = 'Could not open Wangmai. Please close it and try again. / เปิดไม่สำเร็จ ลองปิดแล้วเปิดใหม่นะ'; app.style.padding = '40px 24px'; });
