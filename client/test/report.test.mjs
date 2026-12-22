import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportCsv } from '../src/report.js';

test('the report lists every outcome with real counts', () => {
  const lines = reportCsv({
    items: [{ name: 'Roadtrip #1', copied: 42, skipped: 3, total: 45, url: 'https://open.spotify.com/playlist/a' }],
    partial: { name: 'Half', copied: 100, skipped: 0, total: 250, url: 'https://open.spotify.com/playlist/b' },
    skipped: [{ name: 'Empty', message: 'This playlist is empty.' }],
    remaining: [{ name: 'Later', count: 9 }],
    destination: 'Second account'
  }).split('\r\n');
  assert.equal(lines.length, 5);
  assert.match(lines[1], /^"Roadtrip #1","42","3","45","Second account"/);
  assert.match(lines[2], /"Stopped early"/);
  assert.match(lines[3], /"Not copied: This playlist is empty."/);
  assert.match(lines[4], /^"Later","0","","9","Second account","Not copied yet"/);
});

test('names that look like formulas are kept as text and quotes are escaped', () => {
  const csv = reportCsv({ items: [{ name: '=HYPERLINK("x")', copied: 1, skipped: 0, total: 1, url: null }], destination: '@me' });
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
  assert.match(csv, /"'@me"/);
});
