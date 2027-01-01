// Safety calculators used in the app (HSE workspace) and on the free public tool pages.
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Col, Input, InputNumber, List, Row, Select, Space, Spin, Statistic, Tag, Typography, message } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { apiGet, apiPost } from '../../services/api';
import { Dilution } from '../../pages/Modules/Industries/chemical/ChemicalLab';
import { riskLevel, noiseDose, oshaTwa, GAS_DEFAULT, gasProblems, niosh, NIOSH_FIX, injuryRates } from '../../tools/safetyCalcs';

const { Text, Paragraph } = Typography;
const err = (e) => (e?.status === 429 ? 'Too many checks from this connection. Wait a few minutes.' : e?.data?.error || e?.message || 'Something went wrong');
const fmt = (x, d = 2) => (x === null || x === undefined || !Number.isFinite(x) ? '-' : x.toFixed(d));

export const RiskCalc = () => {
  const [l, setL] = useState(3);
  const [s, setS] = useState(3);
  const score = l * s;
  const [name, color, action] = riskLevel(score);
  const opts = (labels) => labels.map((t, i) => ({ value: i + 1, label: `${i + 1} - ${t}` }));
  return (
    <div>
      <Row gutter={12}>
        <Col xs={24} sm={12}><Text>Likelihood</Text><Select style={{ width: '100%' }} value={l} onChange={setL} options={opts(['Rare', 'Unlikely', 'Possible', 'Likely', 'Almost certain'])} /></Col>
        <Col xs={24} sm={12}><Text>Severity</Text><Select style={{ width: '100%' }} value={s} onChange={setS} options={opts(['Minor', 'First aid', 'Lost time', 'Major / permanent', 'Fatal'])} /></Col>
      </Row>
      <Alert style={{ marginTop: 12 }} type={score >= 10 ? 'error' : score >= 5 ? 'warning' : 'success'} showIcon
        message={<span>Risk {score} of 25: <Tag color={color}>{name}</Tag></span>} description={action} />
      <Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>5 x 5 matrix, risk = likelihood x severity. Use your company's own matrix if it differs.</Paragraph>
    </div>
  );
};

export const NoiseCalc = () => {
  const [rows, setRows] = useState([{ db: 92, h: 4 }, { db: 85, h: 4 }]);
  const set = (i, k, v) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const valid = rows.filter((r) => Number.isFinite(r.db) && Number.isFinite(r.h) && r.h > 0 && r.db >= 40 && r.db <= 140);
  const hours = valid.reduce((n, r) => n + r.h, 0);
  const osha = noiseDose(valid, 90, 5);
  const nio = noiseDose(valid, 85, 3);
  const twa = oshaTwa(osha);
  return (
    <div>
      {rows.map((r, i) => (
        <Space key={i} wrap style={{ marginBottom: 8 }}>
          <InputNumber aria-label="Level dBA" min={40} max={140} value={r.db} onChange={(v) => set(i, 'db', v)} addonAfter="dBA" />
          <InputNumber aria-label="Hours" min={0.1} max={24} step={0.5} value={r.h} onChange={(v) => set(i, 'h', v)} addonAfter="hours" />
          {rows.length > 1 && <Button type="text" onClick={() => setRows((x) => x.filter((_, j) => j !== i))}>Remove</Button>}
        </Space>
      ))}
      <div><Button size="small" icon={<PlusOutlined />} onClick={() => setRows((x) => [...x, { db: 85, h: 1 }])}>Add period</Button></div>
      {hours > 24 && <Alert type="error" showIcon style={{ marginTop: 8 }} message="More than 24 hours entered." />}
      {valid.length > 0 && hours <= 24 && (
        <Row gutter={12} style={{ marginTop: 12 }}>
          <Col xs={12}><Statistic title="OSHA dose (90 dBA, 5 dB)" value={Math.round(osha)} suffix="%" valueStyle={{ color: osha > 100 ? '#cf1322' : osha >= 50 ? '#d48806' : '#389e0d' }} /></Col>
          <Col xs={12}><Statistic title="NIOSH dose (85 dBA, 3 dB)" value={Math.round(nio)} suffix="%" valueStyle={{ color: nio > 100 ? '#cf1322' : '#389e0d' }} /></Col>
          <Col xs={24}><Paragraph style={{ marginTop: 8 }}>8-hour TWA (OSHA): <b>{twa === null ? '-' : twa.toFixed(1)} dBA</b>. {osha >= 50 ? 'At or above the OSHA action level (50%): hearing conservation programme needed.' : 'Below the OSHA action level.'} {nio > 100 ? 'Above the NIOSH recommended limit: reduce exposure or use hearing protection.' : ''}</Paragraph></Col>
        </Row>
      )}
      <Paragraph type="secondary" style={{ marginBottom: 0 }}>Dose = sum of hours / allowed hours, allowed hours = 8 / 2^((level - criterion) / exchange rate). Use measured levels.</Paragraph>
    </div>
  );
};

