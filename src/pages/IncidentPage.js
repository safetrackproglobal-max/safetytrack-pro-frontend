// src/pages/IncidentPage.js
import React, { useEffect, useState, startTransition } from "react";
import { Card, Button, List, Modal, Typography, Tag, Spin, Tabs, message, Space, Statistic, Row, Col, Badge, Form, Input, Select, DatePicker } from "antd";
import { useHistory } from "react-router-dom";
import { apiGet, apiPut } from "../services/api";
import { PlusOutlined, WarningOutlined, CheckCircleOutlined, ClockCircleOutlined, FireOutlined, EyeOutlined } from '@ant-design/icons';
import { hospitalService } from "../services/hospitalService";
import BiohazardIncidentForm from "../components/hospital/BiohazardIncidentForm";
import IncidentList from "../components/incident/IncidentList";
import IncidentAnalytics from "../components/incident/IncidentAnalytics";
import { reportIncident, flushIncidents, waiting } from "../services/incidentOutbox";

const { TabPane } = Tabs;
const { Title, Text } = Typography;

const cap = (s) => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1).replace(/_/g, ' ') : s);
const STATUS = { reported: 'Reported', open: 'Open', investigating: 'Under Investigation', under_investigation: 'Under Investigation', resolved: 'Resolved', closed: 'Closed' };
// Company incident rows use lower-case fields; map them to the shape this page renders.
const companyRow = (i) => ({
  ...i,
  type: i.title || cap(i.incident_type),
  category: cap(i.incident_type),
  severity: cap(i.severity),
  status: STATUS[(i.status || '').toLowerCase()] || cap(i.status),
  department: i.project_name || i.department || i.location,
  reported_by: i.reporter_name || i.reported_by,
  rootCause: i.root_cause,
});

function CompanyIncidentForm({ onDone }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const submit = async (v) => {
    setSaving(true);
    try {
      const r = await reportIncident({ ...v, date_occurred: v.date_occurred ? v.date_occurred.toISOString() : undefined });
      if (r.queued) message.warning('No signal: the report is saved on this device and will be sent when you are back online.', 6);
      else message.success('Incident reported');
      onDone();
    } catch (e) {
      message.error(e?.response?.data?.error || 'Could not report the incident');
    }
    setSaving(false);
  };
  return (
    <Form form={form} layout="vertical" onFinish={submit} initialValues={{ type: 'safety', severity: 'Medium' }}>
      <Form.Item name="title" label="What happened (short title)" rules={[{ required: true, max: 200 }]}><Input /></Form.Item>
      <Row gutter={12}>
        <Col span={8}><Form.Item name="type" label="Type"><Select options={['safety', 'environmental', 'health', 'equipment', 'fire', 'electrical', 'chemical', 'security', 'other'].map((t) => ({ value: t, label: cap(t) }))} /></Form.Item></Col>
        <Col span={8}><Form.Item name="severity" label="Severity"><Select options={['Low', 'Medium', 'High', 'Critical'].map((t) => ({ value: t, label: t }))} /></Form.Item></Col>
        <Col span={8}><Form.Item name="date_occurred" label="When"><DatePicker showTime style={{ width: '100%' }} disabledDate={(d) => d && d.toDate() > new Date()} /></Form.Item></Col>
      </Row>
      <Form.Item name="location" label="Where"><Input /></Form.Item>
      <Form.Item name="description" label="Description" rules={[{ required: true, min: 10, max: 5000 }]}><Input.TextArea rows={4} /></Form.Item>
      <Button type="primary" htmlType="submit" loading={saving} block>Report incident</Button>
    </Form>
  );
}

