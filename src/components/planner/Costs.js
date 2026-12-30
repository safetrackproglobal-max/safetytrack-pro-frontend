// HSE cost of the project: planned against spent. Internal: it is never in a report or on the client page.
import React, { useEffect, useState } from 'react';
import { AutoComplete, Button, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Select, Table, Tag, message } from 'antd';
import { DeleteOutlined, DownloadOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { plannerDownload, plannerService } from '../../services/plannerService';
import ChartBox from './ChartBox';
import { ISO, nice } from './planUtil';

export default function Costs({ p, s, locked, offline, save }) {
  const c = s.costs; const [budget, setBudget] = useState(null); const [edit, setEdit] = useState(null); const [only, setOnly] = useState('all'); const [form] = Form.useForm();
  useEffect(() => { if (edit) { form.resetFields(); form.setFieldsValue({ kind: 'ppe', ...edit, day: dayjs(edit.day || s.today) }); } }, [edit]); // eslint-disable-line
  if (!c) return null;
  const money = (n) => (n === null || n === undefined ? '' : `${Number(n).toLocaleString(undefined, { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })}${c.currency ? ` ${c.currency}` : ''}`);
  const names = Object.fromEntries(s.cost_kinds.map((k) => [k.key, k.label])); const left = c.planned === null ? null : c.planned - c.spent;
  const ok = async () => { const v = await form.validateFields().catch(() => null); if (!v) return; const body = { ...v, day: v.day.format(ISO), paid_to: v.paid_to || '', reference: v.reference || '' }; if (await save(() => (edit.id ? plannerService.saveCost(p.id, edit.id, body) : plannerService.addCost(p.id, body)), 'Saved')) setEdit(null); };
  const list = c.items.filter((x) => only === 'all' || x.kind === only);
  return (
    <div data-testid="planner-costs">
      <div className="hp-kpis"><div><b>{c.planned === null ? 'Not planned yet' : money(c.planned)}</b><span>planned HSE cost</span></div><div><b>{money(c.spent)}</b><span>spent{c.share !== null ? `, ${c.share}% of the plan` : ''}</span></div>
        <div className={left !== null && left < 0 ? 'hp-bad' : ''}><b>{left === null ? 'Not known' : money(Math.abs(left))}</b><span>{left !== null && left < 0 ? 'over the plan' : 'left'}</span></div><div><b>{c.done}%</b><span>of the work is done</span></div></div>
      <div className="hp-daybar">{!locked && <><Button type="primary" icon={<PlusOutlined />} onClick={() => setEdit({})}>Add a cost</Button><Button icon={<EditOutlined />} onClick={() => setBudget({ currency: c.currency || '', ...Object.fromEntries(c.rows.map((r) => [r.key, r.planned])) })}>Plan the cost</Button></>}
        <Button icon={<DownloadOutlined />} disabled={offline} onClick={() => plannerDownload(`/projects/${p.id}/costs.xlsx`, `${p.name} HSE cost.xlsx`).catch((e) => message.error(e.message))}>Excel</Button><span className="hp-dim">Only for your team. Costs are never in a report or on the client page.</span></div>
      <div className="hp-charts">
        <ChartBox title="Planned and spent, by kind" head="Kind" long rows={c.rows.filter((r) => r.planned || r.spent).map((r) => ({ name: r.label, planned: r.planned, spent: r.spent }))} series={[{ key: 'planned', label: 'Planned', color: '#9db7d4' }, { key: 'spent', label: 'Spent', color: '#257de0' }]} />
        <ChartBox title="Spent each month" head="Month" rows={c.months.map((m) => ({ name: dayjs(`${m.month}-01`).format('MMM YYYY'), amount: m.amount }))} series={[{ key: 'amount', label: 'Spent' }]} /></div>
      <section className="hp-sec"><Table size="small" rowKey="key" pagination={false} dataSource={c.rows} scroll={{ x: 560 }} columns={[{ title: 'Kind', dataIndex: 'label' }, { title: 'Planned', dataIndex: 'planned', align: 'right', render: (v) => (v === null ? <span className="hp-dim">Not planned</span> : money(v)) }, { title: 'Spent', dataIndex: 'spent', align: 'right', render: money }, { title: 'Left', dataIndex: 'left', align: 'right', render: (v, r) => (r.over ? <Tag color="red">{money(-v)} over</Tag> : money(v)) }]} /></section>
      <section className="hp-sec"><div className="hp-sec-head"><h3>Paid ({c.items.length})</h3><Select value={only} onChange={setOnly} style={{ width: 230 }} aria-label="Which kind of cost" options={[{ value: 'all', label: 'All kinds' }, ...s.cost_kinds.map((k) => ({ value: k.key, label: k.label }))]} /></div>
        <Table size="small" rowKey="id" dataSource={list} pagination={{ pageSize: 20, hideOnSinglePage: true }} scroll={{ x: 760 }} locale={{ emptyText: 'Nothing recorded yet.' }} columns={[{ title: 'Date', dataIndex: 'day', width: 110, render: nice }, { title: 'What', dataIndex: 'title' }, { title: 'Kind', dataIndex: 'kind', width: 170, render: (v) => names[v] || v }, { title: 'Amount', dataIndex: 'amount', align: 'right', width: 130, render: money }, { title: 'Paid to', dataIndex: 'paid_to', width: 130 }, { title: 'Reference', dataIndex: 'reference', width: 110 },
          { title: '', width: 80, render: (_, x) => !locked && <><Button size="small" type="text" icon={<EditOutlined />} onClick={() => setEdit(x)} aria-label={`Change ${x.title}`} /><Popconfirm title="Remove this cost? The audit trail keeps a line about it." onConfirm={() => save(() => plannerService.removeCost(p.id, x.id), 'Removed')}><Button size="small" type="text" icon={<DeleteOutlined />} aria-label={`Remove ${x.title}`} /></Popconfirm></> }]} /></section>
      <Modal open={!!edit} title={edit?.id ? 'Change the cost' : 'Add a cost'} okText="Save" onCancel={() => setEdit(null)} onOk={ok} forceRender><Form form={form} layout="vertical">
        <Form.Item name="title" label="What was paid for?" rules={[{ required: true, min: 2, message: 'Say what was paid for' }]}><Input maxLength={200} placeholder="For example: 40 harnesses" /></Form.Item>
        <div className="hp-form"><Form.Item name="kind" label="Kind"><Select options={s.cost_kinds.map((k) => ({ value: k.key, label: k.label }))} /></Form.Item><Form.Item name="amount" label={`Amount${c.currency ? ` in ${c.currency}` : ''}`} rules={[{ required: true, message: 'Fill in the amount' }]} extra="Money back: use a minus"><InputNumber precision={2} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="day" label="Date"><DatePicker allowClear={false} format="D MMM YYYY" disabledDate={(d) => d.isAfter(dayjs(s.today), 'day')} style={{ width: '100%' }} /></Form.Item><Form.Item name="paid_to" label="Paid to"><AutoComplete maxLength={160} options={[...new Set(c.items.map((x) => x.paid_to).filter(Boolean))].map((value) => ({ value }))} /></Form.Item><Form.Item name="reference" label="Invoice or order number"><Input maxLength={120} /></Form.Item></div></Form></Modal>
      <Modal open={!!budget} title="Plan the HSE cost" okText="Save" onCancel={() => setBudget(null)} onOk={async () => { const { currency, ...items } = budget; if (await save(() => plannerService.budget(p.id, { currency, items }), 'Saved')) setBudget(null); }}>{budget && <>
        <p className="hp-dim">Leave a kind empty when it is not planned.</p>
        <div className="hp-goal"><div>Currency</div><Input value={budget.currency} maxLength={10} onChange={(e) => setBudget({ ...budget, currency: e.target.value })} aria-label="Currency" /></div>
        {c.rows.map((r) => <div key={r.key} className="hp-goal"><div>{r.label}{r.from_plan > 0 && <button type="button" className="hp-linkish" onClick={() => setBudget({ ...budget, [r.key]: r.from_plan })}>Use {money(r.from_plan)} from your PPE prices</button>}</div><InputNumber min={0} precision={2} value={budget[r.key]} onChange={(v) => setBudget({ ...budget, [r.key]: v })} aria-label={`Planned: ${r.label}`} style={{ width: '100%' }} /></div>)}</>}</Modal>
    </div>
  );
}
