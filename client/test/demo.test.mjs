import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoApi } from '../src/demo.js';
import { transferQueue } from '../src/transfer-queue.js';

const now = async () => {};
const copy = (playlistId, name = 'Copy') => demoApi('/transfer', { body: JSON.stringify({ playlistId, name }) }, now);

test('the sample transfer runs without a network request and never claims a real copy', async (t) => {
  t.mock.method(globalThis, 'fetch', () => { throw new Error('The demo must stay offline.'); });
  const { items } = await demoApi('/playlists?offset=0');
  const outcome = await transferQueue({
    playlists: items, transfer: ({ id, name }) => copy(id, name), onActive() {}, onResult() {}, shouldCancel: () => false
  });
  assert.equal(outcome.error, null);
  assert.equal(outcome.skipped.length, 1);
  assert.equal(outcome.completed.length, items.length - 1);
  for (const result of outcome.completed) {
    assert.equal(result.url, null);
    assert.equal(result.verified, false);
    assert.equal(result.copied + result.skipped, result.total);
  }
});

test('pasted links explain that they need a connected account', async () => {
  await assert.rejects(demoApi('/playlist/abc'), /connected Spotify account/);
});
