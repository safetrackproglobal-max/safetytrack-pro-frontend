// Links between activities: the expected end date, what pushes it, the bars, and the editor for "starts after".
import React, { useState } from 'react';
import { Alert, Button, Checkbox, InputNumber, Pagination, Select, Tag } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { plannerService } from '../../services/plannerService';
import { count, nice, short } from './planUtil';

const WORDS = { FS: 'After the end of', SS: 'After the start of', FF: 'Ends after the end of' };

/** Rows of an activity's links: which activity, what kind, waiting time, hard stop. value: [{id, type, lag, must}] */
export function AfterEditor({ value, onChange, options }) {
  const rows = value || [];
  const set = (i, v) => onChange(rows.map((r, n) => (n === i ? { ...r, ...v } : r)));
  const free = options.filter((o) => !rows.some((r) => r.id === o.value));
  return (
    <div data-testid="planner-after">
      {rows.map((r, i) => (
        <div key={r.id ?? `new${i}`} className="hp-after"><Select value={r.type} onChange={(type) => set(i, { type })} aria-label="Kind of link" options={Object.entries(WORDS).map(([v, label]) => ({ value: v, label }))} />
          <Select value={r.id} showSearch optionFilterProp="label" placeholder="Choose the activity" aria-label="Activity it waits for" onChange={(id) => set(i, { id })} options={[...options.filter((o) => o.value === r.id), ...free]} />
          <InputNumber min={-60} max={365} precision={0} value={r.lag} onChange={(lag) => set(i, { lag: lag ?? 0 })} addonAfter="days later" aria-label="Working days later" />
          <Checkbox checked={r.must} onChange={(e) => set(i, { must: e.target.checked })}>Hard stop</Checkbox>
          <Button type="text" size="small" icon={<DeleteOutlined />} aria-label="Remove this link" onClick={() => onChange(rows.filter((_, n) => n !== i))} /></div>))}
      <Button size="small" icon={<PlusOutlined />} disabled={!free.length || rows.length >= 30 || rows.some((r) => !r.id)} onClick={() => onChange([...rows, { id: undefined, type: 'FS', lag: 0, must: false }])}>{rows.length ? 'Another one' : 'Choose an activity'}</Button>
      {rows.length > 0 && <p className="hp-dim">Hard stop: progress is refused until that work is ready, for example a gas test before welding. Without it you only get a warning.</p>}
    </div>
  );
}

export function ForecastCard({ s, locked, save, setAsk, pid }) {
  const f = s.forecast;
  if (!f?.end) return null;
  const move = () => setAsk({ title: 'Move the later work to its expected dates', ok: 'Move it', text: `The end of the last activity becomes ${nice(f.end)}. Work that has begun keeps its start.`, warn: 'This records a new baseline. The original baseline is preserved in Versions & audit.',
    fields: [{ name: 'reason', label: 'Why does the work move?', rows: 2 }], run: (v) => save(() => plannerService.schedule(pid, { do: 'move', reason: v.reason, end: f.end }), 'Moved. A new baseline is recorded.') });
  const moving = s.activities.filter((a) => !a.cancelled && a.expected && a.percent < 100 && (a.expected.end !== a.end || a.expected.start !== a.start)).length;
  return (
    <section className={`hp-card hp-forecast${f.slip ? ' hp-late' : ''}`} data-testid="planner-forecast">
      <div><small>Expected end</small><b>{nice(f.end)}</b><span>{f.slip ? `${count(f.slip, 'working day')} after the planned ${nice(f.planned_end)}` : 'as planned'}</span></div>
      <div>{f.pushers.length > 0 && <><small>What pushes the end date</small><ul className="hp-ul">{f.pushers.map((x) => <li key={x.id}>{x.title}: {count(x.days, 'working day')}</li>)}</ul></>}
        {!f.pushers.length && <p className="hp-dim">{f.links && f.slip ? 'The late work alone does not move the end date. The planned dates leave too little time for the links between the activities.' : f.links ? 'No delay reaches the last activity now.' : 'The activities are not linked yet, so a delay in one does not move the next. Link them to see what a delay really does.'}</p>}
        <p className="hp-dim">Worked out from the links and the percent done. Blocked work is expected to go on today, so solve it first.</p></div>
      {!locked && <div className="hp-forecast-do">{moving > 0 && <Button onClick={move}>Move the later work ({moving})</Button>}<Button onClick={() => save(() => plannerService.schedule(pid, { do: 'link_order' }), 'Linked in the order of the plan')}>Link in the order of the plan</Button></div>}
    </section>
  );
}

