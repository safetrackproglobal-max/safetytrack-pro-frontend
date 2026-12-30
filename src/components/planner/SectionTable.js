// One table of the plan: read it as cards or rows, edit a line in a drawer, tick what is done.
import React, { useState } from 'react';
import { Button, Checkbox, Drawer, Empty, Form, Input, InputNumber, Popconfirm, Select, Space, Switch, Table, Tag, message } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';

export const riskBand = (n) => (n >= 15 ? ['High', 'red'] : n >= 8 ? ['Medium', 'orange'] : ['Low', 'green']);
const Score = ({ l, s }) => { const n = l * s; const [word, color] = riskBand(n); return <Tag color={color}>{n} {word}</Tag>; };
const SHORT = 44;

function Value({ v, type }) {
  if (type === 'b') return v ? <Tag color="blue">Yes</Tag> : 'No';
  if (type === 'l') return v?.length ? <ul className="hp-ul">{v.map((x, i) => <li key={i}>{x}</li>)}</ul> : '';
  return v ?? '';
}

export default function SectionTable({ project, meta, section, onProject, extraColumns = [], canTick = true, locked, hint, only, filters }) {
  const def = meta.sections[section];
  const rows = project.plan[section] || [];
  const [row, setRow] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm();
  const kinds = meta.kinds.map((k) => ({ value: k.key, label: k.title }));
  const open = (r) => {
    setRow(r); form.resetFields();
    form.setFieldsValue(Object.fromEntries(def.columns.map((c) => [c.key, c.type === 'l' ? (r[c.key] || []).join('\n') : r[c.key]])));
    if (section === 'ppe') form.setFieldsValue({ unit_price: r.unit_price, in_stock: r.in_stock });
  };
  const put = async (next, reason) => {
    setBusy(true);
    try { onProject(await plannerService.saveSection(project.id, section, { rows: next, reason })); setRow(null); } catch (e) { message.error(errorText(e)); }
    setBusy(false);
  };
  const save = async () => {
    const got = await form.validateFields().catch(() => null);
    if (!got) return;
    const { _reason, ...v } = got;
    const clean = { ...row, ...v };
    def.columns.filter((c) => c.type === 'l').forEach((c) => { clean[c.key] = String(v[c.key] || '').split('\n').map((x) => x.trim()).filter(Boolean); });
    put(row.id ? rows.map((r) => (r.id === row.id ? clean : r)) : [...rows, clean], _reason);
  };
  const tick = async (id, done) => { try { onProject({ ...project, progress: await plannerService.tick(project.id, id, done) }); } catch (e) { message.error(errorText(e)); } };

  let cols = def.columns.map((c) => ({
    title: c.label, dataIndex: c.key, key: c.key, width: { l: 230, i: 84, b: 84 }[c.type] || 140,
    render: (v) => (c.key === 'kind' ? (kinds.find((k) => k.value === v)?.label || v) : <Value v={v} type={c.type} />),
  }));
  if (section === 'hazards') {
    cols = cols.filter((c) => !/^(likelihood|severity)/.test(c.key));
    cols.splice(4, 0, { title: 'Before', key: 'b', width: 100, render: (_, r) => <Score l={r.likelihood} s={r.severity} /> });
    cols.splice(6, 0, { title: 'After', key: 'a', width: 100, render: (_, r) => <Score l={r.likelihood_after} s={r.severity_after} /> });
  }
  cols = [
    ...(canTick ? [{ title: 'Done', key: 'done', width: 58, render: (_, r) => <Checkbox checked={!!project.progress[r.id]} onChange={(e) => tick(r.id, e.target.checked)} aria-label={`Done: ${r[def.columns[0].key]}`} /> }] : []),
    ...cols, ...extraColumns,
    { title: '', key: 'edit', width: 48, fixed: 'right', render: (_, r) => <Button type="text" icon={<EditOutlined />} disabled={locked} onClick={() => open(r)} aria-label={`Edit ${r[def.columns[0].key]}`} /> },
  ];
  const wide = cols.reduce((n, c) => n + (c.width || 140), 0);      // text wraps inside its column; the edit button stays in view
  return (
    <section className="hp-sec" data-testid={`sec-${section}`}>
      <div className="hp-sec-head"><div><h3>{def.label}</h3>{hint && <p>{hint}</p>}</div>
        <Button icon={<PlusOutlined />} disabled={locked} onClick={() => open({})}>Add a line</Button></div>
      {filters}
      <Table rowKey="id" size="small" columns={cols} dataSource={only ? rows.filter((r) => only.includes(r.id)) : rows} pagination={false} scroll={{ x: wide }} locale={{ emptyText: <Empty description="Nothing here yet" /> }} />
      <Drawer open={!!row} onClose={() => setRow(null)} width={Math.min(560, window.innerWidth)} title={row?.id ? 'Edit this line' : `Add to: ${def.label}`} destroyOnClose
        extra={<Space>{row?.id && <Popconfirm title="Remove this line?" onConfirm={() => put(rows.filter((r) => r.id !== row.id))}><Button danger icon={<DeleteOutlined />}>Remove</Button></Popconfirm>}
          <Button type="primary" loading={busy} onClick={save}>Save</Button></Space>}>
        <Form form={form} layout="vertical">
          {def.columns.map((c, i) => (
            <Form.Item key={c.key} name={c.key} label={c.type === 'l' ? `${c.label} (one per line)` : c.label} valuePropName={c.type === 'b' ? 'checked' : 'value'} rules={i === 0 ? [{ required: true, message: 'Fill this in' }] : []}>
              {c.key === 'kind' ? <Select showSearch optionFilterProp="label" options={kinds} />
                : c.type === 'i' ? <InputNumber min={/likelihood|severity/.test(c.key) ? 1 : 0} max={/likelihood|severity/.test(c.key) ? 5 : 100000} precision={0} style={{ width: 160 }} />
                  : c.type === 'b' ? <Switch /> : <Input.TextArea autoSize={{ minRows: c.type === 'l' || c.label.length > SHORT ? 3 : 1, maxRows: 14 }} />}
            </Form.Item>
          ))}
          {section === 'ppe' && <Form.Item name="in_stock" label="In stock now" extra="Count the pieces you have. Empty means not counted."><InputNumber min={0} max={10000000} precision={0} style={{ width: 160 }} /></Form.Item>}
          {section === 'ppe' && <Form.Item name="unit_price" label={`Your price per piece${project.currency ? ` (${project.currency})` : ''}`} extra="The planner never guesses prices. Enter your supplier's price to see the budget."><InputNumber min={0} max={1000000} style={{ width: 160 }} /></Form.Item>}
          <Form.Item name="_reason" label="Reason for this change (optional)" extra="Kept in Versions & audit."><Input maxLength={300} /></Form.Item>
        </Form>
      </Drawer>
    </section>
  );
}
