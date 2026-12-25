// Lift workspace extras (2026-12-25): share the plan in 3D (read-only link), find a suitable crane in the library and
// pick a crane mat from the company's mats library (size + the maker's rated load feed the ground and mat checks).
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Input, InputNumber, Modal, Select, Space, Table, Tag, Typography, message } from 'antd';
import { ShareAltOutlined, SearchOutlined, AppstoreOutlined } from '@ant-design/icons';
import api from '../../services/api';

const { Text, Paragraph } = Typography;

export function ShareButton({ plan }) {
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState(14);
  const [made, setMade] = useState(null);
  const [list, setList] = useState([]);
  const load = () => api.get(`/lifting/${plan.id}/share`).then((r) => setList(r.data.data || [])).catch(() => {});
  const make = async () => {
    try { const r = await api.post(`/lifting/${plan.id}/share`, { days }); setMade(r.data.data); load(); }
    catch (e) { message.error(e.response?.data?.error || 'Could not make the link. Save the plan first.'); }
  };
  const stop = async (id) => { try { await api.delete(`/lifting/${plan.id}/share/${id}`); load(); } catch (e) { message.error(e.response?.data?.error || 'Could not stop the link.'); } };
  const url = made ? `${window.location.origin}${made.path}` : '';
  return (
    <>
      <Button icon={<ShareAltOutlined />} onClick={() => { setOpen(true); setMade(null); load(); }} disabled={!plan || !plan.id}>Share 3D</Button>
      <Modal open={open} onCancel={() => setOpen(false)} footer={null} title="Share this lift in 3D" width={620}>
        <Paragraph type="secondary">Anyone with the link can view the lift in 3D in a browser, without signing in. They see the crane, load, path, site and figures; no names. You can stop the link at any time.</Paragraph>
        <Space>
          <Text>Valid for</Text>
          <Select value={days} onChange={setDays} style={{ width: 120 }} options={[1, 7, 14, 30, 90].map((v) => ({ value: v, label: `${v} day${v > 1 ? 's' : ''}` }))} />
          <Button type="primary" onClick={make}>Make the link</Button>
        </Space>
        {made && (
          <Alert style={{ marginTop: 12 }} type="success" showIcon message="Link made (shown once)" description={(
            <Space direction="vertical" style={{ width: '100%' }}>
              <Input readOnly value={url} data-testid="share-url" />
              <Button size="small" onClick={() => { navigator.clipboard && navigator.clipboard.writeText(url); message.success('Copied'); }}>Copy</Button>
            </Space>
          )} />
        )}
        {list.length > 0 && (
          <Table style={{ marginTop: 12 }} size="small" pagination={false} rowKey="id" dataSource={list}
            columns={[
              { title: 'Valid until', key: 'e', render: (_, r) => new Date(r.expires_at).toLocaleDateString() },
              { title: 'Views', dataIndex: 'views' },
              { title: '', key: 's', render: (_, r) => (r.active ? <Tag color="green">active</Tag> : <Tag>{r.revoked ? 'stopped' : 'expired'}</Tag>) },
              { title: '', key: 'x', render: (_, r) => r.active && <Button size="small" danger type="link" onClick={() => stop(r.id)}>Stop</Button> }]} />
        )}
      </Modal>
    </>
  );
}

