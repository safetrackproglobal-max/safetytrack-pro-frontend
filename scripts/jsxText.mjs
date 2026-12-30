// Turns the static JSX of a page component into plain crawlable HTML for the prerender (only h1-h3, p, ul, ol, li,
// strong, em and links survive; components, comments and attributes are dropped). String consts declared as
// `const name = '...'` in the file are filled in. Used for /terms so the crawler copy is the same text users read.
import fs from 'node:fs';

export function jsxToHtml(file, startMarker, endMarker) {
  const src = fs.readFileSync(file, 'utf8');
  const consts = Object.fromEntries([...src.matchAll(/const (\w+) = '([^']*)';/g)].map((m) => [m[1], m[2]]));
  let s = src.slice(src.indexOf(startMarker), endMarker ? src.indexOf(endMarker) : undefined);
  s = s.replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\{' '\}/g, ' ')
    .replace(/href=\{`mailto:\$\{(\w+)\}`\}/g, (m, k) => `href="mailto:${consts[k] || ''}"`)
    .replace(/href=\{`tel:\$\{(\w+)[^`]*`\}/g, (m, k) => `href="tel:${(consts[k] || '').replace(/\s/g, '')}"`)
    .replace(/<Link to="([^"]+)"[^>]*>/g, '<a href="$1">').replace(/<\/Link>/g, '</a>')
    .replace(/<[A-Z]\w*[^>]*\/>/g, '')
    .replace(/\{new Date\(\)\.getFullYear\(\)\}/g, String(new Date().getFullYear()))
    .replace(/\{(\w+)\}/g, (m, k) => (k in consts ? consts[k] : ''))
    .replace(/<(\/?)(h[1-3]|p|ul|ol|li|strong|em)\b[^>]*>/g, '<$1$2>')
    .replace(/<a\b[^>]*?(href="[^"]*")[^>]*>/g, '<a $1>').replace(/<a\b(?![^>]*href=)[^>]*>/g, '<a>')
    .replace(/<\/?(?!\/?(?:h[1-3]|p|ul|ol|li|strong|em|a)\b)[a-zA-Z][^>]*>/g, ' ')
    .replace(/\s+/g, ' ').replace(/> </g, '><').replace(/\s*\);?\s*\}\s*$/, '').trim();
  return s;
}

// One entry of the SECTIONS object in src/pages/InfoPage.js: tagline, description and bullets (plain strings only).
export function infoSection(file, key) {
  const src = fs.readFileSync(file, 'utf8');
  const start = src.indexOf(`\n  ${key}: {`);
  if (start < 0) return null;
  const block = src.slice(start, src.indexOf('\n  },', start));
  const str = (name) => { const m = block.match(new RegExp(`${name}:\\s*(['"])((?:\\\\.|(?!\\1).)*)\\1`)); return m ? m[2].replace(/\\'/g, "'") : ''; };
  const b = block.match(/bullets:\s*\[([\s\S]*?)\]/);
  const bullets = b ? [...b[1].matchAll(/'((?:\\.|[^'])*)'/g)].map((m) => m[1].replace(/\\'/g, "'")) : [];
  return { title: str('title'), tagline: str('tagline'), description: str('description'), bullets };
}
