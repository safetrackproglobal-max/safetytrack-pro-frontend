// Chemical safety part 6: confirm reactivity groups in one step, stocktake by scanning, store quantity limits, reorders from
// low stock (through New chemical approval), exposure monitoring plan, substitution reviews and automatic SDS requests.
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, AutoComplete, Button, Card, Col, DatePicker, Drawer, Empty, Form, Input, InputNumber, List, Modal, Popconfirm, Progress, Row, Select, Space, Spin,
  Switch, Table, Tag, Typography, message,
} from 'antd';
import {
  CheckCircleOutlined, CloudOutlined, DashboardOutlined, MailOutlined, PlusOutlined, QrcodeOutlined, ReloadOutlined, ShoppingCartOutlined, SwapOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { apiDelete, apiGet, apiPost, apiPut } from '../../../../services/api';

const { Text, Paragraph, Title } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const fmt = (n) => (n == null ? '-' : Number(n).toLocaleString(undefined, { maximumFractionDigits: 3 }));
const day = (x) => (x ? dayjs(x).format('D MMM YYYY') : '-');
const usePeople = () => {
  const [people, setPeople] = useState([]);
  useEffect(() => { apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => {}); }, []);
  return people;
};
const Note = ({ children }) => <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 10 }}>{children}</Paragraph>;

// ------------------------------------------------------------------ 1. reactivity groups in one step
export const GroupsReview = ({ onSaved }) => {
  const [d, setD] = useState(null);
  const [pick, setPick] = useState({});
  const [sel, setSel] = useState([]);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    apiGet('/chem/groups/review').then((r) => {
      setD(r);
      const p = {};
      (r.data || []).forEach((x) => { p[x.id] = x.suggested.length ? x.suggested : x.groups; });
      setPick(p); setSel((r.data || []).filter((x) => x.suggested.length).map((x) => x.id));
    }).catch((e) => message.error(err(e)));
  }, []);
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    const items = sel.filter((id) => (pick[id] || []).length).map((id) => ({ id, groups: pick[id] }));
    if (!items.length) { message.info('Tick chemicals that have a group chosen.'); return; }
    setBusy(true);
    try { const r = await apiPost('/chem/groups/review', { items }); message.success(`${r.confirmed} chemical(s) confirmed`); load(); onSaved && onSaved(); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  if (!d) return <Card style={{ borderRadius: 16 }}><Spin /></Card>;
  const opts = (d.groups || []).map((g) => ({ value: g.id, label: `${g.id} ${g.name}` }));
  return (
    <Card style={{ borderRadius: 16 }} data-testid="groups-review">
      <Title level={5} style={{ marginTop: 0 }}>Confirm reactivity groups</Title>
      <Note>{d.note} The mixing check, the store planner and moves only cover chemicals with a group.</Note>
      {!d.data.length ? <Empty image={<CheckCircleOutlined style={{ fontSize: 40, color: '#389e0d' }} />} description="Every chemical has a confirmed reactivity group." /> : (
        <>
          <Table rowKey="id" size="small" dataSource={d.data} pagination={{ pageSize: 25, showSizeChanger: false }} scroll={{ x: 760 }}
            rowSelection={d.can_manage ? { selectedRowKeys: sel, onChange: setSel } : undefined}
            columns={[
              { title: 'Chemical', render: (_, r) => <div><Text strong>{r.name}</Text>{r.cas ? <Text type="secondary"> {r.cas}</Text> : null}<div><Text type="secondary" style={{ fontSize: 12 }}>{r.location || 'no location'}</Text></div></div> },
              { title: 'Hazard codes', render: (_, r) => (r.hazards.length ? r.hazards.join(' ') : <Text type="secondary">none on file</Text>) },
              { title: 'Group(s)', width: 320, render: (_, r) => (d.can_manage
                ? <Select mode="multiple" style={{ width: '100%' }} value={pick[r.id] || []} options={opts} optionFilterProp="label" placeholder="Choose from SDS section 10"
                  onChange={(v) => { setPick({ ...pick, [r.id]: v }); if (v.length && !sel.includes(r.id)) setSel([...sel, r.id]); }} />
                : (pick[r.id] || []).join(', ') || '-') },
              { title: 'From', render: (_, r) => (r.sources.length ? r.sources.map((s) => <Tag key={s}>{s}</Tag>) : <Text type="secondary">no suggestion</Text>) },
            ]} />
          {d.can_manage && <Button type="primary" loading={busy} onClick={save} style={{ marginTop: 10 }} data-testid="groups-confirm">Confirm {sel.length} selected</Button>}
        </>
      )}
    </Card>
  );
};

