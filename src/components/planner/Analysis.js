// Charts about one project: the plan, the documents section by section, and what happened on site since the start.
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Empty, Select } from 'antd';
import dayjs from 'dayjs';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import ChartBox, { SLOT, TYPES } from './ChartBox';
import { curveRows, isStopped, live } from './planUtil';

const level = (n) => (n >= 15 ? 'High' : n >= 8 ? 'Medium' : 'Low');
const before = (h) => h.likelihood * h.severity;
const after = (h) => h.likelihood_after * h.severity_after;
const PREP = { documents: 'Documents', permits: 'Permits', training: 'Training', subcontractors: 'Subcontractors', welfare: 'Welfare' };

function Matrix({ hazards }) {
  const [when, setWhen] = useState('before');
  const [cell, setCell] = useState(null);
  const at = (l, s) => hazards.filter((h) => (when === 'before' ? h.likelihood === l && h.severity === s : h.likelihood_after === l && h.severity_after === s));
  const picked = cell ? at(...cell) : [];
  return (
    <section className="hp-card" data-chart="Risk matrix">
      <div className="hp-chart-head"><h3>Risk matrix</h3><div className="hp-pick" role="group" aria-label="Before or after controls" style={{ marginBottom: 0 }}>{[['before', 'Before controls'], ['after', 'After controls']].map(([k, label]) => <button type="button" key={k} aria-pressed={when === k} onClick={() => { setWhen(k); setCell(null); }}>{label}</button>)}</div></div>
      <p className="hp-dim">How many hazards sit in each box. Choose a number to see them.</p>
      <div className="hp-matrix-wrap"><table className="hp-matrix"><thead><tr><th>Likelihood</th>{[1, 2, 3, 4, 5].map((s) => <th key={s}>Severity {s}</th>)}</tr></thead>
        <tbody>{[5, 4, 3, 2, 1].map((l) => <tr key={l}><th>{l}</th>{[1, 2, 3, 4, 5].map((s) => { const n = at(l, s).length; return <td key={s} className={`hp-l-${level(l * s).toLowerCase()}`}>{n > 0 ? <button type="button" aria-pressed={cell?.[0] === l && cell?.[1] === s} aria-label={`${n} hazards, likelihood ${l}, severity ${s}, ${level(l * s)}`} onClick={() => setCell([l, s])}>{n}</button> : <span>{level(l * s)}</span>}</td>; })}</tr>)}</tbody></table></div>
      {picked.length > 0 && <ul className="hp-ul">{picked.map((h) => <li key={h.id}><b>{h.activity}</b>: {h.hazard}</li>)}</ul>}
    </section>
  );
}