const SIZE = 30;
/** Planned dates (bar), progress (dark part), expected dates (outline) and today. Red: no spare time. */
export function ScheduleBars({ s, rows, onEdit, locked }) {
  const [page, setPage] = useState(1);
  const list = rows.filter((a) => !a.cancelled).sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  if (!list.length) return <p className="hp-dim">Nothing to show.</p>;
  const from = dayjs(list.reduce((m, a) => (a.start < m ? a.start : m), s.today)).subtract(1, 'day');
  const to = dayjs(list.reduce((m, a) => { const e = a.expected?.end > a.end ? a.expected.end : a.end; return e > m ? e : m; }, s.today)).add(1, 'day');
  const days = Math.max(1, to.diff(from, 'day'));
  const at = (d) => (dayjs(d).diff(from, 'day') / days) * 100;
  const span = (a, b) => ({ insetInlineStart: `${at(a)}%`, width: `${Math.max(0.6, at(dayjs(b).add(1, 'day')) - at(a))}%` });
  const months = []; for (let m = from.startOf('month').add(1, 'month'); m.isBefore(to); m = m.add(days > 700 ? 3 : 1, 'month')) months.push(m);
  const titles = Object.fromEntries(s.activities.map((a) => [a.id, a.title]));
  const now = Math.min(page, Math.ceil(list.length / SIZE));
  return (
    <div className="hp-bars" data-testid="planner-bars">
      <div className="hp-bars-in">
        <div className="hp-bars-row hp-bars-axis"><span /><div>{months.map((m) => <em key={m.format()} style={{ insetInlineStart: `${at(m)}%` }}>{m.format(m.month() === 0 || days > 330 ? 'MMM YY' : 'MMM')}</em>)}</div></div>
        {list.slice((now - 1) * SIZE, now * SIZE).map((a) => { const x = a.expected || {}; const late = x.shift > 0; const tip = `${a.title}: ${short(a.start)} to ${short(a.end)}, ${a.percent}% done${late ? `. Expected end ${short(x.end)}, ${count(x.shift, 'working day')} later${x.by ? `, because of "${titles[x.by]}"` : ''}` : ''}${x.spare > 0 ? `. ${count(x.spare, 'spare working day')}` : ''}`;
          return <div key={a.id} className="hp-bars-row"><button type="button" className="hp-linkish" disabled={locked} onClick={() => onEdit(a)} title={a.title}>{a.title}</button>
            <div title={tip} role="img" aria-label={tip}>{late && <s style={span(x.start, x.end)} />}<i className={a.percent >= 100 ? 'hp-b-done' : x.critical ? 'hp-b-crit' : ''} style={span(a.start, a.end)}><u style={{ width: `${a.percent}%` }} /></i><b style={{ insetInlineStart: `${at(s.today)}%` }} /></div></div>; })}
      </div>
      <p className="hp-dim hp-bars-key"><i /> Planned, dark part is done <i className="hp-b-crit" /> No spare time: a delay here moves the end date <i className="hp-b-done" /> Finished <s /> Expected dates when later than planned <b /> Today</p>
      {list.length > SIZE && <Pagination size="small" current={now} pageSize={SIZE} total={list.length} onChange={setPage} showSizeChanger={false} />}
    </div>
  );
}

const LEVEL = { 3: ['red', 'Can kill'], 2: ['orange', 'Can injure badly'], 1: ['gold', 'Harms health or the work'] };
/** One card for each area instead of one line for each pair, the most dangerous first. */
export function ClashAreas({ s, locked, save, pid, setAsk }) {
  const areas = s.clashes?.areas || [];
  if (!areas.length) return null;
  const at = Object.fromEntries(s.activities.map((a) => [a.id, a]));
  const apart = (x) => {
    const [first, next] = [at[x.a], at[x.b]].sort((a, b) => (b.percent > 0) - (a.percent > 0) || a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
    if (!first || !next) return;
    setAsk({ title: 'Do one after the other', ok: 'Link them', text: `"${next.title}" will start after the end of "${first.title}". Then press "Move the later work" under All activities to give it the new dates.`, fields: [],
      run: () => save(() => plannerService.saveActivity(pid, next.id, { after: [...(next.after || []).filter((v) => v.id !== first.id), { id: first.id, type: 'FS', lag: 0, must: false }] }), 'Linked') });
  };
  return (
    <section data-testid="planner-clashes"><h3>Work that must not run side by side: {count(areas.length, 'area')}</h3>
      {areas.map((a) => { const [c, l] = LEVEL[a.level]; return (
        <article key={a.area} className={`hp-card hp-clash hp-clash-${a.level}`}><div className="hp-sec-head"><h4>{a.area}: {count(a.jobs.length, 'job')}, {short(a.first)} to {short(a.last)}</h4><Tag color={c}>{l}</Tag></div>
          {a.reasons.map((r, i) => <details key={r.why} open={i === 0}><summary><b>{r.why}</b> <span className="hp-dim">{count(r.pairs.length, 'pair')}</span></summary>
            {r.pairs.map((x) => { const begun = at[x.a]?.percent > 0 && at[x.b]?.percent > 0; return <div key={`${x.a}-${x.b}`} className="hp-rec"><div>{x.titles[0]} <span className="hp-dim">with</span> {x.titles[1]}<small>{x.first === x.last ? short(x.first) : `${short(x.first)} to ${short(x.last)}`}</small></div>
              {!locked && !begun && <Button size="small" onClick={() => apart(x)} aria-label={`Do one after the other: ${x.titles.join(' and ')}`}>One after the other</Button>}</div>; })}</details>)}</article>); })}
      <Alert type="info" className="hp-notice" message="Keep them apart in time or place, or agree in writing how both can work safely. The planner compares words in the activity and permit names, so it can miss a clash." />
    </section>
  );
}
