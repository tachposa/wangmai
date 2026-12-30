import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.js';

test('without a channel secret, sign-in and webhook calls are refused', async () => {
  const env = { LIFF_ID: '1-a' };
  for (const [path, method] of [['/webhook', 'POST'], ['/api/session', 'POST'], ['/api/events', 'GET']]) {
    const res = await worker.fetch(new Request('https://x.test' + path, { method }), env, {});
    assert.equal(res.status, 503, path);
  }
  assert.equal((await worker.fetch(new Request('https://x.test/api/config'), env, {})).status, 200);
});
