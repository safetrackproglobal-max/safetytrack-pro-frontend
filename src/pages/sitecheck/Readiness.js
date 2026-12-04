// Inspection readiness: a score from the open site-check issues (rule shown on screen), what to fix first, places with
// the most problems, repeat problems (-> root-cause CAPA) and the pre-inspection PDF.
import React, { useCallback, useEffect, useState } from 'react';
import { Button, Empty, Select, Spin, Tag, message } from 'antd';
import { FilePdfOutlined, ReloadOutlined, WarningOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { AuthImage, RISK, err, siteApi } from './siteApi';

const STATE = { ready: ['Ready for inspection', 'ok'], nearly: ['Nearly ready', 'mid'], not_ready: ['Not ready', 'bad'] };

export default function Readiness({ onOpen }) {
  const [loc, setLoc] = useState('');
  const [d, setD] = useState(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const load = useCallback(() => { setD(null); siteApi.readiness(loc).then(setD).catch((e) => { message.error(err(e)); setD({ error: true }); }); }, [loc]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div className="sc-load"><Spin /></div>;
  if (d.error) return <Empty description="Readiness could not be loaded" />;
  const c = d.counts;
  const [word, tone] = STATE[d.state];
  const pdf = async () => { setPdfBusy(true); try { await siteApi.readinessPdf(loc); } catch (e) { message.error(err(e)); } finally { setPdfBusy(false); } };
  return (
    <div className="sc-wrap">
      <div className="sc-bar">
        <Select value={loc} onChange={setLoc} style={{ minWidth: 220 }} aria-label="Location"
          options={[{ value: '', label: 'All locations' }, ...(d.locations || []).map((l) => ({ value: l, label: l }))]} />
        <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
        <Button type="primary" icon={<FilePdfOutlined />} loading={pdfBusy} onClick={pdf}>Pre-inspection report (PDF)</Button>
      </div>
      <div className="sc-top">
        <div className={`sc-score ${tone}`}>
          <div className="num">{d.score}<small>/100</small></div>
          <div className="word">{word}</div>
          <div className="rule">100 minus 25 per critical, 12 per high, 5 per medium, 2 per low open issue; 5 more per overdue fix. Ready = 85+ with nothing critical or high open.</div>
        </div>
        <div className="sc-tiles">
          {[['Critical', c.critical, 'crit'], ['High', c.high, 'high'], ['Medium', c.medium, ''], ['Low', c.low, ''], ['Overdue fixes', c.overdue, 'crit'],
            ['No owner yet', c.no_owner, 'high'], ['Often cited by inspectors', c.often_cited, 'purple'], ['Fixed in 30 days', c.fixed_30d, 'ok'], ['To confirm', c.to_confirm, '']]
            .map(([l, n, k]) => <div key={l} className={`sc-tile ${k}`}><b>{n}</b><span>{l}</span></div>)}
        </div>
      </div>
      <h2 className="sc-h2">Fix first</h2>
      {d.fix_first.length ? (
        <ol className="sc-first">{d.fix_first.map((x) => (
          <li key={x.id}>
            <button type="button" onClick={() => onOpen(x.id)} className="sc-firstbtn">
              <AuthImage path={`/safety-vision/issues/${x.id}/before`} alt={x.title} className="sc-thumb sm" />
              <span className="t"><strong>{x.title}{x.count > 1 ? ` (${x.count})` : ''}</strong><span>{x.location || 'No location'} · {x.age_days} day(s) open{x.action ? ` · ${x.action.owner}, due ${x.action.due}` : ' · no owner'}</span></span>
              <span className="tags"><Tag color={RISK[x.risk]}>{x.risk}</Tag>{x.often_cited && <Tag color="purple">often cited</Tag>}{x.action?.overdue && <Tag color="red"><WarningOutlined /> overdue</Tag>}</span>
            </button>
          </li>))}</ol>
      ) : <Empty description="Nothing open. Keep checking: a site changes every day." />}
      <div className="sc-cols">
        <div>
          <h2 className="sc-h2">By location</h2>
          {d.by_location.length ? (
            <table className="sc-table"><thead><tr><th>Location</th><th>Open</th><th>Critical</th><th>High</th><th>Overdue</th></tr></thead>
              <tbody>{d.by_location.map((x) => <tr key={x.location}><td>{x.location}</td><td>{x.open}</td><td className={x.critical ? 'crit' : ''}>{x.critical}</td><td>{x.high}</td><td className={x.overdue ? 'crit' : ''}>{x.overdue}</td></tr>)}</tbody></table>
          ) : <p className="sc-hint">No open issues.</p>}
        </div>
        <div>
          <h2 className="sc-h2">Repeat problems</h2>
          {d.repeats.length ? (
            <ul className="sc-rep">{d.repeats.map((g) => <li key={g.key}><strong>{g.title}</strong> at {g.location}: {g.count} times in 90 days</li>)}</ul>
          ) : <p className="sc-hint">None: no problem found 3 times at the same place in 90 days.</p>}
          {d.repeats.length > 0 && <p className="sc-hint">A repeat means the cause was not removed. <Link to="/capa?tab=repeats">Raise a root-cause CAPA</Link>.</p>}
        </div>
      </div>
      <p className="sc-hint">A camera only sees what was photographed. It cannot check permits, training, gas levels or hidden faults: walk the site with a competent person before the inspection.</p>
    </div>
  );
}
