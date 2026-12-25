// Settings > Sites & structure (company administrators): one tree of regions, sites, areas and departments,
// the site names already typed in the modules (to add in one click), and a roll-up of open work per site.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Drawer, Input, InputNumber, Popconfirm, Select, Space, Table, Tag, Typography, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import api from '../../services/api';

const { Text, Paragraph } = Typography;
const KIND = { region: 'Region', site: 'Site', area: 'Area', department: 'Department' };
const errOf = (e, d) => (e && e.response && e.response.data && e.response.data.error) || d;

function toTree(rows, roll) {
  const by = {}; rows.forEach((r) => { by[r.id] = { ...r, ...(roll[r.id] || {}), key: r.id, children: [] }; });
  const top = [];
  rows.forEach((r) => { if (r.parent_id && by[r.parent_id]) by[r.parent_id].children.push(by[r.id]); else top.push(by[r.id]); });
  const clean = (n) => { if (!n.children.length) delete n.children; else n.children.forEach(clean); return n; };
  return top.map(clean);
}

export default function OrgStructure() {
  const [rows, setRows] = useState([]);
  const [roll, setRoll] = useState({ data: [], sources: [], not_matched: {} });
  const [sugg, setSugg] = useState([]);
  const [edit, setEdit] = useState(null);
  const [folded, setFolded] = useState([]);       // rows the admin closed; everything else stays open
  const load = useCallback(async () => {
    try {
      const [a, b, c] = await Promise.all([api.get('/enterprise/org-units'), api.get('/enterprise/org-rollup'), api.get('/enterprise/org-units/suggest')]);
      setRows(a.data.data); setRoll(b.data); setSugg(c.data.data);
    } catch (e) { message.error(errOf(e, 'Could not load the company structure.')); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const rollBy = useMemo(() => Object.fromEntries((roll.data || []).map((x) => [x.id, { total: x.total }])), [roll]);
  const tree = useMemo(() => toTree(rows, rollBy), [rows, rollBy]);
  const save = async () => {
    const body = { ...edit, aliases: String(edit.aliasText || '').split(/\n|,/).map((x) => x.trim()).filter(Boolean) };
    try {
      if (edit.id) await api.put(`/enterprise/org-units/${edit.id}`, body); else await api.post('/enterprise/org-units', body);
      message.success('Saved'); setEdit(null); load();
    } catch (e) { message.error(errOf(e, 'Could not save.')); }
  };
  const del = async (r) => { try { await api.delete(`/enterprise/org-units/${r.id}`); load(); } catch (e) { message.error(errOf(e, 'Could not delete it.')); } };
  const addSuggested = async (s) => {
    try { await api.post('/enterprise/org-units', { name: s.name, kind: 'site' }); load(); } catch (e) { message.error(errOf(e, 'Could not add it.')); }
  };
  const nm = roll.not_matched || {};
  const unmatchedTotal = Object.values(nm).reduce((a, b) => a + b, 0);
  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card title="Sites and company structure" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setEdit({ kind: 'site', name: '', aliasText: '' })}>Add</Button>}>
        <Paragraph type="secondary">One list of your regions, sites, areas and departments for the whole system. Records in the modules keep the site name people type; they are matched to a site by its name, code or other names (aliases), so &quot;Tema Port&quot;, &quot;TEMA-01&quot; and &quot;tema port&quot; all count as one site.</Paragraph>
        <Table size="small" pagination={false} dataSource={tree} locale={{ emptyText: 'Nothing yet: add a region or a site, or pick from the names below.' }} expandable={{ expandedRowKeys: rows.map((r) => r.id).filter((id) => !folded.includes(id)), onExpand: (open, r) => setFolded(open ? folded.filter((k) => k !== r.id) : [...folded, r.id]) }}
          columns={[
            { title: 'Name', key: 'n', render: (_, r) => <span><b>{r.name}</b>{r.code ? <Text type="secondary"> · {r.code}</Text> : null}{!r.active && <Tag style={{ marginLeft: 6 }}>inactive</Tag>}</span> },
            { title: 'Type', dataIndex: 'kind', width: 110, render: (k) => <Tag>{KIND[k] || k}</Tag> },
            ...(roll.sources || []).map((s) => ({ title: s.label, key: s.key, width: 120, align: 'right', render: (_, r) => ((r.total && r.total[s.key]) || 0) })),
            { title: 'People', dataIndex: 'people', width: 80, align: 'right' },
            { title: '', key: 'x', width: 150, render: (_, r) => (
              <Space><Button size="small" onClick={() => setEdit({ ...r, aliasText: (r.aliases || []).join('\n') })}>Edit</Button>
                <Popconfirm title={`Delete ${r.name}?`} onConfirm={() => del(r)}><Button size="small" danger>Delete</Button></Popconfirm></Space>) }]} />
        {unmatchedTotal > 0 && <Alert style={{ marginTop: 12 }} type="info" showIcon message={`${unmatchedTotal} open item(s) are on site names that match no unit yet.`} description="Add those names below as sites, or as other names (aliases) of an existing site." />}
        <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>{roll.note}</Text>
      </Card>
      {sugg.length > 0 && (
        <Card title="Site names already used in your records">
          <Table size="small" rowKey="name" pagination={{ pageSize: 10 }} dataSource={sugg}
            columns={[{ title: 'Name as typed', dataIndex: 'name' }, { title: 'Records', dataIndex: 'records', width: 90 },
              { title: 'Used in', dataIndex: 'modules', render: (m) => m.map((x) => <Tag key={x}>{x}</Tag>) },
              { title: '', key: 'x', width: 120, render: (_, s) => <Button size="small" onClick={() => addSuggested(s)}>Add as site</Button> }]} />
        </Card>
      )}
      <Drawer open={!!edit} onClose={() => setEdit(null)} width={520} title={edit && edit.id ? `Edit ${edit.name}` : 'Add to the structure'}
        extra={<Button type="primary" onClick={save} disabled={!edit || !String(edit.name || '').trim()}>Save</Button>}>
        {edit && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Select value={edit.kind} onChange={(v) => setEdit({ ...edit, kind: v })} options={Object.entries(KIND).map(([k, l]) => ({ value: k, label: l }))} aria-label="Type" />
            <Input addonBefore="Name" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} aria-label="Name" />
            <Input addonBefore="Code" value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} placeholder="optional, e.g. TEMA-01" />
            <Select allowClear placeholder="Sits under (optional)" value={edit.parent_id || undefined} onChange={(v) => setEdit({ ...edit, parent_id: v || null })} aria-label="Parent"
              options={rows.filter((r) => r.id !== edit.id).map((r) => ({ value: r.id, label: `${r.name} (${KIND[r.kind]})` }))} />
            <Input addonBefore="Address" value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} />
            <Space><InputNumber addonBefore="Lat" value={edit.lat} onChange={(v) => setEdit({ ...edit, lat: v })} min={-90} max={90} step={0.0001} /><InputNumber addonBefore="Lon" value={edit.lon} onChange={(v) => setEdit({ ...edit, lon: v })} min={-180} max={180} step={0.0001} /></Space>
            <Text strong>Other names (aliases), one per line</Text>
            <Input.TextArea rows={3} value={edit.aliasText} onChange={(e) => setEdit({ ...edit, aliasText: e.target.value })} placeholder={'Tema harbour\nTema terminal'} aria-label="Aliases" />
          </Space>
        )}
      </Drawer>
    </Space>
  );
}
