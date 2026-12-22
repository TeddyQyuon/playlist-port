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

test('the start screen offers a sample transfer that needs no Spotify account', async (t) => {
  const vite = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)), configFile: false, plugins: [react()],
    server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] }, logLevel: 'silent'
  });
  t.after(() => vite.close());
  const { default: App } = await vite.ssrLoadModule('/src/App.jsx');
  assert.match(renderToString(createElement(App)), /Try it with sample playlists/);
});
