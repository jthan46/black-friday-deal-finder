// format.js: turn raw deal numbers and timestamps into the strings a
// shopper reads. Pure functions, no DOM, no state.

/** 229.99 -> "$229.99"; 999 -> "$999". Whole dollars drop the cents. */
export function money(value) {
  const hasCents = Math.round(value * 100) % 100 !== 0;
  return (
    '$' +
    value.toLocaleString('en-US', {
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: 2,
    })
  );
}

/** An ISO timestamp -> "Sat, Nov 28, 2026 · 17:52 UTC". */
export function checkedLabel(iso) {
  const d = new Date(iso);
  const day = d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  const date = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${day}, ${date} · ${hh}:${mm} UTC`;
}

/** Escape a string for safe interpolation into an HTML template. */
export function esc(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
