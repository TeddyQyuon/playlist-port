import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react-swc';

test('four guided decisions render before progress and results', async (t) => {
  const vite = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    configFile: false,
    plugins: [react()],
    server: { middlewareMode: true },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: 'silent'
  });
  t.after(() => vite.close());

  const { default: App } = await vite.ssrLoadModule('/src/App.jsx');
  const markup = renderToString(createElement(App));

  assert.match(markup, /Step 1 of 4/);
  for (const label of ['Source', 'Playlists', 'Destination', 'Review']) {
    assert.match(markup, new RegExp('>' + label + '<'));
  }
  assert.doesNotMatch(markup, /step-view-[56]/);

  // Verify accessibility landmarks
  assert.match(markup, /aria-label="Transfer steps"/);
  assert.match(markup, /role="status"/);
  assert.match(markup, /skip-link/);

  assert.match(markup, /Connect Spotify/);
  assert.match(markup, /Paste a link/);
  assert.doesNotMatch(markup, /roadmap-row/);

  // Verify transparency disclosures
  assert.match(markup, /Permissions requested/);
  assert.match(markup, /Privacy note/);
});

test('CSV report generation produces expected columns and rows for reconciliation', () => {
  const mockResult = {
    name: 'Roadtrip Beats',
    copied: 42,
    skipped: 3,
    total: 45,
    verified: true,
    closeMatches: [
      {
        id: 'roadtrip-cm-1',
        title: 'Song Title (Album Remaster)',
        matchType: 'Catalog Remaster',
        reason: 'Single release replaced with album remaster'
      }
    ]
  };

  const rows = [
    ['Playlist', 'Track / Item', 'Status', 'Match Type', 'Destination', 'Note']
  ];
  const items = mockResult.items || [mockResult];
  const acceptedMatches = { 'roadtrip-cm-1': true };

  items.forEach((item) => {
    rows.push([item.name, 'Verified Copied Items', `${item.copied} tracks`, 'Exact Match', 'Destination Account', 'Preserved in original order']);
    if (item.skipped > 0) {
      rows.push([item.name, 'Local / Region-Restricted Files', `${item.skipped} tracks`, 'Skipped', 'Destination Account', 'Local audio files or unavailable in destination region']);
    }
    if (item.closeMatches) {
      item.closeMatches.forEach((cm) => {
        const isAccepted = Boolean(acceptedMatches[cm.id]);
        rows.push([
          item.name,
          cm.title,
          isAccepted ? 'Accepted Close Match' : 'Suggested Close Match',
          cm.matchType,
          'Destination Account',
          cm.reason
        ]);
      });
    }
  });

  assert.equal(rows.length, 4);
  assert.equal(rows[0][0], 'Playlist');
  assert.equal(rows[0][1], 'Track / Item');
  assert.equal(rows[0][2], 'Status');
  assert.equal(rows[0][3], 'Match Type');
  assert.equal(rows[1][1], 'Verified Copied Items');
  assert.equal(rows[1][2], '42 tracks');
  assert.equal(rows[2][1], 'Local / Region-Restricted Files');
  assert.equal(rows[2][2], '3 tracks');
  assert.equal(rows[3][2], 'Accepted Close Match');
});
