// Word-like editing of a planner document. The text is kept as Markdown on the server, so it is turned into rich text here and back on save.
import React, { useEffect } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import { Button, Dropdown, Select, Space, Tooltip } from 'antd';
import { BoldOutlined, ItalicOutlined, OrderedListOutlined, RedoOutlined, TableOutlined, UndoOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { parseMd } from './MdView';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inl = (s) => esc(String(s).replace(/`/g, '').replace(/<br\s*\/?>/gi, '\n')).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\B\*([^*\s][^*]*)\*\B/g, '<em>$1</em>').replace(/\n/g, '<br>');

export function mdToHtml(md) {
  return parseMd(md).map((b) => {
    if (b.t === 'h') return `<h${Math.min(4, b.n)}>${inl(b.text)}</h${Math.min(4, b.n)}>`;
    if (b.t === 'hr') return '<hr>';
    if (b.t === 'p') return `<p>${inl(b.text)}</p>`;
    if (b.t === 'table') {
      const n = Math.max(...b.rows.map((r) => r.length));
      return `<table><tbody>${b.rows.map((r, i) => `<tr>${Array.from({ length: n }, (_, k) => (i ? `<td><p>${inl(r[k] || '')}</p></td>` : `<th><p>${inl(r[k] || '')}</p></th>`)).join('')}</tr>`).join('')}</tbody></table>`;
    }
    // nested lists: a deeper item opens a list inside the item above it
    const tag = b.ol ? 'ol' : 'ul';
    let out = `<${tag}>`; let depth = 0; let open = false;
    b.items.forEach((it) => {
      const d = open ? Math.min(it.depth, depth + 1) : 0;
      if (d > depth) { out += '<ul>'; depth = d; open = false; }
      while (d < depth) { out += '</li></ul>'; depth -= 1; }
      if (open) out += '</li>';
      out += `<li><p>${inl(it.text)}</p>`; open = true;
    });
    while (depth > 0) { out += '</li></ul>'; depth -= 1; }
    return `${out}</li></${tag}>`;
  }).join('');
}

export function htmlToMd(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const text = (node, br) => [...node.childNodes].map((n) => {
    if (n.nodeType === 3) return n.textContent.replace(/\s+/g, ' ');
    const t = n.tagName;
    if (t === 'BR') return br;
    const inner = text(n, br);
    const wrap = (m) => (inner.trim() ? inner.replace(/^(\s*)([\s\S]*?)(\s*)$/, `$1${m}$2${m}$3`) : inner);
    if (t === 'STRONG' || t === 'B') return wrap('**');
    if (t === 'EM' || t === 'I') return wrap('*');
    return inner;
  }).join('');
  const list = (el, depth) => {
    let n = 0;
    return [...el.children].filter((x) => x.tagName === 'LI').map((li) => {
      n += 1;
      const own = [...li.children].filter((c) => !/^(UL|OL)$/.test(c.tagName)).map((c) => text(c, '<br>').trim()).filter(Boolean).join('<br>');
      const sub = [...li.children].filter((c) => /^(UL|OL)$/.test(c.tagName)).map((c) => list(c, depth + 1)).join('\n');
      return `${'  '.repeat(depth)}${el.tagName === 'OL' && !depth ? `${n}.` : '-'} ${own || ' '}${sub ? `\n${sub}` : ''}`;
    }).join('\n');
  };
  const cell = (c) => [...c.children].map((x) => (/^(UL|OL)$/.test(x.tagName) ? list(x, 0).split('\n').join('<br>') : text(x, '<br>').trim())).filter(Boolean).join('<br>').replace(/\|/g, '\\|');
  const block = (el) => {
    const t = el.tagName;
    if (/^H[1-6]$/.test(t)) return `${'#'.repeat(Number(t[1]))} ${text(el, ' ').trim()}`;
    if (t === 'UL' || t === 'OL') return list(el, 0);
    if (t === 'HR') return '---';
    if (t === 'BLOCKQUOTE') return [...el.children].map(block).join('\n\n');
    if (t === 'TABLE' || el.querySelector?.('table')) {
      const rows = [...el.querySelectorAll('tr')].map((r) => `| ${[...r.children].map(cell).join(' | ')} |`);
      const n = el.querySelector('tr')?.children.length || 1;
      return [rows[0], `|${' --- |'.repeat(n)}`, ...rows.slice(1)].join('\n');
    }
    return text(el, '<br>').trim();
  };
  return [...doc.body.children].map(block).filter((x) => x && x.trim() !== '#').join('\n\n');
}

export default function RichEditor({ value, onReady, rtl }) {
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [1, 2, 3, 4] } }), Table.configure({ resizable: false }), TableRow, TableHeader, TableCell],
    content: mdToHtml(value),
    editorProps: { attributes: { class: 'hp-md hp-rich', dir: rtl ? 'rtl' : 'ltr', 'aria-label': 'Document text', role: 'textbox', 'aria-multiline': 'true' } },
    shouldRerenderOnTransaction: true,
  });
  useEffect(() => { if (editor) onReady(() => htmlToMd(editor.getHTML())); }, [editor]); // eslint-disable-line
  if (!editor) return null;
  const c = () => editor.chain().focus();
  const level = [1, 2, 3, 4].find((n) => editor.isActive('heading', { level: n })) || 0;
  const Tool = ({ title, icon, on, run }) => <Tooltip title={title}><Button type={on ? 'primary' : 'text'} icon={icon} onClick={run} aria-label={title} aria-pressed={!!on} /></Tooltip>;
  return (
    <div className="hp-editor">
      <Space wrap size={4} className="hp-editor-bar">
        <Select value={level} style={{ width: 150 }} aria-label="Text style" onChange={(n) => (n ? c().setHeading({ level: n }).run() : c().setParagraph().run())}
          options={[{ value: 0, label: 'Normal text' }, { value: 1, label: 'Title' }, { value: 2, label: 'Heading' }, { value: 3, label: 'Subheading' }, { value: 4, label: 'Small heading' }]} />
        <Tool title="Bold" icon={<BoldOutlined />} on={editor.isActive('bold')} run={() => c().toggleBold().run()} />
        <Tool title="Italic" icon={<ItalicOutlined />} on={editor.isActive('italic')} run={() => c().toggleItalic().run()} />
        <Tool title="Bullet list" icon={<UnorderedListOutlined />} on={editor.isActive('bulletList')} run={() => c().toggleBulletList().run()} />
        <Tool title="Numbered list" icon={<OrderedListOutlined />} on={editor.isActive('orderedList')} run={() => c().toggleOrderedList().run()} />
        {editor.isActive('table') ? (
          <Dropdown menu={{ onClick: ({ key }) => c()[key]().run(), items: [['addRowAfter', 'Add a row below'], ['addColumnAfter', 'Add a column after'], ['deleteRow', 'Delete this row'], ['deleteColumn', 'Delete this column'], ['deleteTable', 'Delete the table']].map(([key, label]) => ({ key, label })) }}>
            <Button icon={<TableOutlined />}>Table</Button></Dropdown>
        ) : <Button type="text" icon={<TableOutlined />} onClick={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>Insert table</Button>}
        <Tool title="Undo" icon={<UndoOutlined />} run={() => c().undo().run()} /><Tool title="Redo" icon={<RedoOutlined />} run={() => c().redo().run()} />
      </Space>
      <EditorContent editor={editor} />
    </div>
  );
}