export const GasCalc = () => {
  const [v, setV] = useState({ o2: 20.9, lel: 0, h2s: 0, co: 0 });
  const [lim, setLim] = useState(GAS_DEFAULT);
  const bad = gasProblems(v, lim);
  const num = (k, label, unit, obj, setter) => (
    <Col xs={12}><Text>{label}</Text><InputNumber aria-label={label} style={{ width: '100%' }} min={0} max={k.startsWith('o2') ? 100 : 100000} step={0.1} value={obj[k]} onChange={(x) => setter((o) => ({ ...o, [k]: x ?? 0 }))} addonAfter={unit} /></Col>
  );
  return (
    <div>
      <Text strong>Readings</Text>
      <Row gutter={[12, 8]}>{num('o2', 'Oxygen', '%', v, setV)}{num('lel', 'Flammable', '% LEL', v, setV)}{num('h2s', 'H2S', 'ppm', v, setV)}{num('co', 'CO', 'ppm', v, setV)}</Row>
      <Alert style={{ marginTop: 12 }} type={bad.length ? 'error' : 'success'} showIcon message={bad.length ? 'Do not enter' : 'Readings are within the limits below'}
        description={bad.length ? bad.map((b) => <div key={b}>{b}</div>) : 'Keep monitoring while people are inside. Re-test after any break.'} />
      <details style={{ marginTop: 8 }}>
        <summary>Limits used (change them to your permit's limits)</summary>
        <Row gutter={[12, 8]} style={{ marginTop: 8 }}>{num('o2min', 'O2 min', '%', lim, setLim)}{num('o2max', 'O2 max', '%', lim, setLim)}{num('lel', 'LEL max', '%', lim, setLim)}{num('h2s', 'H2S max', 'ppm', lim, setLim)}{num('co', 'CO max', 'ppm', lim, setLim)}</Row>
      </details>
      <Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>Defaults: oxygen 19.5 - 23.5% and flammable gas below 10% LEL (OSHA 1910.146); H2S 5 ppm and CO 25 ppm (ACGIH short-term and 8-hour values). Your permit and local law decide.</Paragraph>
    </div>
  );
};

export const LiftingCalc = () => {
  const [v, setV] = useState({ load: 18, H: 40, V: 30, D: 80, A: 45, F: 2, dur: 8, coupling: 'fair' });
  const r = useMemo(() => niosh(v), [v]);
  const set = (k) => (x) => setV((cur) => ({ ...cur, [k]: x ?? 0 }));
  const worst = Object.entries({ HM: r.HM, VM: r.VM, DM: r.DM, AM: r.AM, FM: r.FM, CM: r.CM }).sort((a, b) => a[1] - b[1]).slice(0, 2).filter(([, m]) => m < 0.95);
  const level = r.LI <= 1 ? ['success', 'Acceptable for nearly all workers'] : r.LI <= 3 ? ['warning', 'Increased risk of back injury: redesign the task'] : ['error', 'High risk: redesign the task now'];
  const N = (k, label, unit, max, step = 1) => <Col xs={12} md={6} key={k}><div style={{ fontSize: 12, color: '#666' }}>{label}</div><InputNumber aria-label={label} value={v[k]} onChange={set(k)} min={0} max={max} step={step} addonAfter={unit} style={{ width: '100%' }} /></Col>;
  return (
    <div>
      <Row gutter={[12, 12]}>
        {N('load', 'Load weight', 'kg', 200)}
        {N('H', 'Hands from ankles, horizontal (H)', 'cm', 100)}
        {N('V', 'Hand height at start (V)', 'cm', 200)}
        {N('D', 'Vertical travel (D)', 'cm', 200)}
        {N('A', 'Twisting angle (A)', '°', 180)}
        {N('F', 'Lifts per minute (F)', '/min', 20, 0.1)}
        <Col xs={12} md={6}><div style={{ fontSize: 12, color: '#666' }}>Work duration</div><Select value={v.dur} onChange={set('dur')} style={{ width: '100%' }} options={[{ value: 1, label: 'Up to 1 h' }, { value: 2, label: '1-2 h' }, { value: 8, label: '2-8 h' }]} /></Col>
        <Col xs={12} md={6}><div style={{ fontSize: 12, color: '#666' }}>Hand-hold (coupling)</div><Select value={v.coupling} onChange={set('coupling')} style={{ width: '100%' }} options={[{ value: 'good', label: 'Good (handles)' }, { value: 'fair', label: 'Fair' }, { value: 'poor', label: 'Poor' }]} /></Col>
      </Row>
      <Alert style={{ marginTop: 16 }} type={level[0]} showIcon message={`Recommended weight limit ${r.RWL.toFixed(1)} kg · Lifting index ${Number.isFinite(r.LI) ? r.LI.toFixed(2) : '∞'} · ${level[1]}`}
        description={<div>
          <div style={{ fontSize: 12 }}>Multipliers: H {r.HM.toFixed(2)} · V {r.VM.toFixed(2)} · D {r.DM.toFixed(2)} · A {r.AM.toFixed(2)} · F {r.FM.toFixed(2)} · C {r.CM.toFixed(2)}</div>
          {r.LI > 1 && worst.length > 0 && <><div style={{ marginTop: 6 }}><b>Fix first:</b></div><ul style={{ margin: 0, paddingLeft: 18 }}>{worst.map(([k]) => <li key={k}>{NIOSH_FIX[k]}</li>)}</ul></>}
        </div>} />
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>RWL = 23 kg × HM × VM × DM × AM × FM × CM (Waters et al., 1994, NIOSH). For two-handed lifts in front of the body; not for one-handed, seated or very fast lifts.</Paragraph>
    </div>
  );
};

export const RatesCalc = () => {
  const [v, setV] = useState({ hours: 400000, recordable: 7, dart: 3, lti: 2, daysLost: 45 });
  const r = injuryRates(v);
  const set = (k) => (x) => setV((c) => ({ ...c, [k]: x ?? 0 }));
  const N = (k, label, max = 1e9) => <Col xs={12} md={8} key={k}><div style={{ fontSize: 12, color: '#666' }}>{label}</div><InputNumber aria-label={label} min={0} max={max} value={v[k]} onChange={set(k)} style={{ width: '100%' }} /></Col>;
  return (
    <div>
      <Row gutter={[12, 12]}>
        {N('hours', 'Hours worked by all employees', 1e11)}
        {N('recordable', 'Recordable cases')}
        {N('dart', 'Days away / restricted / transfer cases')}
        {N('lti', 'Lost-time injuries')}
        {N('daysLost', 'Days lost')}
      </Row>
      {!(v.hours > 0) ? <Alert style={{ marginTop: 12 }} type="info" showIcon message="Enter the hours worked." /> : (
        <Row gutter={[12, 12]} style={{ marginTop: 16 }}>
          <Col xs={12} md={6}><Statistic title="TRIR (per 200,000 h)" value={fmt(r.trir)} /></Col>
          <Col xs={12} md={6}><Statistic title="DART rate (per 200,000 h)" value={fmt(r.dart)} /></Col>
          <Col xs={12} md={6}><Statistic title="LTIFR (per 1,000,000 h)" value={fmt(r.ltifr)} /></Col>
          <Col xs={12} md={6}><Statistic title="Severity rate (days per 200,000 h)" value={fmt(r.severity, 1)} /></Col>
          <Col xs={24}><Text type="secondary">LTIFR per 200,000 h: {fmt(r.ltifr200k)}. Rates are only comparable when the basis and the case definitions match.</Text></Col>
        </Row>
      )}
    </div>
  );
};

// ------------------------------------------------------------------ chemical compatibility (public API)
const ChemEntry = ({ e, groups, onChange, onRemove }) => {
  const [q, setQ] = useState(e.label || '');
  const [opts, setOpts] = useState([]);
  const [busy, setBusy] = useState(false);
  const search = async () => {
    if (q.trim().length < 2) return;
    setBusy(true);
    try { const r = await apiGet(`/public/tools/chem-lookup?q=${encodeURIComponent(q.trim())}`); setOpts(r.data || []); if (!(r.data || []).length) message.info('Not found: choose the reactivity group by hand.'); }
    catch (x) { message.error(err(x)); } finally { setBusy(false); }
  };
  const pick = async (cid) => {
    setBusy(true);
    try {
      const r = (await apiGet(`/public/tools/chem-substance/${cid}`)).data;
      setQ(r.name); setOpts([]);
      onChange({ ...e, label: r.name, groups: r.suggested_groups || [], hazards: r.hazards || [], cas: r.cas, suggested: true });
    } catch (x) { message.error(err(x)); } finally { setBusy(false); }
  };
  return (
    <Card size="small" style={{ borderRadius: 10, marginBottom: 8 }}>
      <Space.Compact style={{ width: '100%' }}>
        <Input value={q} onChange={(x) => { setQ(x.target.value); onChange({ ...e, label: x.target.value }); }} onPressEnter={search} placeholder="Chemical name or CAS number" maxLength={120} />
        <Button onClick={search} loading={busy}>Look up</Button>
        <Button icon={<DeleteOutlined />} onClick={onRemove} aria-label="Remove" />
      </Space.Compact>
      {opts.length > 0 && <List size="small" dataSource={opts} renderItem={(o) => <List.Item style={{ cursor: 'pointer' }} onClick={() => pick(o.cid)}>{o.name} <Text type="secondary">{o.formula}</Text></List.Item>} />}
      <Select mode="multiple" style={{ width: '100%', marginTop: 6 }} placeholder="Reactivity group(s)" value={e.groups} onChange={(g) => onChange({ ...e, groups: g, suggested: false })}
        options={groups.map((g) => ({ value: g.id, label: `${g.id} ${g.name}` }))} optionFilterProp="label" maxTagCount={3} />
      {e.suggested && e.groups.length > 0 && <Text type="secondary" style={{ fontSize: 12 }}>Groups suggested from chemical database data: check them.</Text>}
      {e.hazards?.length > 0 && <div style={{ marginTop: 4 }}>{e.hazards.slice(0, 6).map((h) => <Tag key={h} style={{ marginBottom: 2 }}>{String(h).slice(0, 60)}</Tag>)}</div>}
    </Card>
  );
};

export const CompatibilityTool = () => {
  const [groups, setGroups] = useState([]);
  const [entries, setEntries] = useState([{ key: 1, label: '', groups: [] }, { key: 2, label: '', groups: [] }]);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { apiGet('/public/tools/chem-groups').then((r) => setGroups(r.data || [])).catch((x) => message.error(err(x))); }, []);
  const check = async () => {
    setBusy(true);
    try { setRes((await apiPost('/public/tools/compatibility', { entries: entries.map((x) => ({ label: x.label, groups: x.groups })) })).data); }
    catch (x) { message.error(err(x)); } finally { setBusy(false); }
  };
  const color = (s) => (s >= 3 ? 'red' : s >= 1 ? 'orange' : 'default');
  return (
    <div>
      {entries.map((e, i) => (
        <ChemEntry key={e.key} e={e} groups={groups} onChange={(n) => setEntries((x) => x.map((y, j) => (j === i ? n : y)))}
          onRemove={() => setEntries((x) => (x.length > 2 ? x.filter((_, j) => j !== i) : x))} />
      ))}
      <Space wrap>
        {entries.length < 10 && <Button icon={<PlusOutlined />} onClick={() => setEntries((x) => [...x, { key: Date.now(), label: '', groups: [] }])}>Add chemical</Button>}
        <Button type="primary" onClick={check} loading={busy} disabled={entries.filter((e) => e.groups.length).length < 2}>Check compatibility</Button>
      </Space>
      {res && (
        <div style={{ marginTop: 16 }}>
          {res.pairs.map((p) => (
            <Card key={`${p.a}|${p.b}`} size="small" style={{ borderRadius: 10, marginBottom: 8, borderColor: p.severity >= 3 ? '#cf1322' : undefined }}>
              <Text strong>{p.a} + {p.b}</Text> <Tag color={color(p.severity)}>{p.verdict}</Tag>
              {p.reactions.map((r) => <div key={r.a_group + r.b_group} style={{ fontSize: 13 }}>{r.a_group_name} + {r.b_group_name}: {r.meaning}</div>)}
            </Card>
          ))}
          <Alert type="info" showIcon message={res.caution} />
        </div>
      )}
    </div>
  );
};

