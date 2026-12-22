// Sources that Spotify cannot copy in full are terminal outcomes for one playlist,
// not for the whole queue. No destination playlist exists for any of these codes.
const SKIP_CODES = ['EMPTY_PLAYLIST', 'NO_TRANSFERABLE_ITEMS', 'PREVIEW_LIMIT'];

export async function transferQueue({ playlists, transfer, onActive, onResult, shouldCancel }) {
  const results = [];
  const completed = [];
  const skipped = [];
  let error = null;
  let handled = 0;

  for (const [index, playlist] of playlists.entries()) {
    if (shouldCancel()) break;
    onActive(index);
    try {
      const result = await transfer(playlist);
      completed.push(result);
      results.push(result);
      handled = index + 1;
    } catch (failure) {
      if (failure.status === 422 && SKIP_CODES.includes(failure.code)) {
        const result = { id: playlist.id, name: playlist.name, status: 'skipped', message: failure.message };
        skipped.push(result);
        results.push(result);
        handled = index + 1;
      } else {
        error = failure;
        // A partial copy already exists, so repeating it would create a second playlist.
        if (failure.partial) handled = index + 1;
        results.push(failure.partial || { status: 'failed', message: failure.message });
        onResult([...results]);
        break;
      }
    }
    onResult([...results]);
  }

  return { completed, skipped, error, remaining: playlists.slice(handled), cancelled: shouldCancel() };
}
