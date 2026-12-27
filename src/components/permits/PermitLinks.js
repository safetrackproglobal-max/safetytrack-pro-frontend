// Permit context (2026-12-27): linked hazards and records (risk assessment, SDS, lift plan, excavation, equipment),
// suggestions from the company registers, rain level, and what blocks the start.
// API: GET /work-permits/:id/context, GET /work-permits/:id/context/search, PUT /work-permits/:id/links
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Drawer, Empty, Select, Space, Spin, Tag, Typography, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { apiGet, apiPut } from '../../services/api';

const { Text, Paragraph, Title } = Typography;
const KINDS = [
  ['risk_assessment_ids', 'Risk assessments'],
  ['sds_ids', 'Safety data sheets (SDS)'],
  ['lift_plan_ids', 'Lift plans'],
  ['excavation_ids', 'Excavations'],
  ['equipment_ids', 'Equipment'],
];
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';

function KindPicker({ permitId, kind, value, onAdd }) {
  const [opts, setOpts] = useState([]);
  const [busy, setBusy] = useState(false);
  const search = (q) => {
    setBusy(true);
    apiGet(`/work-permits/${permitId}/context/search?kind=${kind}&q=${encodeURIComponent(q || '')}`)
      .then((r) => setOpts((r.data || []).filter((x) => !value.includes(x.id)))).catch(() => setOpts([])).finally(() => setBusy(false));
  };
  return (
    <Select showSearch filterOption={false} placeholder="Search to add…" style={{ width: '100%' }} value={null} size="small"
      onSearch={search} onFocus={() => search('')} notFoundContent={busy ? <Spin size="small" /> : 'Nothing found'}
      onChange={(id) => { const o = opts.find((x) => x.id === id); if (o) onAdd(o); }}
      options={opts.map((o) => ({ value: o.id, label: `${o.label} (${o.state})` }))} aria-label={`Add ${kind}`} />
  );
}

export default function PermitLinks({ permit, open, onClose, onSaved }) {
  const [d, setD] = useState(null);
  const [links, setLinks] = useState(null);
  const [labels, setLabels] = useState({});
  const [saving, setSaving] = useState(false);
  const load = useCallback(() => {
    if (!permit) return;
    setD(null);
    apiGet(`/work-permits/${permit.id}/context`).then((r) => {
      const x = r.data;
      setD(x); setLinks(x.links);
      const lb = {};
      KINDS.forEach(([k]) => (x.items[k] || []).forEach((i) => { lb[`${k}:${i.id}`] = i; }));
      setLabels(lb);
    }).catch((e) => { message.error(err(e)); onClose(); });
  }, [permit, onClose]);
  useEffect(() => { if (open) load(); }, [open, load]);
  const add = (k, item) => { setLinks((L) => ({ ...L, [k]: [...L[k], item.id] })); setLabels((lb) => ({ ...lb, [`${k}:${item.id}`]: item })); };
  const remove = (k, id) => setLinks((L) => ({ ...L, [k]: L[k].filter((x) => x !== id) }));
  const addAll = () => KINDS.forEach(([k]) => (d.suggestions[k] || []).forEach((s) => { if (!links[k].includes(s.id)) add(k, s); }));
  const save = async () => {
    setSaving(true);
    try {
      const r = await apiPut(`/work-permits/${permit.id}/links`, links);
      setD((x) => ({ ...x, ...r.data, links: r.data.links }));
      const lb = { ...labels };
      KINDS.forEach(([k]) => (r.data.items[k] || []).forEach((i) => { lb[`${k}:${i.id}`] = i; }));
      setLabels(lb);
      message.success('Links saved'); onSaved && onSaved();
    } catch (e) { message.error(err(e)); }
    setSaving(false);
  };
  const nSugg = d ? KINDS.reduce((n, [k]) => n + (d.suggestions[k] || []).filter((s) => !links[k].includes(s.id)).length, 0) : 0;
  return (
    <Drawer open={open} onClose={onClose} width={720} title={permit ? `${permit.permit_number}: hazards and linked records` : ''}
      extra={d?.can_edit && <Button type="primary" loading={saving} onClick={save}>Save</Button>} data-testid="permit-links">
      {!d || !links ? <Spin /> : (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Paragraph type="secondary" style={{ marginBottom: 0 }}>Link the records this job depends on. Before work starts, the permit checks them: equipment that is not safe to use, an excavation that is not safe to enter or a lift plan that is not approved stops the start.</Paragraph>
          {d.blockers.map((b) => <Alert key={b} type="error" showIcon message={b} />)}
          {d.warnings.map((w) => <Alert key={w} type="warning" showIcon message={w} />)}
          {d.flood ? <Alert type={d.flood.level === 'high' ? 'error' : d.flood.level === 'medium' ? 'warning' : 'info'} showIcon
            message={`Rain / flood level ${String(d.flood.level).toUpperCase()} at ${d.flood.place} for this permit's dates`}
            description={(d.flood.controls || []).join('; ')} /> : <Text type="secondary" style={{ fontSize: 12 }}>No rain level for this place (add it under Environmental &gt; Rain and flood planning).</Text>}
          <div>
            <Title level={5} style={{ marginBottom: 6 }}>Hazards on this job</Title>
            <Select mode="multiple" style={{ width: '100%' }} disabled={!d.can_edit} value={links.hazards} placeholder="Choose the hazards (excavation, lifting, chemical transfer...)"
              onChange={(v) => setLinks((L) => ({ ...L, hazards: v }))} aria-label="Linked hazards"
              options={d.hazards.map((h) => ({ value: h.key, label: h.label, title: `Needs ${h.needs}` }))} />
          </div>
          {nSugg > 0 && d.can_edit && (
            <Alert type="info" showIcon message={`${nSugg} matching record(s) found in your registers`}
              action={<Button size="small" onClick={addAll}>Add all suggestions</Button>}
              description={<Space wrap size={4}>{KINDS.flatMap(([k]) => (d.suggestions[k] || []).filter((s) => !links[k].includes(s.id)).map((s) => (
                <Tag key={`${k}${s.id}`} style={{ cursor: 'pointer' }} onClick={() => add(k, s)}><PlusOutlined /> {s.label}</Tag>)))}</Space>} />
          )}
          {KINDS.map(([k, name]) => (
            <div key={k}>
              <Text strong>{name}</Text>
              <div style={{ margin: '4px 0 6px' }}>
                {links[k].length ? links[k].map((id) => {
                  const it = labels[`${k}:${id}`] || { label: `#${id}` };
                  const bad = it.ok === false;
                  return (
                    <Tag key={id} color={it.ok === undefined ? 'default' : bad ? 'red' : 'green'} closable={d.can_edit} onClose={(e) => { e.preventDefault(); remove(k, id); }} style={{ marginBottom: 4 }}>
                      {it.label}{it.state ? ` · ${it.state_text || String(it.state).replace(/_/g, ' ')}` : ''}
                    </Tag>
                  );
                }) : <Text type="secondary" style={{ fontSize: 12 }}>None linked</Text>}
              </div>
              {d.can_edit && <KindPicker permitId={permit.id} kind={k} value={links[k]} onAdd={(it) => add(k, it)} />}
            </div>
          ))}
          {!d.can_edit && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Only the person who made the permit or a supervisor can change the links." />}
        </Space>
      )}
    </Drawer>
  );
}
