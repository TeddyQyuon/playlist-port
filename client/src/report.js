const HEADINGS = ['Playlist', 'Copied', 'Skipped', 'Total', 'Destination', 'Outcome', 'Link'];

// Spreadsheets run cells that start with these characters as formulas, and
// playlist names are written by other people.
function cell(value) {
  let text = value == null ? '' : String(value);
  if (typeof value !== 'number' && /^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function reportCsv({ items = [], partial = null, skipped = [], remaining = [], destination }) {
  const rows = [HEADINGS];
  for (const item of items) {
    rows.push([item.name, item.copied, item.skipped || 0, item.total, destination,
      item.skipped ? 'Copied; local or unavailable items skipped' : 'Copied in original order', item.url]);
  }
  if (partial) {
    rows.push([partial.name, partial.copied, partial.skipped || 0, partial.total, destination, 'Stopped early', partial.url]);
  }
  for (const playlist of skipped) rows.push([playlist.name, 0, '', '', destination, `Not copied: ${playlist.message}`, '']);
  for (const playlist of remaining) rows.push([playlist.name, 0, '', playlist.count ?? '', destination, 'Not copied yet', '']);
  return rows.map((row) => row.map(cell).join(',')).join('\r\n');
}

export function downloadReport(report) {
  // A Blob keeps names containing "#" or "%" intact; a data: link cuts the file short.
  const url = URL.createObjectURL(new Blob(['\ufeff', reportCsv(report)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `playlist-port-report-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