export default function IncidentPage({ hospitalId }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [activeTab, setActiveTab] = useState("simple-list");
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    resolved: 0,
    critical: 0
  });

  const history = useHistory();
  // Hospitals use adverse events; every other company uses its own incident register.
  const hid = hospitalId || (() => { try { return JSON.parse(localStorage.getItem('user') || '{}').hospital_id || null; } catch (e) { return null; } })();
  const companyMode = !hid;

  const fetchIncidents = async () => {
    setLoading(true);
    try {
      let incidentData;
      if (companyMode) {
        const r = await apiGet('/incidents', { params: { limit: 500 } });
        incidentData = (r?.incidents || r?.data || []).map(companyRow);
      } else {
        const data = await hospitalService.getAdverseEvents(hid);
        incidentData = Array.isArray(data) ? data : [];
      }
      setIncidents(incidentData);
      
      // Update stats
      setStats({
        total: incidentData.length,
        active: incidentData.filter(i => i.status !== 'Resolved' && i.status !== 'Closed').length,
        resolved: incidentData.filter(i => i.status === 'Resolved' || i.status === 'Closed').length,
        critical: incidentData.filter(i => i.severity === 'Critical' || i.severity === 'Severe').length
      });
    } catch (error) {
      console.error('Error fetching incidents:', error);
      message.error('Failed to load incidents');
      setIncidents([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchIncidents();
    // eslint-disable-next-line
  }, [hospitalId]);

  // reports saved without signal: send them now and whenever the connection comes back
  const [outbox, setOutbox] = useState(waiting().length);
  useEffect(() => {
    const send = async () => {
      if (!waiting().length) return;
      const r = await flushIncidents();
      setOutbox(waiting().length);
      if (r.sent) { message.success(`${r.sent} report(s) saved offline have been sent`); fetchIncidents(); }
      if (r.rejected.length) message.error(`A saved report was refused: ${r.rejected[0]}`);
    };
    send();
    window.addEventListener('online', send);
    return () => window.removeEventListener('online', send);
    // eslint-disable-next-line
  }, []);

  const handleResolveIncident = async (incidentId) => {
    try {
      if (companyMode) await apiPut(`/incidents/${incidentId}`, { status: 'resolved' });
      else await hospitalService.resolveAdverseEvent(incidentId);
      message.success('Incident resolved successfully');
      fetchIncidents();
    } catch (error) {
      console.error('Error resolving incident:', error);
      message.error('Failed to resolve incident');
    }
  };

  return (
    <Card
      title={
        <Space>
          <WarningOutlined style={{ color: '#cf1322' }} />
          <span>Incident Management</span>
        </Space>
      }
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
          Report Incident
        </Button>
      }
    >
      {outbox > 0 && <Badge.Ribbon text="offline" color="orange"><Card size="small" style={{ marginBottom: 12 }}><Text>{outbox} report(s) saved on this device, waiting for signal. They are sent automatically.</Text></Card></Badge.Ribbon>}
      {/* Stats Row */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card size="small">
            <Statistic title="Total Incidents" value={stats.total} prefix={<WarningOutlined />} valueStyle={{ color: '#1890ff' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic title="Active" value={stats.active} prefix={<ClockCircleOutlined />} valueStyle={{ color: '#faad14' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic title="Resolved" value={stats.resolved} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic title="Critical" value={stats.critical} prefix={<FireOutlined />} valueStyle={{ color: '#cf1322' }} />
          </Card>
        </Col>
      </Row>

      <Tabs activeKey={activeTab} onChange={setActiveTab}>
        {/* Original simple list view */}
        <TabPane tab="Simple View" key="simple-list">
          <List
            dataSource={incidents}
            loading={loading}
            renderItem={incident => (
              <List.Item
                actions={[
                  <Button type="link" icon={<EyeOutlined />} onClick={() => (companyMode ? startTransition(() => history.push(`/investigation-workspace/${incident.id}`)) : setSelected(incident))}>
                    {companyMode ? 'Investigate' : 'View'}
                  </Button>,
                  incident.status !== 'Resolved' && incident.status !== 'Closed' && (
                    <Button type="link" onClick={() => handleResolveIncident(incident.id)}>
                      Resolve
                    </Button>
                  )
                ].filter(Boolean)}
              >
                <List.Item.Meta
                  title={
                    <Space>
                      <span>{incident.type || incident.title || 'Untitled'}</span>
                      <Tag color={
                        incident.severity === "Critical" ? "red" : 
                        incident.severity === "Severe" ? "orange" : 
                        incident.severity === "Moderate" ? "gold" : 
                        "green"
                      }>
                        {incident.severity || 'N/A'}
                      </Tag>
                      <Badge status={
                        incident.status === 'Resolved' || incident.status === 'Closed' ? 'success' : 
                        incident.status === 'Under Investigation' ? 'processing' : 
                        'warning'
                      } text={incident.status || 'N/A'} />
                    </Space>
                  }
                  description={
                    <Space direction="vertical" size="small">
                      <span><b>Type:</b> {incident.category || incident.type || 'N/A'} | <b>{companyMode ? 'Where' : 'Department'}:</b> {incident.department || 'N/A'}{incident.incident_number ? ` | ${incident.incident_number}` : ''}</span>
                      <span><b>Date:</b> {incident.date && new Date(incident.date).toLocaleDateString() || incident.date_occurred && new Date(incident.date_occurred).toLocaleDateString() || 'N/A'}</span>
                      {incident.description && <Text type="secondary" ellipsis>{incident.description}</Text>}
                    </Space>
                  }
                />
              </List.Item>
            )}
          />
        </TabPane>

        {/* Advanced list view (hospital adverse events only) */}
        {!companyMode && <TabPane tab="Advanced List" key="advanced-list">
          <IncidentList
            hospitalId={hid}
            onViewIncident={(id) => {
              const incident = incidents.find(inc => inc.id === id);
              setSelected(incident);
            }}
            onResolveIncident={handleResolveIncident}
          />
        </TabPane>}

        {/* Analytics tab */}
        {!companyMode && <TabPane tab="Analytics" key="analytics">
          <IncidentAnalytics hospitalId={hid} />
        </TabPane>}
      </Tabs>

      {/* Report Incident Modal */}
      <Modal
        title="Report Incident"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        destroyOnClose
        width={700}
      >
        {companyMode ? (
          <CompanyIncidentForm onDone={() => { setModalOpen(false); setOutbox(waiting().length); fetchIncidents(); }} />
        ) : (
          <BiohazardIncidentForm
            departmentId={null}
            onIncidentReported={() => {
              setModalOpen(false);
              fetchIncidents();
            }}
            onClose={() => setModalOpen(false)}
          />
        )}
      </Modal>
      
      {/* View Incident Modal */}
      <Modal
        title={selected ? selected.type || selected.title || 'Incident Details' : ''}
        open={!!selected}
        onCancel={() => setSelected(null)}
        footer={
          selected && selected.status !== 'Resolved' && selected.status !== 'Closed' ? (
            <Button type="primary" onClick={() => {
              handleResolveIncident(selected.id);
              setSelected(null);
            }}>
              Resolve Incident
            </Button>
          ) : null
        }
        width={600}
      >
        {selected && (
          <div>
            <Row gutter={[16, 16]}>
              <Col span={12}>
                <Text strong>Type:</Text> <Text>{selected.type || 'N/A'}</Text>
              </Col>
              <Col span={12}>
                <Text strong>Severity:</Text> {' '}
                <Tag color={
                  selected.severity === "Critical" ? "red" : 
                  selected.severity === "Severe" ? "orange" : 
                  selected.severity === "Moderate" ? "gold" : 
                  "green"
                }>
                  {selected.severity || 'N/A'}
                </Tag>
              </Col>
            </Row>
            <Row gutter={[16, 16]}>
              <Col span={12}>
                <Text strong>Status:</Text> {' '}
                <Badge status={
                  selected.status === 'Resolved' || selected.status === 'Closed' ? 'success' : 
                  selected.status === 'Under Investigation' ? 'processing' : 
                  'warning'
                } text={selected.status || 'N/A'} />
              </Col>
              <Col span={12}>
                <Text strong>Department:</Text> <Text>{selected.department || 'N/A'}</Text>
              </Col>
            </Row>
            <Row gutter={[16, 16]}>
              <Col span={12}>
                <Text strong>Date:</Text> <Text>{selected.date && new Date(selected.date).toLocaleString() || selected.date_occurred && new Date(selected.date_occurred).toLocaleString() || 'N/A'}</Text>
              </Col>
              <Col span={12}>
                <Text strong>Reported By:</Text> <Text>{selected.reported_by || selected.reportedBy || 'N/A'}</Text>
              </Col>
            </Row>
            <Row gutter={[16, 16]}>
              <Col span={24}>
                <Text strong>Location:</Text> <Text>{selected.location || 'N/A'}</Text>
              </Col>
            </Row>
            <Row gutter={[16, 16]}>
              <Col span={24}>
                <Text strong>Description:</Text>
                <div style={{ marginTop: 8, padding: 12, background: '#f5f5f5', borderRadius: 4 }}>
                  <Text>{selected.description || 'No description provided'}</Text>
                </div>
              </Col>
            </Row>
            {selected.actionTaken && (
              <Row gutter={[16, 16]}>
                <Col span={24}>
                  <Text strong>Action Taken:</Text>
                  <div style={{ marginTop: 8, padding: 12, background: '#f6ffed', borderRadius: 4 }}>
                    <Text>{selected.actionTaken}</Text>
                  </div>
                </Col>
              </Row>
            )}
            {selected.rootCause && (
              <Row gutter={[16, 16]}>
                <Col span={24}>
                  <Text strong>Root Cause:</Text>
                  <div style={{ marginTop: 8, padding: 12, background: '#fff7e6', borderRadius: 4 }}>
                    <Text>{selected.rootCause}</Text>
                  </div>
                </Col>
              </Row>
            )}
          </div>
        )}
      </Modal>
    </Card>
  );
}