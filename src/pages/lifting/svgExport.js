// Export and print helpers for the lifting drawings (rigging diagram and plan view).
// The plan view is styled with CSS classes, so the matching rules are copied into the exported SVG.

export function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob); const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export const fileSafe = (s) => String(s || 'drawing').replace(/\W+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80) || 'drawing';

function cssFor(prefixes) {
  if (!prefixes || !prefixes.length) return '';
  const out = [];
  Array.from(document.styleSheets).forEach((sh) => {
    let rules;
    try { rules = sh.cssRules; } catch (e) { return; }
    Array.from(rules || []).forEach((r) => {
      if (r.selectorText && prefixes.some((p) => r.selectorText.includes(p))) out.push(r.cssText);
    });
  });
  return out.join('\n');
}

// blob: -> data: URL through an <img> and a canvas (the site's security policy blocks fetch() of blob: URLs)
const blobToDataUrl = (url) => new Promise((ok, bad) => {
  const img = new Image();
  img.onload = () => {
    try {
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0); ok(c.toDataURL('image/png'));
    } catch (e) { bad(e); }
  };
  img.onerror = bad; img.src = url;
});

// Same as svgString, but drawing backgrounds held as blob: URLs are embedded so they appear in the file / print.
export async function svgStringFull(svg, prefixes) {
  const clone = svg.cloneNode(true);
  const imgs = Array.from(clone.querySelectorAll('image')).filter((im) => /^blob:/.test(im.getAttribute('href') || ''));
  await Promise.all(imgs.map(async (im) => {
    try { im.setAttribute('href', await blobToDataUrl(im.getAttribute('href'))); } catch (e) { im.remove(); }
  }));
  const holder = document.createElement('div'); holder.style.display = 'none'; holder.appendChild(clone); document.body.appendChild(holder);
  try { return svgString(clone, prefixes, true); } finally { holder.remove(); }
}

export function svgString(svg, prefixes, keepImages = false) {
  const clone = svg.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.removeAttribute('class');
  if (!clone.getAttribute('viewBox')) clone.setAttribute('viewBox', `0 0 ${svg.getAttribute('width') || svg.clientWidth} ${svg.getAttribute('height') || svg.clientHeight}`);
  if (!keepImages) clone.querySelectorAll('image').forEach((im) => { if (/^blob:/.test(im.getAttribute('href') || '')) im.remove(); });
  const css = cssFor(prefixes);
  if (css) {
    const st = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    st.textContent = css.replace(/\.ld-svg\s+/g, '');
    clone.insertBefore(st, clone.firstChild);
  }
  return new XMLSerializer().serializeToString(clone);
}

export async function exportSvg(svg, name, prefixes) {
  saveBlob(new Blob([await svgStringFull(svg, prefixes)], { type: 'image/svg+xml' }), `${fileSafe(name)}.svg`);
}

export async function exportPng(svg, name, prefixes, scale = 2) {
  const s = await svgStringFull(svg, prefixes);
  const w = Number(svg.getAttribute('width')) || svg.clientWidth; const h = Number(svg.getAttribute('height')) || svg.clientHeight;
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale;
    const ctx = c.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.scale(scale, scale); ctx.drawImage(img, 0, 0);
    c.toBlob((bl) => bl && saveBlob(bl, `${fileSafe(name)}.png`));
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
}

// Print one drawing on a landscape page with a simple header, through a hidden iframe (no pop-up needed).
export async function printSvg(svg, title, prefixes, footer = '') {
  const s = await svgStringFull(svg, prefixes);
  const esc = (x) => String(x || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
    @page { size: landscape; margin: 10mm; } body { margin: 0; font-family: Segoe UI, Arial, sans-serif; color: #111; }
    h1 { font-size: 14pt; margin: 0 0 4mm; color: #0b3d91; } .d svg { width: 100%; height: auto; max-height: 165mm; display: block; }
    p { font-size: 8pt; color: #555; margin: 3mm 0 0; }</style></head>
    <body><h1>${esc(title)}</h1><div class="d">${s}</div><p>${esc(footer)}</p></body></html>`;
  const f = document.createElement('iframe');
  Object.assign(f.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
  document.body.appendChild(f);
  const doc = f.contentWindow.document; doc.open(); doc.write(html); doc.close();
  setTimeout(() => {
    try { f.contentWindow.focus(); f.contentWindow.print(); } finally { setTimeout(() => f.remove(), 2000); }
  }, 350);
}
