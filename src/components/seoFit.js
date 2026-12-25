// Keep search titles within 60 characters and descriptions within 160, without cutting words.
// Used by the Seo component and by scripts/prerender.mjs (loaded there as plain text), so both always agree.
export function fitTitle(t, max = 60) {
  let s = String(t || '').trim();
  const ok = () => s.length <= max;
  if (ok()) return s;
  s = s.replace(/\s*[|\-–]\s*SafeTrack Pro Global$/, ' | SafeTrack').replace(/\s*\|\s*SafeTrack Pro$/, ' | SafeTrack');
  if (ok()) return s;
  s = s.replace(/ - Free PDF(?= \||$)/, '');                 // keep the industry (it keeps titles unique)
  if (ok()) return s;
  s = s.replace(/\s*\|\s*SafeTrack$/, '');
  if (ok()) return s;
  s = s.replace(/ Template(?= \||$)/, '');
  if (ok()) return s;
  const parts = s.split(' | ');
  if (parts.length > 1) s = parts[0];
  if (ok()) return s;
  const cut = s.slice(0, max + 1);
  const strong = Math.max(cut.lastIndexOf(': '), cut.lastIndexOf(' - '));
  if (strong >= 30) return s.slice(0, strong).trim();
  const comma = cut.lastIndexOf(', ');
  if (comma >= 30) return s.slice(0, comma).trim();
  return cut.slice(0, cut.lastIndexOf(' ')).trim();
}

export function fitDescription(d, max = 160) {
  const s = String(d || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const sentences = s.match(/[^.!?]+[.!?]+(\s|$)/g) || [s];
  let out = '';
  for (const x of sentences) {
    if ((out + x).trim().length > max) break;
    out += x;
  }
  out = out.trim();
  if (out.length >= 80) return out;
  const cut = s.slice(0, max - 1);
  const i = cut.lastIndexOf(', ');
  if (i >= 80) return `${cut.slice(0, i).trim()}.`;
  return `${cut.slice(0, cut.lastIndexOf(' ')).trim().replace(/[,;:]$/, '')}…`;
}
