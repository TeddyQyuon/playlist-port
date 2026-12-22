// A sample library that runs entirely in the browser, so visitors without an
// approved Spotify account can walk through a transfer. It makes no network request.
export const DEMO_ACCOUNTS = {
  source: { id: 'demo-source', name: 'Sample listener' },
  destination: { id: 'demo-destination', name: 'Sample second account' }
};

const PLAYLISTS = [
  { id: 'demo-commute', name: 'Morning commute', count: 48, owner: 'Sample listener', isOwner: true },
  { id: 'demo-focus', name: 'Deep focus', count: 126, owner: 'Sample listener', isOwner: true },
  { id: 'demo-road', name: 'Road trip, windows down', count: 73, owner: 'Sample listener', isOwner: true, local: 3 },
  { id: 'demo-rain', name: 'Rainy Sunday', count: 34, owner: 'Sample friend', isOwner: false },
  { id: 'demo-gym', name: 'Gym warm-up', count: 22, owner: 'Sample listener', isOwner: true },
  { id: 'demo-empty', name: 'Ideas for later', count: 0, owner: 'Sample listener', isOwner: true }
].map((playlist) => ({ ...playlist, image: null, canCopy: true, url: null }));

const LIKED = { id: 'liked-songs', name: 'Liked Songs', count: 212 };

function failure(message, status, code) {
  return Object.assign(new Error(message), { status, code });
}

export async function demoApi(path, options = {}, wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))) {
  if (path.startsWith('/playlists')) {
    return { items: PLAYLISTS.map(({ local, ...playlist }) => playlist), nextOffset: null, total: PLAYLISTS.length };
  }
  if (path === '/playlist/liked-songs') return LIKED;
  if (path.startsWith('/auth/disconnect/')) return { ok: true };
  if (path === '/transfer') {
    const { playlistId, name } = JSON.parse(options.body);
    const playlist = playlistId === LIKED.id ? LIKED : PLAYLISTS.find((item) => item.id === playlistId);
    if (!playlist) throw failure('This sample playlist is no longer available.', 404);
    await wait(1100);
    if (!playlist.count) {
      throw failure('This playlist is empty. Choose a playlist with tracks. No copy was created.', 422, 'EMPTY_PLAYLIST');
    }
    const skipped = playlist.local || 0;
    return { name, url: null, copied: playlist.count - skipped, skipped, total: playlist.count, verified: false };
  }
  throw failure('Links need a connected Spotify account. Exit the demo to use one.', 400);
}