export function CraneFinderButton({ res, d, set, disabled }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState({});
  const [out, setOut] = useState(null);
  const [busy, setBusy] = useState(false);
  const start = () => {
    setQ({ gross_t: res.gross_t || (d.load && d.load.weight_t) || null, radius_m: (d.crane && d.crane.radius_m) || res.governing_radius_m || null,
      hook_height_m: (d.crane && d.crane.lift_height_m) ? Number(d.crane.lift_height_m) + 3 : null, equipment_type: null });
    setOut(null); setOpen(true);
  };
  const find = async () => {
    setBusy(true);
    try { const r = await api.post('/lifting/crane-finder', q); setOut(r.data.data); }
    catch (e) { message.error(e.response?.data?.error || 'Could not search the crane library.'); }
    setBusy(false);
  };
  const use = (o) => {
    set('crane', { ...(d.crane || {}), model_id: o.model_id, model_config: o.config_id, boom_m: o.boom_m });
    message.success(`${o.crane} (${o.config}, boom ${o.boom_m} m) put in the plan. Save to keep it.`);
    setOpen(false);
  };
  return (
    <>
      <Button icon={<SearchOutlined />} onClick={start} disabled={disabled}>Find a crane</Button>
      <Modal open={open} onCancel={() => setOpen(false)} footer={null} title="Find a crane that can make this lift" width={860}>
        <Space wrap>
          <InputNumber addonBefore="Load" addonAfter="t" min={0.01} value={q.gross_t} onChange={(v) => setQ({ ...q, gross_t: v })} />
          <InputNumber addonBefore="Radius" addonAfter="m" min={0.5} value={q.radius_m} onChange={(v) => setQ({ ...q, radius_m: v })} />
          <InputNumber addonBefore="Hook height" addonAfter="m" min={0} value={q.hook_height_m} onChange={(v) => setQ({ ...q, hook_height_m: v })} />
          <Button type="primary" loading={busy} onClick={find} disabled={!q.gross_t || !q.radius_m}>Search the crane library</Button>
        </Space>
        {out && (
          out.options.length ? (
            <Table style={{ marginTop: 12 }} size="small" pagination={{ pageSize: 8 }} rowKey={(o) => `${o.model_id}-${o.config_id}-${o.boom_m}`} dataSource={out.options}
              columns={[
                { title: 'Crane', key: 'c', render: (_, o) => <span>{o.crane} {o.example && <Tag color="purple">example</Tag>}{!o.chart_checked && !o.example && <Tag color="orange">chart not checked</Tag>}</span> },
                { title: 'Configuration', dataIndex: 'config' },
                { title: 'Boom', key: 'b', render: (_, o) => `${o.boom_m} m` },
                { title: 'Capacity', key: 'cap', render: (_, o) => `${o.capacity_t} t` },
                { title: 'Used', key: 'u', render: (_, o) => <Tag color={o.category === 'critical' ? 'red' : o.category === 'complex' ? 'orange' : 'green'}>{o.utilisation_pct}%</Tag> },
                { title: 'Tip height', key: 't', render: (_, o) => `${o.tip_height_m} m${o.height_checked ? '' : ' (not checked)'}` },
                { title: '', key: 'x', render: (_, o) => <Button size="small" type="primary" disabled={disabled} onClick={() => use(o)}>Use</Button> }]} />
          ) : <Alert style={{ marginTop: 12 }} type="warning" showIcon message={`No crane in your library can make this lift (${out.looked_at} configurations and boom lengths checked).`} description="Add the crane's load chart in the crane library, or change the radius or the load." />
        )}
        {out && <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{out.note}</Paragraph>}
      </Modal>
    </>
  );
}

const MAT_BLANK = { name: '', material: 'timber', length_m: null, width_m: null, thickness_mm: null, rated_load_t: null, weight_kg: null, quantity: null, notes: '' };
const MAT_LABEL = { timber: 'Timber', hardwood: 'Hardwood', composite: 'Composite', steel: 'Steel', aluminium: 'Aluminium', other: 'Other' };

function MatForm({ value, onChange, materials }) {
  const f = (k) => (v) => onChange({ ...value, [k]: v });
  return (
    <Space wrap>
      <Input placeholder="Name, e.g. 1.2 m timber pad" style={{ width: 220 }} value={value.name} onChange={(e) => f('name')(e.target.value)} aria-label="Mat name" />
      <Select style={{ width: 130 }} value={value.material} onChange={f('material')} options={materials.map((m) => ({ value: m, label: MAT_LABEL[m] || m }))} aria-label="Mat material" />
      <InputNumber style={{ width: 170 }} addonBefore="L" addonAfter="m" min={0.1} max={20} step={0.1} value={value.length_m} onChange={f('length_m')} aria-label="Mat length" />
      <InputNumber style={{ width: 170 }} addonBefore="W" addonAfter="m" min={0.1} max={20} step={0.1} value={value.width_m} onChange={f('width_m')} aria-label="Mat width" />
      <InputNumber style={{ width: 170 }} addonBefore="Thick" addonAfter="mm" min={1} value={value.thickness_mm} onChange={f('thickness_mm')} />
      <InputNumber style={{ width: 170 }} addonBefore="Rated load" addonAfter="t" min={0.01} value={value.rated_load_t} onChange={f('rated_load_t')} aria-label="Mat rated load" />
      <InputNumber style={{ width: 170 }} addonBefore="Weight" addonAfter="kg" min={0.1} value={value.weight_kg} onChange={f('weight_kg')} />
      <InputNumber style={{ width: 170 }} addonBefore="Owned" min={0} value={value.quantity} onChange={f('quantity')} />
    </Space>
  );
}