export default function Analysis({ p, site, openDoc }) {
  const [docs, setDocs] = useState([]);
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [all, setAll] = useState(null);
  const [one, setOne] = useState(null);
  const [span, setSpan] = useState(30);
  const stamp = p.documents.map((d) => `${d.id}:${d.version}:${d.reviewed_by || ''}`).join();
  useEffect(() => { let on = true; plannerService.analysis(p.id).then((r) => { if (on) { setDocs(r?.documents || []); setRes(r?.resources || null); setErr(''); } }).catch((e) => on && setErr(errorText(e))); return () => { on = false; }; }, [p.id, stamp, site]);
  const plan = p.plan;
  const c = useMemo(() => {
    if (!plan) return null;
    const hz = plan.hazards || [];
    const names = [...plan.phases.map((x) => x.name), ...new Set(hz.map((h) => h.phase))].filter((n, i, a) => a.indexOf(n) === i);
    const top = (rows, f) => Math.max(...rows.map(f));
    const totals = Object.fromEntries((p.ppe_totals?.rows || []).map((r) => [r.id, r]));
    const ppe = plan.ppe.map((r) => ({ name: r.item, pieces: totals[r.id]?.total || 0, cost: totals[r.id]?.cost ?? null })).sort((a, b) => b.pieces - a.pieces);
    const fold = (rows, key) => { const s = [...rows].sort((a, b) => b[key] - a[key]); return s.length <= 12 ? s : [...s.slice(0, 11), { name: `${s.length - 11} other items`, [key]: s.slice(11).reduce((n, r) => n + (r[key] || 0), 0) }]; };
    return {
      risk: names.map((n) => ({ n, rows: hz.filter((h) => h.phase === n) })).filter((x) => x.rows.length).map((x) => ({ name: x.n, before: top(x.rows, before), after: top(x.rows, after) })),
      levels: ['High', 'Medium', 'Low'].map((l) => ({ name: l, before: hz.filter((h) => level(before(h)) === l).length, after: hz.filter((h) => level(after(h)) === l).length })),
      ppe: fold(ppe, 'pieces'), cost: fold(ppe.filter((r) => r.cost !== null), 'cost'),
      prep: Object.entries(PREP).map(([k, name]) => { const rows = plan[k] || []; const titles = new Set(p.documents.filter((d) => d.reviewed_by).map((d) => d.title.toLowerCase())); const done = rows.filter((r) => p.progress[r.id] || (k === 'documents' && titles.has((r.title || '').toLowerCase()))).length; return { name, done, open: rows.length - done }; }).filter((r) => r.done + r.open > 0),
    };
  }, [plan, p.documents, p.progress, p.ppe_totals]);
  const running = !!site?.started_on;
  const w = useMemo(() => {
    if (!running) return null;
    const fmt = (d) => dayjs(d).format('D MMM');
    const from = span ? dayjs(site.today).subtract(span - 1, 'day').format('YYYY-MM-DD') : '0000';
    const days = [...site.days].filter((d) => d.day >= from && d.day <= site.today).reverse();
    const logged = days.filter((d) => d.logged);
    const state = (a) => (a.percent >= 100 ? 'Done' : isStopped(a, site.today) ? 'Blocked' : a.end < site.today ? 'Late' : a.percent > 0 ? 'In progress' : 'Not started');
    const acts = live(site); const phases = [...new Set(acts.map((a) => a.phase))];
    return {
      curve: curveRows(site),
      phases: phases.map((n) => { const a = acts.filter((x) => x.phase === n); return { name: n, done: Math.round(a.reduce((s, x) => s + x.percent, 0) / a.length) }; }),
      states: [['Done', '#008a17'], ['In progress', '#257de0'], ['Not started', '#94a3b8'], ['Late', '#f2a600'], ['Blocked', '#ec4647']].map(([name, color]) => ({ name, color, n: acts.filter((a) => state(a) === name).length })).filter((r) => r.n),
      workers: logged.map((d) => ({ name: fmt(d.day), v: d.workers })), hours: logged.map((d) => ({ name: fmt(d.day), v: d.hours })),
      counts: site.counts.map((k) => { const v = logged.map((d) => d[k.key]).filter((x) => x !== null && x !== undefined); return { name: v.length ? k.label : `${k.label} (not recorded)`, n: v.length ? v.reduce((a, b) => a + b, 0) : null }; }),
      talks: days.filter((d) => d.talk?.given).map((d) => ({ name: fmt(d.day), people: d.talk.people })),
      gaps: logged.length,
    };
  }, [running, site, span]);
  if (!plan && !docs.length) return <Empty description="Make the plan or write a document first. The charts are drawn from them." />;
  const doc = docs.find((d) => d.id === one) || docs[0];
  return (
    <div data-testid="planner-analysis">
      {err && <Alert type="error" showIcon message={err} style={{ marginBottom: 12 }} />}
      <div className="hp-an-bar"><span>Show every chart as</span><div className="hp-pick" role="group" aria-label="Show every chart as" style={{ marginBottom: 0 }}>{Object.entries(TYPES).map(([k, [label, Icon]]) => <button type="button" key={k} aria-pressed={all === k} onClick={() => setAll(all === k ? null : k)}><Icon /> {label}</button>)}</div>
        <small className="hp-dim">Each chart can also be changed on its own. Donut works for one measure with up to six parts.</small></div>
      {w && (
        <>
          <h3 className="hp-an-h">On site</h3>
          <div className="hp-charts">
            <ChartBox all={all} title="Planned and actual progress" head="Date" unit="%" start="lines" max={100} rows={w.curve.rows} today={w.curve.today} series={w.curve.series} note="Actual is what your team recorded, up to today." />
            <ChartBox all={all} title="State of the activities" head="State" start="donut" rows={w.states} series={[{ key: 'n', label: 'Activities' }]} />
            <ChartBox all={all} title="Progress by phase" head="Phase" unit="%" long max={100} rows={w.phases} series={[{ key: 'done', label: 'Done' }]} />
          </div>
          <div className="hp-an-bar"><label htmlFor="hp-span">Daily log, period</label><Select id="hp-span" value={span} onChange={setSpan} style={{ width: 170 }} options={[[7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days'], [0, 'Since the start']].map(([value, label]) => ({ value, label }))} /><small className="hp-dim">{w.gaps} day{w.gaps === 1 ? '' : 's'} logged in this period. Days without a log are left out, they are not counted as zero.</small></div>
          <div className="hp-charts">
            <ChartBox all={all} title="Workers on site" head="Day" rows={w.workers} series={[{ key: 'v', label: 'Workers' }]} />
            <ChartBox all={all} title="Hours worked" head="Day" rows={w.hours} series={[{ key: 'v', label: 'Hours' }]} />
            <ChartBox all={all} title="Checks and events" head="Type" long rows={w.counts} series={[{ key: 'n', label: 'Number' }]} />
            <ChartBox all={all} title="People at the toolbox talks" head="Day" rows={w.talks} series={[{ key: 'people', label: 'People' }]} note="Talks with attendance recorded." />
          </div>
        </>
      )}
      {res?.weeks?.length > 0 && (
        <>
          <h3 className="hp-an-h">People, equipment and PPE by week</h3>
          {res.missing > 0 && <p className="hp-dim">{res.missing} activit{res.missing === 1 ? 'y has' : 'ies have'} no number of people yet, so the peaks can be higher. Add it in the activity.</p>}
          <div className="hp-charts">
            <ChartBox all={all} title="People needed in each week" head="Week" rows={res.weeks.map((x) => ({ name: `W${x.week}, ${dayjs(x.first).format('D MMM')}`, people: x.people, supervisors: x.supervisors }))} series={[{ key: 'people', label: 'People' }, { key: 'supervisors', label: 'Supervisors' }]} note={`Busiest day of each week. Peak: ${Math.max(...res.weeks.map((x) => x.people))} people.`} />
            <ChartBox all={all} title="PPE to hand out in each week" head="Week" unit=" pcs" rows={res.weeks.map((x) => ({ name: `W${x.week}, ${dayjs(x.first).format('D MMM')}`, ppe: x.ppe }))} series={[{ key: 'ppe', label: 'Pieces', color: SLOT[2] }]} note="First issue in week 1, then each replacement." />
          </div>
          <section className="hp-card" data-testid="planner-resources"><h3>By phase</h3><div className="hp-md hp-md-table"><table><thead><tr><th>Phase</th><th>People at the peak</th><th>Supervisors</th><th>Equipment</th></tr></thead><tbody>{res.phases.map((x) => <tr key={x.phase}><td>{x.phase}</td><td>{x.people || 'Not set'}</td><td>{x.supervisors || 'Not set'}</td><td>{x.equipment.join(', ') || 'Not set'}</td></tr>)}</tbody></table></div></section>
        </>
      )}
      {c && (
        <>
          <h3 className="hp-an-h">The plan</h3>
          <div className="hp-charts">
            <ChartBox all={all} title="Highest risk score in each phase" head="Phase" long max={25} rows={c.risk} series={[{ key: 'before', label: 'Before controls', color: SLOT[1] }, { key: 'after', label: 'After controls', color: SLOT[0] }]} note="Likelihood x severity. 15 and above is high, 8 to 14 is medium." />
            <Matrix hazards={plan.hazards} />
            <ChartBox all={all} title="Hazards by risk level" head="Level" rows={c.levels} series={[{ key: 'before', label: 'Before controls', color: SLOT[1] }, { key: 'after', label: 'After controls', color: SLOT[0] }]} />
            <ChartBox all={all} title="Preparations done and open" head="Part" long stacked rows={c.prep} series={[{ key: 'done', label: 'Done', color: SLOT[0] }, { key: 'open', label: 'Open', color: '#94a3b8' }]} />
            <ChartBox all={all} title="PPE to buy" head="Item" long unit=" pcs" rows={c.ppe} series={[{ key: 'pieces', label: 'Pieces' }]} />
            {c.cost.length > 0 && <ChartBox all={all} title="PPE budget at your prices" head="Item" long unit={p.currency ? ` ${p.currency}` : ''} rows={c.cost} series={[{ key: 'cost', label: 'Cost' }]} />}
          </div>
        </>
      )}
      {doc && (
        <>
          <h3 className="hp-an-h">The documents</h3>
          <div className="hp-charts">
            <ChartBox all={all} title="Length of each document" head="Document" long unit=" words" rows={docs.map((d) => ({ name: d.title, words: d.words }))} series={[{ key: 'words', label: 'Words' }]} />
            <ChartBox all={all} title="Points still to confirm" head="Document" long rows={docs.map((d) => ({ name: d.title, open: d.open }))} series={[{ key: 'open', label: 'Open points', color: SLOT[1] }]} note="Every [To confirm] mark in the text. Fill them in before you approve the document." />
          </div>
          <div className="hp-an-bar"><label htmlFor="hp-one">Look inside</label><Select id="hp-one" value={doc.id} onChange={setOne} style={{ width: 380, maxWidth: '100%' }} options={docs.map((d) => ({ value: d.id, label: d.title }))} /><button type="button" className="hp-linkish" onClick={() => openDoc(doc.id)}>Open this document</button></div>
          <div className="hp-charts">
            <ChartBox key={`w${doc.id}`} all={all} title="Words in each section" head="Section" long unit=" words" rows={doc.sections.map((s) => ({ name: s.title, words: s.words }))} series={[{ key: 'words', label: 'Words' }]} />
            <ChartBox key={`o${doc.id}`} all={all} title="Points to confirm in each section" head="Section" long rows={doc.sections.filter((s) => s.open).map((s) => ({ name: s.title, open: s.open }))} series={[{ key: 'open', label: 'Open points', color: SLOT[1] }]} />
          </div>
        </>
      )}
    </div>
  );
}
