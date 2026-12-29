// Company admin: choose which sections show in the menus (2026-12-29). Hiding tidies the menus only.
import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Row, Skeleton, Space, Switch, Typography, message } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import { MODULES, loadHidden, saveHidden } from '../../services/companyModules';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';

export default function CompanyModules() {
  const [hidden, setHidden] = useState(null);
  const [can, setCan] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { loadHidden(true).then((c) => { setHidden(c.hidden || []); setCan(!!c.can_manage); }); }, []);
  if (!hidden) return <Skeleton active />;
  const toggle = (k, show) => setHidden((h) => (show ? h.filter((x) => x !== k) : [...h, k]));
  const save = async () => {
    setBusy(true);
    try { const c = await saveHidden(hidden); setHidden(c.hidden || []); message.success('Sections saved for everyone in the company'); } catch (x) { message.error(err(x)); }
    setBusy(false);
  };
  return (
    <Card title="Sections shown in the menus" data-testid="company-modules"
      extra={can && <Button type="primary" icon={<SaveOutlined />} loading={busy} onClick={save}>Save</Button>}>
      <Paragraph type="secondary" style={{ marginTop: 0 }}>
        Switch off what your company does not use (for example mining or hospital), so the menus stay short for everyone. This only tidies the menus:
        nothing is deleted, and links to a hidden section still open. Dashboard, incidents, documents and settings always stay.
      </Paragraph>
      {!can && <Alert type="info" showIcon style={{ marginBottom: 12 }} message="Only a company admin can change these." />}
      <Row gutter={[24, 16]}>
        {MODULES.map((g) => (
          <Col xs={24} md={12} key={g.group}>
            <Text strong>{g.group}</Text>
            <Space direction="vertical" size={4} style={{ display: 'flex', marginTop: 6 }}>
              {g.items.map(([k, label]) => (
                <Space key={k}><Switch size="small" checked={!hidden.includes(k)} disabled={!can} onChange={(v) => toggle(k, v)} aria-label={label} /><Text>{label}</Text></Space>
              ))}
            </Space>
          </Col>
        ))}
      </Row>
      {hidden.length > 0 && <Text type="secondary" style={{ display: 'block', marginTop: 12 }}>{hidden.length} section(s) hidden.</Text>}
    </Card>
  );
}
