// Versions & audit: who changed what, when and why. The lines are chained with fingerprints, so a changed line shows.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Dropdown, Select, Skeleton, Table, Tag, message } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { plannerDownload, plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import Reason from './Reason';
import { when } from './planUtil';

const short = (h) => (h ? <code title={h}>{h.slice(0, 12)}</code> : '');

export default function AuditTab({ p, meta, onProject, locked }) {
  const [d, setD] = useState(null); const [err, setErr] = useState(''); const [only, setOnly] = useState(null); const [ask, setAsk] = useState(null); const [more, setMore] = useState(false);
  const load = useCallback(async () => { try { const r = await plannerService.audit(p.id); setD({ rows: [], versions: [], baselines: [], ...r }); setErr(''); } catch (e) { setErr(errorText(e)); } }, [p.id]);
  useEffect(() => { load(); }, [load, p.updated_at, p.plan_version]);
  const next = async () => { setMore(true); try { const r = await plannerService.audit(p.id, d.rows[d.rows.length - 1].id); setD({ ...d, rows: [...d.rows, ...r.rows], more: r.more }); } catch (e) { message.error(errorText(e)); } setMore(false); };
  const down = (path, name) => plannerDownload(path, name).catch((e) => message.error(e.message));
  if (err) return <Alert type="error" showIcon message={err} />;
  if (!d) return <Skeleton active />;
  const kinds = [...new Set(d.rows.map((r) => r.action))].sort();
  return (
    <div data-testid="planner-audit">
      <div className="hp-kpis"><div><b>{d.version ? `Version ${d.version}` : 'No plan yet'}</b><span>plan now{d.plan_hash ? <>, fingerprint {short(d.plan_hash)}</> : ''}</span></div>
        <div><b>{p.plan_review ? 'Reviewed' : 'Not reviewed'}</b><span>{p.plan_review ? `${p.plan_review.name}, ${p.plan_review.role}, ${when(p.plan_review.at)}` : 'this version'}</span></div>
        <div><b>{d.total}</b><span>recorded changes</span></div><div><b style={{ color: d.chain_ok ? '#006b12' : '#b42318' }}>{d.chain_ok ? 'Chain complete' : 'Chain broken'}</b><span>{d.chain_ok ? 'no recorded line was changed or removed' : 'a recorded line was changed or removed. Contact support.'}</span></div></div>
      {d.versions.length > 0 && <section className="hp-sec"><h3>Plan versions</h3>
        <Table rowKey="version" size="small" dataSource={d.versions} pagination={{ pageSize: 8, hideOnSinglePage: true }} scroll={{ x: 820 }} columns={[
          { title: 'Version', dataIndex: 'version', width: 80 }, { title: 'When', dataIndex: 'at', width: 150, render: when }, { title: 'By', dataIndex: 'by', width: 130 }, { title: 'Change', dataIndex: 'note', width: 260 },
          { title: 'Reviewed by', dataIndex: 'review', width: 170, render: (r) => (r ? `${r.name}, ${r.role}` : 'No') }, { title: 'Fingerprint', dataIndex: 'hash', width: 120, render: short },
          { title: '', width: 190, render: (_, v) => <><Dropdown menu={{ items: Object.entries(meta.formats).map(([key, label]) => ({ key, label })), onClick: ({ key }) => down(`/projects/${p.id}/versions/${v.version}.${key}`, `HSE plan ${p.name} version ${v.version}.${key}`) }}><Button size="small" icon={<DownloadOutlined />} aria-label={`Download version ${v.version}`}>Download</Button></Dropdown>
            {v.version !== d.version && !locked && <Button size="small" type="link" onClick={() => setAsk({ title: `Put version ${v.version} back`, ok: 'Put it back', warn: 'The plan of now stays in the list. The review ends, because the plan changes.', run: async (x) => { try { onProject(await plannerService.restore(p.id, v.version, x.reason)); message.success('Done'); return true; } catch (e) { message.error(errorText(e)); return false; } } })}>Put back</Button>}</> }]} /></section>}
      {d.baselines.length > 0 && <section className="hp-sec"><h3>Baselines of the running project</h3><p className="hp-dim">Baseline 1 is the plan at the start. It is always kept and shown in the progress chart.</p>
        <Table rowKey="no" size="small" dataSource={d.baselines} pagination={false} scroll={{ x: 640 }} columns={[{ title: 'No.', dataIndex: 'no', width: 60 }, { title: 'When', dataIndex: 'at', width: 150, render: when }, { title: 'By', dataIndex: 'by', width: 140 }, { title: 'Reason', dataIndex: 'reason' }, { title: 'Activities', dataIndex: 'activities', width: 90 }]} /></section>}
      <section className="hp-sec"><div className="hp-sec-head"><div><h3>Audit trail</h3><p>Every change with the person, the time and the reason. Times are shown in your time zone.</p></div>
        <div className="hp-daybar"><Select allowClear value={only} onChange={setOnly} placeholder="All kinds" style={{ width: 150 }} aria-label="Kind of change" options={kinds.map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} /><Button icon={<DownloadOutlined />} onClick={() => down(`/projects/${p.id}/audit.xlsx`, `${p.name} audit trail.xlsx`)}>Excel</Button></div></div>
        <Table rowKey="id" size="small" dataSource={d.rows.filter((r) => !only || r.action === only)} pagination={{ pageSize: 25, hideOnSinglePage: true }} scroll={{ x: 900 }} columns={[
          { title: 'When', dataIndex: 'at', width: 150, render: when }, { title: 'Who', width: 150, render: (_, r) => <>{r.by}{r.role && <small className="hp-dim" style={{ display: 'block' }}>{r.role}</small>}</> }, { title: 'Kind', dataIndex: 'action', width: 100, render: (v) => <Tag>{v}</Tag> },
          { title: 'What', dataIndex: 'what', width: 320 }, { title: 'Reason', dataIndex: 'reason', width: 180 }, { title: 'Plan', dataIndex: 'version', width: 60 }, { title: 'Fingerprint', dataIndex: 'hash', width: 110, render: short }]} />
        {d.more && <Button loading={more} onClick={next} style={{ marginTop: 10 }}>Load earlier changes</Button>}</section>
      <Reason ask={ask} onClose={() => setAsk(null)} />
    </div>
  );
}