// Pick a mat for this plan. Picking fills the mat size and rating; "Mats library" lists, adds and removes the company's mats.
export function MatPicker({ ground, setData, disabled }) {
  const [mats, setMats] = useState([]);
  const [canEdit, setCanEdit] = useState(false);
  const [materials, setMaterials] = useState(Object.keys(MAT_LABEL));
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(MAT_BLANK);
  const load = useCallback(() => api.get('/lifting/mats').then((r) => { setMats(r.data.data || []); setCanEdit(!!r.data.can_edit); if (r.data.materials) setMaterials(r.data.materials); }).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);
  const pick = (id) => {
    const m = mats.find((x) => x.id === id);
    if (!m) { setData('ground.mat_id', null); setData('ground.mat_name', null); setData('ground.mat_rated_t', null); return; }
    setData('ground.mat_id', m.id); setData('ground.mat_name', m.name);
    setData('ground.mat_l_m', m.length_m); setData('ground.mat_w_m', m.width_m); setData('ground.mat_rated_t', m.rated_load_t || null);
  };
  const add = async () => {
    try { await api.post('/lifting/mats', draft); setDraft(MAT_BLANK); message.success('Mat added'); load(); }
    catch (e) { message.error(e.response?.data?.error || 'Could not add the mat.'); }
  };
  const remove = async (id) => { try { await api.delete(`/lifting/mats/${id}`); load(); } catch (e) { message.error(e.response?.data?.error || 'Could not remove the mat.'); } };
  const cur = ground && ground.mat_id ? mats.find((m) => m.id === ground.mat_id) : null;
  return (
    <div className="lp-f" style={{ minWidth: 260 }}>
      <span>Mat from your library</span>
      <Space.Compact style={{ width: '100%' }}>
        <Select allowClear disabled={disabled} placeholder={mats.length ? 'Pick a mat' : 'No mats yet'} style={{ flex: 1 }} value={ground && ground.mat_id ? ground.mat_id : undefined}
          onChange={pick} aria-label="Pick a mat" options={mats.map((m) => ({ value: m.id, label: `${m.name} · ${m.length_m} × ${m.width_m} m${m.rated_load_t ? ` · ${m.rated_load_t} t` : ''}` }))} />
        <Button icon={<AppstoreOutlined />} onClick={() => setOpen(true)}>Mats library</Button>
      </Space.Compact>
      {ground && ground.mat_id && !cur && mats.length > 0 && <Text type="warning" style={{ fontSize: 12 }}>{ground.mat_name || 'The mat'} is no longer in the library; its size stays in the plan.</Text>}
      {ground && ground.mat_rated_t ? <Text type="secondary" style={{ fontSize: 12 }}>Mat rated load {ground.mat_rated_t} t is checked against the outrigger / track load.</Text> : null}
      <Modal open={open} onCancel={() => setOpen(false)} footer={null} title="Crane mats library" width={900}>
        <Paragraph type="secondary">The mats and outrigger pads your company owns. Rated load is the maker&apos;s figure for one mat; leave it empty if you do not have it. The ground pressure check uses the mat size.</Paragraph>
        <Table size="small" pagination={false} rowKey="id" dataSource={mats} locale={{ emptyText: 'No mats yet' }}
          columns={[
            { title: 'Mat', dataIndex: 'name' },
            { title: 'Material', key: 'm', render: (_, m) => MAT_LABEL[m.material] || m.material },
            { title: 'Size', key: 's', render: (_, m) => `${m.length_m} × ${m.width_m} m${m.thickness_mm ? ` × ${m.thickness_mm} mm` : ''}` },
            { title: 'Area', key: 'a', render: (_, m) => `${m.area_m2} m²` },
            { title: 'Rated load', key: 'r', render: (_, m) => (m.rated_load_t ? `${m.rated_load_t} t` : <Tag>not given</Tag>) },
            { title: 'Owned', dataIndex: 'quantity' },
            ...(canEdit ? [{ title: '', key: 'x', render: (_, m) => <Button size="small" danger onClick={() => remove(m.id)}>Remove</Button> }] : [])]} />
        {canEdit ? (
          <div style={{ marginTop: 12 }}>
            <h4>Add a mat</h4>
            <MatForm value={draft} onChange={setDraft} materials={materials} />
            <div style={{ marginTop: 8 }}><Button type="primary" onClick={add} disabled={!draft.name || !draft.length_m || !draft.width_m}>Add the mat</Button></div>
          </div>
        ) : <Alert style={{ marginTop: 12 }} type="info" showIcon message="A supervisor or manager adds mats to the library." />}
      </Modal>
    </div>
  );
}
