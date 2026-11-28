// "Audit ready": choose the modules and a period, see the open points an auditor will ask about, download one PDF pack or a ZIP of CSVs.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { Alert, Button, Checkbox, Col, DatePicker, Empty, List, Modal, Radio, Row, Skeleton, Space, Tag, Tooltip, Typography, message } from 'antd';
import { AuditOutlined, DownloadOutlined, WarningOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import capaService, { capaErr } from '../../services/capaService';

const { Text, Paragraph } = Typography;
const RANGES = [['3 months', 3], ['6 months', 6], ['12 months', 12]];

export const AuditReadyModal = ({ open, onClose }) => {
  const history = useHistory();
  const [period, setPeriod] = useState([dayjs().subtract(12, 'month'), dayjs()]);
  const [mods, setMods] = useState(null);
  const [gaps, setGaps] = useState([]);
  const [picked, setPicked] = useState([]);
  const [format, setFormat] = useState('pdf');
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(null);
  const from = period[0].format('YYYY-MM-DD');
  const to = period[1].format('YYYY-MM-DD');

  const load = useCallback(() => {
    setMods(null);
    capaService.auditModules(from, to).then((r) => {
      setMods(r.data || []); setGaps(r.gaps || []); setDenied(null);
      setPicked((p) => (p.length ? p : (r.data || []).filter((m) => m.count > 0).map((m) => m.key)));
    }).catch((e) => { setMods([]); setDenied(capaErr(e)); });
  }, [from, to]);
  useEffect(() => { if (open) load(); }, [open, load]);

  const groups = useMemo(() => {
    const g = {};
    (mods || []).forEach((m) => { (g[m.group] = g[m.group] || []).push(m); });
    return Object.entries(g);
  }, [mods]);
  const toggleGroup = (items, on) => setPicked((p) => (on ? [...new Set([...p, ...items.map((m) => m.key)])] : p.filter((k) => !items.some((m) => m.key === k))));
  const make = async () => {
    if (!picked.length) { message.warning('Choose at least one module'); return; }
    setBusy(true);
    try {
      await capaService.auditPack({ modules: picked, from, to, format });
      message.success(format === 'zip' ? 'ZIP downloaded' : 'Audit pack downloaded');
    } catch (e) { message.error(e.message); } finally { setBusy(false); }
  };
  const go = (link) => { onClose(); history.push(link); };

  return (
    <Modal open={open} onCancel={onClose} width={860} title={<span><AuditOutlined /> Audit ready</span>} destroyOnClose
      footer={denied ? null : [
        <Radio.Group key="f" value={format} onChange={(e) => setFormat(e.target.value)} optionType="button" style={{ marginRight: 8 }}
          options={[{ value: 'pdf', label: 'PDF audit pack' }, { value: 'zip', label: 'ZIP of CSV files' }]} />,
        <Button key="go" type="primary" icon={<DownloadOutlined />} loading={busy} disabled={!picked.length} onClick={make}>
          Generate ({picked.length})
        </Button>]}>
      {denied ? <Alert type="info" showIcon message={denied} /> : (
        <>
          <Paragraph type="secondary" style={{ marginBottom: 8 }}>
            Pick what the auditor will look at. Every figure comes from your own records; registers marked "now" show how things stand today.
          </Paragraph>
          <Space wrap style={{ marginBottom: 12 }}>
            <DatePicker.RangePicker value={period} allowClear={false} onChange={(v) => v && setPeriod(v)} disabledDate={(d) => d.isAfter(dayjs())} />
            {RANGES.map(([label, m]) => <Button key={m} size="small" onClick={() => setPeriod([dayjs().subtract(m, 'month'), dayjs()])}>{label}</Button>)}
          </Space>
          {mods === null ? <Skeleton active /> : (
            <>
              {gaps.length > 0 ? (
                <Alert type="warning" showIcon icon={<WarningOutlined />} style={{ marginBottom: 12 }}
                  message={`${gaps.length} open point(s) an auditor will ask about`}
                  description={<List size="small" dataSource={gaps} renderItem={(g) => (
                    <List.Item style={{ padding: '2px 0' }} actions={g.link ? [<Button key="o" type="link" size="small" onClick={() => go(g.link)}>Open</Button>] : []}>
                      <Text><Text strong>{g.count}</Text> {g.text}</Text>
                    </List.Item>)} />} />
              ) : <Alert type="success" showIcon style={{ marginBottom: 12 }} message="No open points found in your records." />}
              <Space style={{ marginBottom: 8 }}>
                <Button size="small" onClick={() => setPicked(mods.map((m) => m.key))}>Select all</Button>
                <Button size="small" onClick={() => setPicked(mods.filter((m) => m.count > 0).map((m) => m.key))}>Only modules with records</Button>
                <Button size="small" onClick={() => setPicked([])}>Clear</Button>
              </Space>
              {mods.length === 0 ? <Empty /> : (
                <Row gutter={[12, 12]}>
                  {groups.map(([g, items]) => {
                    const all = items.every((m) => picked.includes(m.key));
                    return (
                      <Col xs={24} md={12} key={g}>
                        <div style={{ border: '1px solid #f0f0f0', borderRadius: 12, padding: 10 }}>
                          <Checkbox checked={all} indeterminate={!all && items.some((m) => picked.includes(m.key))} onChange={(e) => toggleGroup(items, e.target.checked)}>
                            <Text strong>{g}</Text>
                          </Checkbox>
                          <div style={{ marginTop: 6, paddingLeft: 22 }}>
                            {items.map((m) => (
                              <div key={m.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                                <Checkbox checked={picked.includes(m.key)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, m.key] : p.filter((k) => k !== m.key)))}>
                                  {m.label.replace(' (current state)', '')}
                                </Checkbox>
                                <span style={{ whiteSpace: 'nowrap' }}>
                                  {m.snapshot && <Tooltip title="Shows today's state, not the period"><Tag>now</Tag></Tooltip>}
                                  {m.personal && <Tooltip title="Contains personal data: share the pack only with the auditor"><Tag color="purple">personal</Tag></Tooltip>}
                                  <Text type={m.count ? undefined : 'secondary'}>{m.count === null ? '?' : m.count}</Text>
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </Col>
                    );
                  })}
                </Row>
              )}
            </>
          )}
        </>
      )}
    </Modal>
  );
};

const AuditReadyButton = ({ compact = false, type = 'default', size }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tooltip title={compact ? 'Audit ready: export an audit pack' : undefined}>
        <Button type={type} size={size} icon={<AuditOutlined />} onClick={() => setOpen(true)} aria-label="Audit ready">{compact ? null : 'Audit ready'}</Button>
      </Tooltip>
      {open && <AuditReadyModal open={open} onClose={() => setOpen(false)} />}
    </>
  );
};

export default AuditReadyButton;
