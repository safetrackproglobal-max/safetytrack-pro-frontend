// One chart the reader can look at as bars, lines, area, donut or table, with its numbers as CSV.
import React, { useEffect, useState } from 'react';
import { Button } from 'antd';
import { AreaChartOutlined, BarChartOutlined, DownloadOutlined, LineChartOutlined, PieChartOutlined, TableOutlined } from '@ant-design/icons';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { saveBlob } from '../../services/plannerService';

export const SLOT = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
export const TYPES = { bars: ['Bars', BarChartOutlined], lines: ['Lines', LineChartOutlined], area: ['Area', AreaChartOutlined], donut: ['Donut', PieChartOutlined], table: ['Table', TableOutlined] };
const TICK = { fontSize: 12, fill: '#526173' };
const show = (v, unit) => (v === null || v === undefined ? 'Not recorded' : `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 })}${unit || ''}`);
const cut = (s, n) => (String(s).length > n ? `${String(s).slice(0, n - 1)}…` : String(s));

function toCsv(title, rows, series, head) {
  const cell = (v) => { let s = v === null || v === undefined ? '' : String(v); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const text = [[head, ...series.map((x) => x.label)], ...rows.map((r) => [r.name, ...series.map((x) => r[x.key])])].map((r) => r.map(cell).join(',')).join('\r\n');
  saveBlob(new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8' }), `${title.replace(/[^\w ]+/g, '').trim()}.csv`);
}

/** rows: [{name, <series key>: number|null}]. head: what one row is. long: long names, so the bars lie down. start: the first chart type. all: a type chosen for every chart. today: the row name where the vertical Today line stands. */
export default function ChartBox({ title, note, rows, series, head = 'Item', unit = '', start = 'bars', all, long, stacked, max, today, children }) {
  const canDonut = series.length === 1 && rows.length > 1 && rows.length <= 6 && rows.some((r) => r[series[0].key] > 0);
  const can = (t) => t !== 'donut' || canDonut;
  const [type, setType] = useState(start);
  useEffect(() => { if (all) setType(all); }, [all]);
  const kind = can(type) ? type : start;
  const lay = kind === 'bars' && long;
  const legend = series.length > 1 && <Legend itemSorter={null} wrapperStyle={{ fontSize: 12.5 }} formatter={(v) => <span style={{ color: '#334155' }}>{v}</span>} />;
  const tip = <Tooltip formatter={(v, n) => [show(v, unit), n]} contentStyle={{ borderRadius: 8, border: '1px solid #dbe4ee', fontSize: 13 }} cursor={{ fill: '#f1f5f9', stroke: '#94a3b8' }} />;
  const grid = <CartesianGrid stroke="#e8eef4" vertical={lay} horizontal={!lay} />;
  const y = <YAxis tick={TICK} axisLine={false} tickLine={false} width={46} domain={[0, max || 'auto']} allowDecimals={false} />;
  const x = <XAxis dataKey="name" tick={TICK} axisLine={{ stroke: '#c3d1e0' }} tickLine={false} tickFormatter={(v) => cut(v, 16)} minTickGap={10} />;
  const color = (s, i) => s.color || SLOT[i % SLOT.length];
  const margin = { top: 8, right: 14, bottom: 0, left: 0 };
  const height = lay ? Math.max(180, rows.length * (series.length > 1 && !stacked ? 46 : 34) + 60) : 270;
  let body;
  if (!rows.length) body = <p className="hp-dim">Nothing to show yet.</p>;
  else if (kind === 'table') {
    body = <div className="hp-md hp-md-table hp-chart-table"><table><thead><tr><th>{head}</th>{series.map((s) => <th key={s.key}>{s.label}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}><td>{r.name}</td>{series.map((s) => <td key={s.key}>{show(r[s.key], unit)}</td>)}</tr>)}</tbody></table></div>;
  } else if (kind === 'donut') {
    const s = series[0];
    const total = rows.reduce((n, r) => n + (r[s.key] || 0), 0);
    body = <ResponsiveContainer width="100%" height={270}><PieChart><Pie data={rows} dataKey={s.key} nameKey="name" innerRadius="55%" outerRadius="82%" stroke="#fff" strokeWidth={2} isAnimationActive={false}>{rows.map((r, i) => <Cell key={r.name} fill={r.color || SLOT[i]} />)}</Pie>{tip}
      <Legend itemSorter={null} wrapperStyle={{ fontSize: 12.5 }} formatter={(v) => <span style={{ color: '#334155' }}>{cut(v, 34)}: {show(rows.find((r) => r.name === v)?.[s.key], unit)} ({Math.round(((rows.find((r) => r.name === v)?.[s.key] || 0) / total) * 100)}%)</span>} /></PieChart></ResponsiveContainer>;
  } else if (kind === 'bars') {
    body = <ResponsiveContainer width="100%" height={height}><BarChart data={rows} layout={lay ? 'vertical' : 'horizontal'} margin={margin} barGap={2}>{grid}
      {lay ? <XAxis type="number" tick={TICK} axisLine={false} tickLine={false} domain={[0, max || 'auto']} allowDecimals={false} /> : x}{lay ? <YAxis type="category" dataKey="name" width={170} tick={TICK} axisLine={{ stroke: '#c3d1e0' }} tickLine={false} tickFormatter={(v) => cut(v, 26)} interval={0} /> : y}{tip}{legend}
      {series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={color(s, i)} maxBarSize={26} stackId={stacked ? 'a' : undefined} stroke={stacked ? '#fff' : undefined} strokeWidth={stacked ? 1 : 0} radius={stacked ? 0 : lay ? [0, 4, 4, 0] : [4, 4, 0, 0]} isAnimationActive={false}>{series.length === 1 && rows.some((r) => r.color) ? rows.map((r) => <Cell key={r.name} fill={r.color || color(s, i)} />) : null}</Bar>)}</BarChart></ResponsiveContainer>;
  } else {
    const C = kind === 'lines' ? LineChart : AreaChart;
    const dot = rows.length <= 31 ? { r: 3.5 } : false;
    body = <ResponsiveContainer width="100%" height={270}><C data={rows} margin={margin}>{grid}{x}{y}{tip}{legend}
      {today && <ReferenceLine x={today} stroke="#334155" strokeWidth={1.5} label={{ value: 'Today', position: 'insideTopLeft', fill: '#334155', fontSize: 12 }} />}
      {series.map((s, i) => (kind === 'lines' ? <Line key={s.key} dataKey={s.key} name={s.label} stroke={color(s, i)} strokeWidth={2} dot={dot} activeDot={{ r: 5 }} strokeDasharray={s.dash} isAnimationActive={false} />
        : <Area key={s.key} dataKey={s.key} name={s.label} stroke={color(s, i)} fill={color(s, i)} fillOpacity={0.16} strokeWidth={2} dot={dot} isAnimationActive={false} />))}</C></ResponsiveContainer>;
  }
  return (
    <section className="hp-card hp-chart" data-chart={title}>
      <div className="hp-chart-head"><h3>{title}</h3>
        <div className="hp-types" role="group" aria-label={`How to show: ${title}`}>{Object.entries(TYPES).filter(([k]) => can(k)).map(([k, [label, Icon]]) => <button type="button" key={k} title={label} aria-label={label} aria-pressed={kind === k} onClick={() => setType(k)}><Icon /></button>)}
          <Button type="text" size="small" icon={<DownloadOutlined />} aria-label={`Download the numbers: ${title}`} title="Download the numbers (CSV)" disabled={!rows.length} onClick={() => toCsv(title, rows, series, head)} /></div></div>
      {note && <p className="hp-dim">{note}</p>}{children}{body}
    </section>
  );
}
