// Shows the planner's Markdown as React elements. No HTML from the AI is ever put in the page.
import React from 'react';

const ITEM = /^(\s*)([-*+•]|\d{1,3}[.)])\s+(.*)$/;
const SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const cells = (s) => s.trim().replace(/\\\|/g, '\uE000').replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.replace(/\uE000/g, '|').trim());

export function parseMd(md) {
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const ln = lines[i];
    const h = ln.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (!ln.trim()) i += 1;
    else if (h) { out.push({ t: 'h', n: h[1].length, text: h[2] }); i += 1; }
    else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(ln)) { out.push({ t: 'hr' }); i += 1; }
    else if (ln.includes('|') && (lines[i + 1] || '').includes('|') && SEP.test(lines[i + 1])) {
      const rows = [cells(ln)];
      i += 2;
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) { rows.push(cells(lines[i])); i += 1; }
      out.push({ t: 'table', rows });
    } else if (ITEM.test(ln)) {
      const ol = /^\s*\d/.test(ln); const items = [];
      while (i < lines.length) {
        const m = lines[i].match(ITEM);
        if (m) {
          const depth = Math.min(3, Math.floor(m[1].replace(/\t/g, '    ').length / 2));
          if (!depth && items.length && /^\d/.test(m[2]) !== ol) break;
          items.push({ depth, text: m[3] });
        } else if (lines[i].trim() && /^ {2}/.test(lines[i]) && items.length) items[items.length - 1].text += ` ${lines[i].trim()}`;
        else break;
        i += 1;
      }
      out.push({ t: 'list', ol, items });
    } else {
      const para = [];
      do { para.push(lines[i].replace(/^\s*>\s?/, '').trim()); i += 1; }
      while (i < lines.length && lines[i].trim() && !/^\s{0,3}#{1,6}\s/.test(lines[i]) && !ITEM.test(lines[i]) && !(lines[i].includes('|') && SEP.test(lines[i + 1] || '') && (lines[i + 1] || '').includes('|')));
      out.push({ t: 'p', text: para.join(' ') });
    }
  }
  return out;
}

function Inline({ text }) {
  const parts = String(text).replace(/`/g, '').replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1 ($2)').split(/(<br\s*\/?>|\*\*.+?\*\*|\[To confirm[^\]]*\]|\B\*[^*\s][^*]*\*\B)/gi);
  return parts.map((p, k) => {
    if (!p) return null;
    if (/^<br/i.test(p)) return <br key={k} />;
    if (/^\*\*.+\*\*$/.test(p)) return <strong key={k}><Inline text={p.slice(2, -2)} /></strong>;
    if (/^\[to confirm/i.test(p)) return <mark key={k}>{p}</mark>;
    if (/^\*[^*]+\*$/.test(p)) return <em key={k}>{p.slice(1, -1)}</em>;
    return <React.Fragment key={k}>{p}</React.Fragment>;
  });
}

export default function MdView({ text, rtl }) {
  return (
    <div className="hp-md" dir={rtl ? 'rtl' : undefined}>
      {parseMd(text).map((b, k) => {
        if (b.t === 'h') { const H = `h${Math.min(5, b.n + 1)}`; return <H key={k}><Inline text={b.text} /></H>; }
        if (b.t === 'hr') return <hr key={k} />;
        if (b.t === 'p') return <p key={k}><Inline text={b.text} /></p>;
        if (b.t === 'list') { const L = b.ol ? 'ol' : 'ul'; return <L key={k}>{b.items.map((it, n) => <li key={n} style={{ marginInlineStart: it.depth ? it.depth * 18 : undefined, listStyleType: /^[☐☑☒]/.test(it.text) ? 'none' : it.depth ? 'circle' : undefined }}><Inline text={it.text} /></li>)}</L>; }
        const [head, ...rows] = b.rows;
        return (
          <div key={k} className="hp-md-table"><table><thead><tr>{head.map((c, n) => <th key={n}><Inline text={c} /></th>)}</tr></thead>
            <tbody>{rows.map((r, n) => <tr key={n}>{head.map((_, m) => <td key={m}><Inline text={r[m] || ''} /></td>)}</tr>)}</tbody></table></div>
        );
      })}
    </div>
  );
}