// ------------------------------------------------------------------ Seveso III / OSHA PSM (public API)
export const ThresholdTool = () => {
  const [lists, setLists] = useState(null);
  const [lines, setLines] = useState([{ key: 1, name: '', tonnes: null, cats: [], named: undefined, psm: undefined, location: '' }]);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { apiGet('/public/tools/thresholds').then(setLists).catch((x) => message.error(err(x))); }, []);
  const set = (i, k, v) => setLines((x) => x.map((y, j) => (j === i ? { ...y, [k]: v } : y)));
  const check = async () => {
    setBusy(true);
    try { setRes(await apiPost('/public/tools/thresholds', { lines: lines.filter((l) => l.tonnes !== null) })); } catch (x) { message.error(err(x)); } finally { setBusy(false); }
  };
  if (!lists) return <Spin />;
  const tierTag = { upper: ['red', 'Seveso UPPER-tier establishment'], lower: ['orange', 'Seveso LOWER-tier establishment'], none: ['green', 'Below the Seveso thresholds'] };
  return (
    <div>
      {lines.map((l, i) => (
        <Card key={l.key} size="small" style={{ borderRadius: 10, marginBottom: 8 }}>
          <Row gutter={[8, 8]}>
            <Col xs={24} md={8}><Input placeholder="Substance" value={l.name} onChange={(e) => set(i, 'name', e.target.value)} maxLength={80} /></Col>
            <Col xs={12} md={5}><InputNumber aria-label="Tonnes" placeholder="Tonnes" min={0} value={l.tonnes} onChange={(v) => set(i, 'tonnes', v)} style={{ width: '100%' }} addonAfter="t" /></Col>
            <Col xs={12} md={11}><Input placeholder="Location (for OSHA flammables)" value={l.location} onChange={(e) => set(i, 'location', e.target.value)} maxLength={80} /></Col>
            <Col xs={24} md={10}><Select mode="multiple" allowClear placeholder="Seveso Part 1 categories" value={l.cats} onChange={(v) => set(i, 'cats', v)} style={{ width: '100%' }}
              options={lists.seveso_p1.map((c) => ({ value: c.id, label: `${c.id} ${c.name} (${c.lower} / ${c.upper} t)` }))} optionFilterProp="label" maxTagCount={2} /></Col>
            <Col xs={24} md={7}><Select allowClear placeholder="Seveso Part 2 named" value={l.named} onChange={(v) => set(i, 'named', v)} style={{ width: '100%' }} showSearch optionFilterProp="label"
              options={lists.seveso_p2.map((c) => ({ value: c.id, label: `${c.name} (${c.lower} / ${c.upper} t)` }))} /></Col>
            <Col xs={20} md={6}><Select allowClear placeholder="OSHA PSM chemical" value={l.psm} onChange={(v) => set(i, 'psm', v)} style={{ width: '100%' }} showSearch optionFilterProp="label"
              options={lists.psm_list.map((c) => ({ value: c.id, label: `${c.name} (${c.tq_lb} lb)` }))} /></Col>
            <Col xs={4} md={1}><Button icon={<DeleteOutlined />} aria-label="Remove" onClick={() => setLines((x) => (x.length > 1 ? x.filter((_, j) => j !== i) : x))} /></Col>
          </Row>
        </Card>
      ))}
      <Space wrap>
        {lines.length < 30 && <Button icon={<PlusOutlined />} onClick={() => setLines((x) => [...x, { key: Date.now(), name: '', tonnes: null, cats: [], location: '' }])}>Add substance</Button>}
        <Button type="primary" onClick={check} loading={busy}>Check thresholds</Button>
      </Space>
      {res?.data && (
        <div style={{ marginTop: 16 }}>
          <Alert type={res.data.tier === 'none' ? 'success' : res.data.tier === 'upper' ? 'error' : 'warning'} showIcon message={<Tag color={tierTag[res.data.tier][0]}>{tierTag[res.data.tier][1]}</Tag>}
            description={<div>
              {['health', 'physical', 'environment'].map((g) => <div key={g}>Aggregation (note 4), {g}: lower {res.data.sums[g].lower} · upper {res.data.sums[g].upper}{res.data.sums[g].lower >= 1 ? ' (reached)' : ''}</div>)}
              {res.data.single.map((x) => <div key={x.name + x.basis}>{x.name}: {x.tonnes} t on its own reaches {x.basis} ({x.lower} / {x.upper} t)</div>)}
            </div>} />
          {res.data.psm.length > 0 && (
            <Card size="small" style={{ marginTop: 8, borderRadius: 10 }} title="OSHA PSM">
              {res.data.psm.map((h) => <div key={h.key + (h.location || '')}><Tag color={h.over ? 'red' : 'green'}>{h.over ? 'over' : 'below'}</Tag>{h.name}{h.location ? ` at ${h.location}` : ''}: {h.lb} lb of {h.tq_lb} lb ({h.pct}%)</div>)}
            </Card>
          )}
          <Paragraph type="secondary" style={{ marginTop: 8 }}>{res.note}</Paragraph>
        </div>
      )}
    </div>
  );
};

export const TOOL_COMPONENTS = {
  'risk-matrix': RiskCalc, 'noise-dose-calculator': NoiseCalc, 'confined-space-gas-test': GasCalc, 'niosh-lifting-calculator': LiftingCalc,
  'incident-rate-calculator': RatesCalc, 'chemical-compatibility-checker': CompatibilityTool, 'seveso-psm-threshold-checker': ThresholdTool,
  'chemical-dilution-calculator': Dilution,
};