// ------------------------------------------------------------------ 2. stocktake
const StocktakeOne = ({ id, onBack }) => {
  const [d, setD] = useState(null);
  const [code, setCode] = useState('');
  const [qty, setQty] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => { apiGet(`/chem/stocktakes/${id}`).then((r) => setD(r)).catch((e) => message.error(err(e))); }, [id]);
  useEffect(() => { load(); }, [load]);
  const count = async (body) => {
    setBusy(true);
    try { const r = await apiPost(`/chem/stocktakes/${id}/scan`, body); message.success(`${r.item.name}: ${r.message}`, 5); setCode(''); setQty(null); load(); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const close = async () => {
    try { await apiPost(`/chem/stocktakes/${id}/close`, { apply_counts: true }); message.success('Stocktake closed: the register is updated'); load(); } catch (e) { message.error(err(e)); }
  };
  const writeOff = (line) => {
    let note = '';
    Modal.confirm({
      title: `Write off ${line.name}?`, okText: 'Write off', okButtonProps: { danger: true },
      content: <div><Paragraph>It is recorded as lost and taken off the register.</Paragraph><Input.TextArea placeholder="What was done to find it" onChange={(e) => { note = e.target.value; }} /></div>,
      onOk: () => apiPost(`/chem/stocktakes/${id}/missing/${line.item_id}`, { note }).then(() => { message.success('Written off'); load(); }).catch((e) => { message.error(err(e)); throw e; }),
    });
  };
  if (!d) return <Spin />;
  const s = d.data;
  const open = s.status === 'open';
  return (
    <div data-testid="stocktake-one">
      <Space wrap style={{ marginBottom: 10 }}>
        <Button onClick={onBack}>All stocktakes</Button>
        <Title level={5} style={{ margin: 0 }}>{s.location || 'Every store'}: {open ? 'counting' : `closed ${day(s.closed_at)}`}</Title>
        <Button icon={<ReloadOutlined />} onClick={load} aria-label="Refresh" />
      </Space>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={24} md={8}><Card size="small" style={{ borderRadius: 10 }}><Progress percent={s.progress} status={open ? 'active' : s.missing ? 'exception' : 'success'} />
          <Text>{s.found} of {s.expected} found{s.extra ? `, ${s.extra} from other stores` : ''}{s.missing ? `, ${s.missing} not found yet` : ''}</Text></Card></Col>
        {open && (
          <Col xs={24} md={16}>
            <Card size="small" style={{ borderRadius: 10 }} title={<span><QrcodeOutlined /> Count a container</span>}>
              <Paragraph type="secondary" style={{ fontSize: 12 }}>On a phone: scan the container's QR label with the camera and press "Count for this stocktake". Here: type the code printed on the label (C-000123) or paste the scan link.</Paragraph>
              <Space.Compact style={{ width: '100%' }}>
                <Input placeholder="C-000123 or label link" value={code} onChange={(e) => setCode(e.target.value)} onPressEnter={() => code && count({ code, counted_qty: qty })} data-testid="st-code" />
                <InputNumber placeholder="Amount (optional)" min={0} value={qty} onChange={setQty} style={{ width: 170 }} />
                <Button type="primary" loading={busy} disabled={!code} onClick={() => count({ code, counted_qty: qty })}>Count</Button>
              </Space.Compact>
            </Card>
          </Col>
        )}
      </Row>
      {!open && s.summary && (
        <Alert style={{ marginBottom: 12 }} type={s.summary.missing?.length ? 'warning' : 'success'} showIcon
          message={`${s.summary.counts_applied} amount(s) updated, ${s.summary.moved_here} container(s) moved here, ${s.summary.missing?.length || 0} not found`}
          description={(s.summary.warnings || []).length ? s.summary.warnings.join(' ') : null} />
      )}
      <Table rowKey="item_id" size="small" dataSource={s.lines} pagination={{ pageSize: 30, showSizeChanger: false }} scroll={{ x: 760 }}
        columns={[
          { title: 'Container', render: (_, r) => <div><Text strong>{r.name}</Text> <Text type="secondary">{r.code}</Text>{!r.labelled && <Tag style={{ marginLeft: 6 }}>no QR label</Tag>}</div> },
          { title: 'Register says', render: (_, r) => <span>{r.expected_location || '-'}{r.expected_qty != null ? ` · ${fmt(r.expected_qty)} ${r.unit || ''}` : ''}</span> },
          { title: 'Count', render: (_, r) => (r.found
            ? <span><Tag color={r.expected ? 'green' : 'blue'}>{r.expected ? 'found' : 'found here (other store)'}</Tag>{r.counted_qty != null ? `${fmt(r.counted_qty)} ${r.unit || ''}` : ''}
              {r.difference ? <Text type={r.difference < 0 ? 'danger' : 'warning'}> ({r.difference > 0 ? '+' : ''}{fmt(r.difference)})</Text> : null}<div><Text type="secondary" style={{ fontSize: 12 }}>{r.by}{r.via === 'scan' ? ', by scan' : ''}</Text></div></span>
            : r.status !== 'in_use' ? <Tag>written off</Tag> : <Tag color={open ? 'default' : 'red'}>{open ? 'not counted yet' : 'not found'}</Tag>) },
          { title: '', render: (_, r) => (open && !r.found ? <Button size="small" onClick={() => count({ item_id: r.item_id })}>Found (no label)</Button>
            : !open && !r.found && r.status === 'in_use' && d.can_manage ? <Button size="small" danger onClick={() => writeOff(r)}>Write off</Button> : null) },
        ]} />
      {open && d.can_manage && (
        <Space style={{ marginTop: 12 }}>
          <Popconfirm title="Close the stocktake? Counted amounts replace the register amounts and containers found here are moved here." onConfirm={close}>
            <Button type="primary" data-testid="st-close">Close and update the register</Button>
          </Popconfirm>
          <Popconfirm title="Cancel this count? Nothing is changed." onConfirm={() => apiDelete(`/chem/stocktakes/${id}`).then(onBack).catch((e) => message.error(err(e)))}>
            <Button>Cancel</Button>
          </Popconfirm>
        </Space>
      )}
    </div>
  );
};

export const Stocktake = () => {
  const [d, setD] = useState(null);
  const [open, setOpen] = useState(null);
  const [loc, setLoc] = useState(undefined);
  const load = useCallback(() => { apiGet('/chem/stocktakes').then((r) => setD(r)).catch((e) => message.error(err(e))); }, []);
  useEffect(() => { load(); }, [load]);
  const start = async () => {
    try { const r = await apiPost('/chem/stocktakes', { location: loc || '' }); setOpen(r.data.id); load(); } catch (e) { message.error(err(e)); if (e?.data?.open_id) setOpen(e.data.open_id); }
  };
  return (
    <Card style={{ borderRadius: 16 }} data-testid="stocktake">
      {open ? <StocktakeOne id={open} onBack={() => { setOpen(null); load(); }} /> : (
        <>
          <Title level={5} style={{ marginTop: 0 }}>Stocktake</Title>
          <Note>Count every container in a store by scanning its QR label. Containers the register has there but nobody scanned are listed as not found; containers scanned there but registered elsewhere are moved. Closing updates the amounts in the register.</Note>
          {d?.can_manage && (
            <Space wrap style={{ marginBottom: 12 }}>
              <Select style={{ width: 260 }} allowClear placeholder="Every store" value={loc} onChange={setLoc} options={(d.locations || []).map((l) => ({ value: l, label: l }))} />
              <Button type="primary" icon={<PlusOutlined />} onClick={start} data-testid="st-start">Start a stocktake</Button>
            </Space>
          )}
          <Table rowKey="id" size="small" loading={!d} dataSource={d?.data || []} pagination={{ pageSize: 15, showSizeChanger: false }}
            onRow={(r) => ({ onClick: () => setOpen(r.id), style: { cursor: 'pointer' } })} locale={{ emptyText: <Empty description="No stocktakes yet" /> }}
            columns={[
              { title: 'Store', render: (_, r) => r.location || 'Every store' },
              { title: 'Started', render: (_, r) => <span>{day(r.started_at)} <Text type="secondary">{r.started_by}</Text></span> },
              { title: 'Progress', width: 220, render: (_, r) => <Progress size="small" percent={r.progress} status={r.status === 'open' ? 'active' : r.missing ? 'exception' : 'success'} /> },
              { title: 'Result', render: (_, r) => (r.status === 'open' ? <Tag color="blue">counting</Tag> : r.missing ? <Tag color="red">{r.missing} not found</Tag> : <Tag color="green">all found</Tag>) },
            ]} />
        </>
      )}
    </Card>
  );
};

// ------------------------------------------------------------------ 3. store quantity limits
export const StoreLimits = () => {
  const [d, setD] = useState(null);
  const [edit, setEdit] = useState(null);
  const [form] = Form.useForm();
  const load = useCallback(() => { apiGet('/chem/store-limits').then((r) => setD(r)).catch((e) => message.error(err(e))); }, []);
  useEffect(() => { load(); }, [load]);
  const openEdit = (r) => { setEdit(r || {}); form.setFieldsValue(r ? { ...r } : { family: 'Flammable', dim: 'volume' }); };
  const save = async () => {
    const v = await form.validateFields().catch(() => null); if (!v) return;
    try { if (edit.id) await apiPut(`/chem/store-limits/${edit.id}`, v); else await apiPost('/chem/store-limits', v); message.success('Saved'); setEdit(null); load(); } catch (e) { message.error(err(e)); }
  };
  return (
    <Card style={{ borderRadius: 16 }} data-testid="store-limits">
      <Space wrap style={{ width: '100%', justifyContent: 'space-between', marginBottom: 8 }}>
        <Title level={5} style={{ margin: 0 }}>Store quantity limits</Title>
        {d?.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => openEdit(null)}>Add a limit</Button>}
      </Space>
      <Note>{d?.note} A move that takes a store over a limit needs a reason; a delivery over it is recorded with a warning; a new chemical or reorder over it is blocked until a supervisor approves with conditions.</Note>
      <Table rowKey="id" size="small" loading={!d} dataSource={d?.data || []} pagination={false} scroll={{ x: 760 }}
        locale={{ emptyText: <Empty description="No limits yet. Add the limits from your licence, fire certificate or local rules." /> }}
        columns={[
          { title: 'Store', dataIndex: 'location' },
          { title: 'Hazard type', render: (_, r) => (r.family === 'any' ? 'All chemicals' : r.family) },
          { title: 'Held now', width: 260, render: (_, r) => (
            <div><Progress size="small" percent={Math.min(100, r.pct || 0)} status={r.over ? 'exception' : r.near ? 'active' : 'normal'} strokeColor={r.over ? '#cf1322' : r.near ? '#d48806' : undefined}
              format={() => `${r.pct}%`} />
              <Text style={{ fontSize: 12 }}>{fmt(r.total)} of {fmt(r.max_amount)} {r.unit}</Text>{r.over && <Tag color="red" style={{ marginLeft: 6 }}>over</Tag>}</div>) },
          { title: 'Not counted', render: (_, r) => (r.uncounted.length ? <Text type="secondary" style={{ fontSize: 12 }}>{r.uncounted.join('; ')}</Text> : '-') },
          { title: 'Source', dataIndex: 'source' },
          { title: '', render: (_, r) => d?.can_manage && <Space><Button size="small" onClick={() => openEdit(r)}>Edit</Button>
            <Popconfirm title="Delete this limit?" onConfirm={() => apiDelete(`/chem/store-limits/${r.id}`).then(load).catch((e) => message.error(err(e)))}><Button size="small" danger>Delete</Button></Popconfirm></Space> },
        ]} />
      <Modal open={!!edit} title={edit?.id ? 'Edit limit' : 'Add a store limit'} onCancel={() => setEdit(null)} onOk={save} okText="Save" destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="location" label="Store" rules={[{ required: true, min: 2 }]}>
            <Select showSearch options={(d?.locations || []).map((l) => ({ value: l, label: l }))} placeholder="Choose a store from the register" />
          </Form.Item>
          <Form.Item name="family" label="Hazard type"><Select options={[{ value: 'any', label: 'All chemicals' }, ...(d?.families || []).map((f) => ({ value: f, label: f }))]} /></Form.Item>
          <Row gutter={8}>
            <Col span={14}><Form.Item name="max_amount" label="Largest amount allowed" rules={[{ required: true }]}><InputNumber min={0.001} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={10}><Form.Item name="dim" label="In"><Select options={[{ value: 'volume', label: 'litres' }, { value: 'mass', label: 'kilograms' }]} /></Form.Item></Col>
          </Row>
          <Form.Item name="source" label="Where the limit comes from"><Input maxLength={300} placeholder="e.g. Fire certificate 2026, storage licence no. 123" /></Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

// ------------------------------------------------------------------ 4. reorders
export const ReorderButton = ({ item, size = 'middle', onDone, block }) => {
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const v = await form.validateFields().catch(() => null); if (!v) return;
    setBusy(true);
    try {
      const r = await apiPost(`/chem/items/${item.id}/reorder`, v);
      const blocks = (r.data.checks || []).filter((c) => c.level === 'block');
      if (blocks.length) message.warning(`Sent for approval with ${blocks.length} issue(s) to fix: ${blocks[0].text}`, 8); else message.success('Reorder sent for approval');
      setOpen(false); onDone && onDone(r.data);
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <>
      <Button size={size} block={block} icon={<ShoppingCartOutlined />} onClick={() => { form.setFieldsValue({ quantity: null, note: '' }); setOpen(true); }} data-testid="reorder-btn">Request a reorder</Button>
      <Modal open={open} title={`Reorder ${item.name}`} onCancel={() => setOpen(false)} onOk={save} okText="Send for approval" confirmLoading={busy} destroyOnClose>
        <Paragraph type="secondary" style={{ fontSize: 12 }}>A supervisor approves it in New chemical approval, with the same checks as a new chemical: storage, store limits, major-hazard thresholds, SDS date and CMR alternatives. When it arrives, record the delivery there and the stock goes up.</Paragraph>
        <Form form={form} layout="vertical">
          <Form.Item name="quantity" label={`How much (${item.unit || 'same unit as the register'})`} rules={[{ required: true }]}><InputNumber min={0.001} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="note" label="Note"><Input maxLength={500} placeholder="e.g. for the March production run" /></Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export const Reorders = ({ onTab }) => {
  const [d, setD] = useState(null);
  const load = useCallback(() => { apiGet('/chem/overview').then((r) => setD(r.data)).catch((e) => message.error(err(e))); }, []);
  useEffect(() => { load(); }, [load]);
  const rows = d?.part6?.low_stock || [];
  return (
    <Card style={{ borderRadius: 16 }} data-testid="reorders">
      <Space wrap style={{ width: '100%', justifyContent: 'space-between', marginBottom: 8 }}>
        <Title level={5} style={{ margin: 0 }}>Low stock and reorders</Title>
        <Button onClick={() => onTab && onTab('approval')}>Open New chemical approval</Button>
      </Space>
      <Note>Chemicals at or below the reorder level set in the register. A reorder goes through New chemical approval so it gets the same checks before it is bought.</Note>
      <Table rowKey="id" size="small" loading={!d} dataSource={rows} pagination={false} scroll={{ x: 640 }}
        locale={{ emptyText: <Empty description="Nothing is at its reorder level. Set reorder levels in the chemical register." /> }}
        columns={[
          { title: 'Chemical', render: (_, r) => <div><Text strong>{r.name}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{r.location || 'no location'}</Text></div></div> },
          { title: 'In stock', render: (_, r) => <Text type="danger">{fmt(r.quantity)} {r.unit || ''}</Text> },
          { title: 'Reorder level', render: (_, r) => `${fmt(r.min_quantity)} ${r.unit || ''}` },
          { title: '', render: (_, r) => (r.request ? <Tag color={r.request.status === 'approved' ? 'blue' : 'gold'}>Reorder {r.request.status} (#{r.request.id})</Tag> : <ReorderButton size="small" item={r} onDone={load} />) },
        ]} />
    </Card>
  );
};

// ------------------------------------------------------------------ 5. exposure monitoring plan
const STATE = { overdue: ['red', 'Overdue'], due_soon: ['gold', 'Due soon'], ok: ['green', 'Planned'], inactive: ['default', 'Paused'] };
export const ExposurePlan = ({ register }) => {
  const [d, setD] = useState(null);
  const [edit, setEdit] = useState(null);
  const [form] = Form.useForm();
  const people = usePeople();
  const load = useCallback(() => { apiGet('/chem/exposure-plans').then((r) => setD(r)).catch((e) => message.error(err(e))); }, []);
  useEffect(() => { load(); }, [load]);
  const openEdit = (r) => {
    setEdit(r || {});
    form.setFieldsValue(r ? { ...r, first_due: r.first_due ? dayjs(r.first_due) : null } : { kind: 'twa', interval_months: 12, active: true });
  };
  const save = async () => {
    const v = await form.validateFields().catch(() => null); if (!v) return;
    const body = { ...v, first_due: v.first_due ? v.first_due.format('YYYY-MM-DD') : null };
    try { if (edit.id) await apiPut(`/chem/exposure-plans/${edit.id}`, body); else await apiPost('/chem/exposure-plans', body); message.success('Saved'); setEdit(null); load(); } catch (e) { message.error(err(e)); }
  };
  return (
    <Card style={{ borderRadius: 16 }} data-testid="exposure-plan">
      <Space wrap style={{ width: '100%', justifyContent: 'space-between', marginBottom: 8 }}>
        <Title level={5} style={{ margin: 0 }}><CloudOutlined /> Air monitoring plan</Title>
        {d?.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => openEdit(null)}>Plan sampling</Button>}
      </Space>
      <Note>When each exposure group is next sampled. The date moves on by itself when a result is recorded in Exposure monitoring for the same group and substance; a result over the limit brings the next sample forward to 3 months. Reminders go to supervisors 14 days before. {d?.note}</Note>
      <Table rowKey="id" size="small" loading={!d} dataSource={d?.data || []} pagination={{ pageSize: 20, showSizeChanger: false }} scroll={{ x: 820 }}
        locale={{ emptyText: <Empty description="No sampling planned yet" /> }}
        columns={[
          { title: 'Exposure group', render: (_, r) => <div><Text strong>{r.seg}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{r.substance} · {r.kind === 'twa' ? '8-hour TWA' : '15-minute STEL'}</Text></div></div> },
          { title: 'Last result', render: (_, r) => (r.last ? <span>{fmt(r.last.value)} {r.last.unit} <Text type={r.last.result === 'over' ? 'danger' : 'secondary'}>({Math.round(100 * r.last.ratio)}% of limit)</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{day(r.last.sampled_on)} · {r.samples} result(s)</Text></div></span> : <Text type="secondary">none yet</Text>) },
          { title: 'Every', render: (_, r) => <span>{r.interval_months} months{r.suggested_months && r.suggested_months !== r.interval_months ? <div><Text type="secondary" style={{ fontSize: 12 }}>suggested {r.suggested_months}</Text></div> : null}</span> },
          { title: 'Next sample', render: (_, r) => <span><Tag color={STATE[r.state][0]}>{STATE[r.state][1]}</Tag>{day(r.next_due)}{r.resample_after_over && <div><Text type="danger" style={{ fontSize: 12 }}>last result over the limit: re-sample after fixing controls</Text></div>}</span> },
          { title: 'Owner', dataIndex: 'owner' },
          { title: '', render: (_, r) => d?.can_manage && <Space><Button size="small" onClick={() => openEdit(r)}>Edit</Button>
            <Popconfirm title="Delete this plan? Results stay in Exposure monitoring." onConfirm={() => apiDelete(`/chem/exposure-plans/${r.id}`).then(load).catch((e) => message.error(err(e)))}><Button size="small" danger>Delete</Button></Popconfirm></Space> },
        ]} />
      {!!d?.suggestions?.length && (
        <Card size="small" title="Suggested from your results and risk assessments" style={{ borderRadius: 10, marginTop: 12 }}>
          <List size="small" dataSource={d.suggestions} renderItem={(s) => (
            <List.Item actions={[<Button key="a" size="small" onClick={() => { openEdit(null); form.setFieldsValue({ ...s }); }}>Plan it</Button>]}>
              <div><Text strong>{s.seg}</Text> · {s.substance} · every {s.interval_months} months<div><Text type="secondary" style={{ fontSize: 12 }}>{s.why}</Text></div></div>
            </List.Item>
          )} />
        </Card>
      )}
      <Modal open={!!edit} title={edit?.id ? 'Edit sampling plan' : 'Plan air sampling'} onCancel={() => setEdit(null)} onOk={save} okText="Save" destroyOnClose={false} width={Math.min(620, window.innerWidth - 24)}>
        <Form form={form} layout="vertical">
          <Row gutter={8}>
            <Col xs={24} md={12}><Form.Item name="seg" label="Exposure group" rules={[{ required: true, min: 2 }]}><Input maxLength={120} placeholder="e.g. Paint shop sprayers" /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="substance" label="Substance" rules={[{ required: true, min: 2 }]}>
              <AutoComplete options={[...new Set((register || []).map((i) => i.name))].map((n) => ({ value: n }))} maxLength={200}
                filterOption={(i, o) => String(o.value).toLowerCase().includes(i.toLowerCase())} placeholder="From the register or type a name" />
            </Form.Item></Col>
            <Col xs={12} md={8}><Form.Item name="kind" label="Measure"><Select options={[{ value: 'twa', label: '8-hour TWA' }, { value: 'stel', label: '15-minute STEL' }]} /></Form.Item></Col>
            <Col xs={12} md={8}><Form.Item name="interval_months" label="Every (months)" rules={[{ required: true }]}><InputNumber min={1} max={60} style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={24} md={8}><Form.Item name="first_due" label="First sample by"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="owner_id" label="Owner"><Select allowClear showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="active" label="Active" valuePropName="checked"><Switch /></Form.Item></Col>
            <Col xs={24}><Form.Item name="method" label="Method"><Input maxLength={500} placeholder="e.g. personal pump, charcoal tube, accredited lab" /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </Card>
  );
};

// ------------------------------------------------------------------ 6. substitution reviews
const OUTCOME = { better: ['green', 'Safer and workable'], trial: ['blue', 'Being tried'], not_suitable: ['default', 'Not suitable'] };
const SubDrawer = ({ row, decisions, people, canManage, onClose, onSaved }) => {
  const [alts, setAlts] = useState(row.alternatives || []);
  const [reason, setReason] = useState(row.reason || '');
  const [owner, setOwner] = useState(row.owner_id || null);
  const [dec, setDec] = useState(row.decision !== 'pending' ? row.decision : undefined);
  const [note, setNote] = useState('');
  const put = async (body, msg) => {
    try { const r = await apiPut(`/chem/substitutions/${row.id}`, body); message.success(msg); onSaved(r.data); } catch (e) { message.error(err(e)); }
  };
  const editable = canManage && row.status === 'open';
  return (
    <Drawer open onClose={onClose} width={Math.min(640, window.innerWidth)} title={`Substitution review: ${row.name}`}>
      <Paragraph><Text strong>Hazards:</Text> {row.hazards.join(', ')}{row.review_due ? <><br /><Text strong>Review by:</Text> {day(row.review_due)}</> : null}</Paragraph>
      <Form layout="vertical">
        <Form.Item label="Why it is used"><Input.TextArea disabled={!editable} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} autoSize={{ minRows: 2 }} /></Form.Item>
        <Form.Item label="Alternatives looked at">
          {alts.map((a, i) => (
            <Row gutter={6} key={i} style={{ marginBottom: 6 }}>
              <Col span={8}><Input disabled={!editable} value={a.name} placeholder="Alternative" onChange={(e) => setAlts(alts.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} /></Col>
              <Col span={9}><Input disabled={!editable} value={a.note} placeholder="What was found" onChange={(e) => setAlts(alts.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))} /></Col>
              <Col span={7}><Select disabled={!editable} style={{ width: '100%' }} value={a.outcome} onChange={(v) => setAlts(alts.map((x, j) => (j === i ? { ...x, outcome: v } : x)))}
                options={Object.entries(OUTCOME).map(([k, [, l]]) => ({ value: k, label: l }))} /></Col>
            </Row>
          ))}
          {editable && <Button size="small" icon={<PlusOutlined />} onClick={() => setAlts([...alts, { name: '', note: '', outcome: 'trial' }])}>Add an alternative</Button>}
        </Form.Item>
        <Form.Item label="Owner"><Select disabled={!editable} allowClear showSearch optionFilterProp="label" value={owner} onChange={setOwner} options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>
      </Form>
      {editable && <Button onClick={() => put({ reason, alternatives: alts, owner_id: owner }, 'Saved')} style={{ marginBottom: 16 }}>Save</Button>}
      {row.status !== 'open' && (
        <Alert type={row.decision === 'keep' ? 'warning' : 'success'} showIcon style={{ marginBottom: 12 }} message={row.decision_name}
          description={<span>{row.decision_note}<br /><Text type="secondary">{row.decided_by}, {day(row.decided_at)}</Text></span>} />
      )}
      {editable && (
        <Card size="small" title="Decision" style={{ borderRadius: 10 }}>
          <Select style={{ width: '100%', marginBottom: 8 }} placeholder="Choose" value={dec} onChange={setDec} options={Object.entries(decisions || {}).map(([k, l]) => ({ value: k, label: l }))} />
          <Input.TextArea placeholder="Why (at least 10 characters)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} />
          <Button type="primary" style={{ marginTop: 8 }} disabled={!dec} onClick={() => put({ reason, alternatives: alts, owner_id: owner, action: 'decide', decision: dec, note }, 'Decision recorded')}>Record the decision</Button>
          <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 6 }}>Keep: reviewed again in 12 months. Replace, reduce or stop: checked in 3 months; raise a CAPA from the chemical overview to put it into action.</Paragraph>
        </Card>
      )}
      {canManage && row.status === 'decided' && row.decision !== 'keep' && <Button type="primary" onClick={() => put({ action: 'done' }, 'Marked done')} style={{ marginRight: 8 }}>Change made: mark done</Button>}
      {canManage && row.status !== 'open' && <Button onClick={() => put({ action: 'reopen' }, 'Reopened')}>Review again</Button>}
    </Drawer>
  );
};

export const Substitution = () => {
  const [d, setD] = useState(null);
  const [view, setView] = useState(null);
  const people = usePeople();
  const load = useCallback(() => { apiGet('/chem/substitutions').then((r) => setD(r)).catch((e) => message.error(err(e))); }, []);
  useEffect(() => { load(); }, [load]);
  const start = async (c) => {
    try { const r = await apiPost('/chem/substitutions', { item_id: c.item_id, review_due: dayjs().add(3, 'month').format('YYYY-MM-DD') }); load(); setView(r.data); } catch (e) { message.error(err(e)); }
  };
  const ST = { open: ['gold', 'Open'], decided: ['blue', 'Decided'], done: ['green', 'Done'], overdue: ['red', 'Review overdue'] };
  return (
    <Card style={{ borderRadius: 16 }} data-testid="substitution">
      <Title level={5} style={{ marginTop: 0 }}><SwapOutlined /> Substitution reviews</Title>
      <Note>{d?.note}</Note>
      {!!d?.candidates?.length && (
        <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={`${d.candidates.length} high-hazard chemical(s) without a review`}
          description={<List size="small" dataSource={d.candidates} renderItem={(c) => (
            <List.Item actions={d.can_manage ? [<Button key="s" size="small" onClick={() => start(c)}>Start a review</Button>] : []}>
              <div><Text strong>{c.name}</Text> {c.cmr && <Tag color="red">CMR</Tag>}<div><Text type="secondary" style={{ fontSize: 12 }}>{c.why}</Text></div></div>
            </List.Item>
          )} />} />
      )}
      <Table rowKey="id" size="small" loading={!d} dataSource={d?.data || []} pagination={{ pageSize: 20, showSizeChanger: false }} scroll={{ x: 720 }}
        onRow={(r) => ({ onClick: () => setView(r), style: { cursor: 'pointer' } })} locale={{ emptyText: <Empty description="No reviews yet" /> }}
        columns={[
          { title: 'Chemical', render: (_, r) => <div><Text strong>{r.name}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{r.hazards.join(' ')}</Text></div></div> },
          { title: 'Alternatives', render: (_, r) => (r.alternatives.length ? r.alternatives.map((a) => <Tag key={a.name} color={OUTCOME[a.outcome]?.[0]}>{a.name}</Tag>) : <Text type="secondary">none yet</Text>) },
          { title: 'Decision', render: (_, r) => r.decision_name },
          { title: 'Status', render: (_, r) => <span><Tag color={ST[r.state]?.[0]}>{ST[r.state]?.[1]}</Tag>{r.review_due ? day(r.review_due) : ''}</span> },
          { title: 'Owner', dataIndex: 'owner' },
        ]} />
      {view && <SubDrawer key={view.id + view.status} row={view} decisions={d?.decisions} people={people} canManage={d?.can_manage} onClose={() => setView(null)} onSaved={(r) => { setView(r); load(); }} />}
    </Card>
  );
};

// ------------------------------------------------------------------ 7. SDS requests to suppliers
export const SdsRequests = () => {
  const [d, setD] = useState(null);
  const [emails, setEmails] = useState({});
  const [sel, setSel] = useState([]);
  const [busy, setBusy] = useState(false);
  const [st, setSt] = useState(null);
  const load = useCallback(() => {
    apiGet('/chem/sds-requests').then((r) => { setD(r); setSt(r.settings); const e = {}; r.data.forEach((x) => { e[x.id] = x.supplier_email; }); setEmails(e); }).catch((e) => message.error(err(e)));
  }, []);
  useEffect(() => { load(); }, [load]);
  const saveEmail = async (id) => {
    try { await apiPut('/chem/sds-requests', { sheet_id: id, supplier_email: emails[id] || '' }); message.success('Saved'); load(); } catch (e) { message.error(err(e)); }
  };
  const saveSettings = async (patch) => {
    try { const r = await apiPut('/chem/sds-requests', { ...st, ...patch }); setSt(r.settings); message.success('Saved'); } catch (e) { message.error(err(e)); }
  };
  const send = async (body) => {
    setBusy(true);
    try {
      const r = await apiPost('/chem/sds-requests', body);
      const x = r.data;
      message.info(`${x.sent.length} sent${x.no_email.length ? `, ${x.no_email.length} without a supplier e-mail` : ''}${x.skipped_recent.length ? `, ${x.skipped_recent.length} asked in the last 7 days` : ''}${x.failed.length ? `, ${x.failed.length} failed` : ''}`, 6);
      setSel([]); load();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  if (!d) return <Card style={{ borderRadius: 16 }}><Spin /></Card>;
  return (
    <Card style={{ borderRadius: 16 }} data-testid="sds-requests">
      <Title level={5} style={{ marginTop: 0 }}><MailOutlined /> Ask suppliers for the latest SDS</Title>
      <Note>Sheets whose review date is past or within 30 days. Each e-mail names your company and asks the supplier to reply to your address with the latest version. Up to 20 e-mails a day; the same sheet is not asked twice within a week (30 days for automatic requests).</Note>
      {d.can_manage && st && (
        <Card size="small" style={{ borderRadius: 10, marginBottom: 12 }} title="Automatic requests">
          <Space wrap align="center">
            <Switch checked={!!st.sds_auto_request} onChange={(v) => saveSettings({ sds_auto_request: v })} data-testid="sds-auto" />
            <Text>E-mail the supplier by itself</Text>
            <InputNumber min={0} max={60} value={st.sds_days_ahead} onChange={(v) => setSt({ ...st, sds_days_ahead: v })} style={{ width: 80 }} />
            <Text>days before the review date. Replies go to</Text>
            <Input style={{ width: 260 }} placeholder="hse@yourcompany.com" value={st.sds_reply_to} onChange={(e) => setSt({ ...st, sds_reply_to: e.target.value })} />
            <Button onClick={() => saveSettings({})}>Save</Button>
          </Space>
          <Paragraph type="secondary" style={{ fontSize: 12, margin: '6px 0 0' }}>Off by default. When the new sheet arrives, upload it to Safety data sheets as a new version, or mark the sheet as reviewed if the supplier says it is still current.</Paragraph>
        </Card>
      )}
      <Table rowKey="id" size="small" dataSource={d.data} pagination={{ pageSize: 25, showSizeChanger: false }} scroll={{ x: 820 }}
        rowSelection={d.can_manage ? { selectedRowKeys: sel, onChange: setSel } : undefined}
        locale={{ emptyText: <Empty description="No SDS reviews due in the next 30 days" /> }}
        columns={[
          { title: 'Product', render: (_, r) => <div><Text strong>{r.product_name}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{r.supplier || 'supplier not set'}{r.revision_date ? ` · sheet dated ${day(r.revision_date)}` : ''}</Text></div></div> },
          { title: 'Review', render: (_, r) => <Tag color={r.days_left < 0 ? 'red' : 'gold'}>{r.days_left < 0 ? `${-r.days_left} days overdue` : `in ${r.days_left} days`}</Tag> },
          { title: 'Supplier e-mail', width: 300, render: (_, r) => (d.can_manage
            ? <Space.Compact style={{ width: '100%' }}><Input value={emails[r.id]} placeholder="sds@supplier.com" onChange={(e) => setEmails({ ...emails, [r.id]: e.target.value })} /><Button onClick={() => saveEmail(r.id)}>Save</Button></Space.Compact>
            : r.supplier_email || '-') },
          { title: 'Last asked', render: (_, r) => (r.last_asked ? day(r.last_asked) : <Text type="secondary">never</Text>) },
        ]} />
      {d.can_manage && (
        <Space style={{ marginTop: 10 }}>
          <Button type="primary" icon={<MailOutlined />} loading={busy} disabled={!sel.length} onClick={() => send({ sheet_ids: sel })}>E-mail {sel.length} selected</Button>
          <Button loading={busy} onClick={() => send({ all: true })} data-testid="sds-send-all">E-mail all due</Button>
        </Space>
      )}
    </Card>
  );
};

// ------------------------------------------------------------------ scan page additions
export const ScanExtras = ({ d, token, onChanged }) => {
  const [qty, setQty] = useState(d.item?.quantity ?? null);
  const [busy, setBusy] = useState(null);
  const it = d.item;
  const count = async (s) => {
    setBusy(s.id);
    try { const r = await apiPost(`/chem/stocktakes/${s.id}/scan`, { token, counted_qty: qty }); message.success(r.message, 5); onChanged(); } catch (e) { message.error(err(e)); } finally { setBusy(null); }
  };
  const limits = (d.limits || []).filter((l) => l.over || l.near);
  return (
    <>
      {(d.stocktakes || []).map((s) => (
        <Card key={s.id} size="small" style={{ borderRadius: 14, marginBottom: 12, borderColor: '#91caff' }} title={<span><DashboardOutlined /> Stocktake: {s.location}</span>}
          extra={<Text type="secondary">{s.progress}% counted</Text>} data-testid="scan-stocktake">
          {s.counted ? <Alert type="success" showIcon message="Already counted in this stocktake. Count again to replace the amount." style={{ marginBottom: 8 }} /> : null}
          <Space.Compact style={{ width: '100%' }}>
            <InputNumber size="large" min={0} value={qty} onChange={setQty} style={{ width: '100%' }} addonAfter={it.unit || ''} placeholder="Amount in the container" />
            <Button size="large" type="primary" loading={busy === s.id} onClick={() => count(s)}>Count for this stocktake</Button>
          </Space.Compact>
        </Card>
      ))}
      {limits.map((l) => (
        <Alert key={l.id} type={l.over ? 'error' : 'warning'} showIcon style={{ marginBottom: 8 }}
          message={`${l.location}: ${fmt(l.total)} of ${fmt(l.max_amount)} ${l.unit} ${l.family === 'any' ? 'of chemicals' : l.family.toLowerCase()} (${l.pct}% of the store limit)`} />
      ))}
      {it.status === 'in_use' && (d.reorder
        ? <Alert type="info" showIcon style={{ marginBottom: 12 }} message={`Reorder ${d.reorder.status} (request #${d.reorder.id})`} />
        : d.low_stock ? <div style={{ marginBottom: 12 }}><Alert type="warning" showIcon message="Low stock" style={{ marginBottom: 8 }} /><ReorderButton block size="large" item={it} onDone={onChanged} /></div> : null)}
    </>
  );
};

export default Stocktake;
