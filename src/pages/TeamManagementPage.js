// Team page (/team). Everyone in a company sees who is on the team. Company admins also see contact details and add
// people here (POST /admin/employees sends each new person a welcome e-mail with their sign-in details).
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Form, Input, Modal, Row, Space, Statistic, Table, Tag, Typography, message } from 'antd';
import { PlusOutlined, ReloadOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { errText } from '../utils/billingStage';

const { Title, Text, Paragraph } = Typography;
const when = (iso) => (iso ? new Date(`${iso.replace(/Z$/, '')}Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never');

function TeamManagementPage() {
  const [rows, setRows] = useState([]);
  const [company, setCompany] = useState(null);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [added, setAdded] = useState(null);
  const [form] = Form.useForm();

  const load = useCallback(async (q = '') => {
    setLoading(true); setError('');
    try {
      const { data } = await api.get('/team/members', { params: q ? { q } : {} });
      setRows(data.data || []);
      setCompany(data.company || null);
      setCanManage(!!data.can_manage);
    } catch (e) {
      setError(errText(e, 'Could not load your team.'));
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const addPerson = async () => {
    const v = await form.validateFields();
    setSaving(true);
    try {
      const { data } = await api.post('/admin/employees', {
        name: v.name.trim(), email: v.email.trim().toLowerCase(), position: (v.position || '').trim(),
        department: (v.department || '').trim(), phone: (v.phone || '').trim(),
      });
      setAdded({ name: v.name.trim(), email: v.email.trim().toLowerCase(), employeeId: data?.data?.employeeId });
      setOpen(false); form.resetFields();
      message.success('Team member added. A welcome e-mail with their sign-in details is on its way.');
      load(search);
    } catch (e) {
      message.error(errText(e, 'Could not add this person.'));
    } finally { setSaving(false); }
  };

  const active = rows.filter((r) => r.is_active).length;
  const admins = rows.filter((r) => r.is_admin).length;

  const columns = [
    {
      title: 'Name', dataIndex: 'name', key: 'name',
      render: (v, r) => (
        <Space>
          <UserOutlined />
          <span>{v || '(no name)'}</span>
          {r.is_me && <Tag>You</Tag>}
          {r.is_admin && <Tag color="blue">Admin</Tag>}
        </Space>
      ),
    },
    { title: 'Job title', dataIndex: 'job_title', key: 'job_title', render: (v) => v || <Text type="secondary">Not set</Text> },
    { title: 'Department', dataIndex: 'department', key: 'department', render: (v) => v || <Text type="secondary">Not set</Text> },
    ...(canManage ? [
      { title: 'E-mail', dataIndex: 'email', key: 'email' },
      { title: 'Last sign-in', dataIndex: 'last_login', key: 'last_login', render: when },
    ] : []),
    { title: 'Status', dataIndex: 'is_active', key: 'is_active', render: (v) => (v ? <Tag color="green">Active</Tag> : <Tag>Inactive</Tag>) },
  ];

  return (
    <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
      <Space align="center" style={{ justifyContent: 'space-between', width: '100%', marginBottom: 8 }} wrap>
        <div>
          <Title level={3} style={{ margin: 0 }}><TeamOutlined /> Team{company?.name ? ` - ${company.name}` : ''}</Title>
          <Text type="secondary">
            {canManage ? 'Everyone in your company account. Add people here; they get a welcome e-mail with their sign-in details.'
              : 'Everyone in your company account. Your company admin adds and removes people.'}
          </Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => load(search)}>Refresh</Button>
          {canManage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>Add team member</Button>}
        </Space>
      </Space>

      {error && <Alert type="error" showIcon message={error} style={{ margin: '12px 0' }} />}
      {added && (
        <Alert type="success" showIcon closable onClose={() => setAdded(null)} style={{ margin: '12px 0' }}
          message={`${added.name} was added`}
          description={`We sent a welcome e-mail to ${added.email}${added.employeeId ? ` with employee ID ${added.employeeId}` : ''} and a temporary password. Ask them to change the password after their first sign-in.`} />
      )}

      <Row gutter={16} style={{ margin: '16px 0' }}>
        <Col xs={8}><Card size="small"><Statistic title="People" value={rows.length} /></Card></Col>
        <Col xs={8}><Card size="small"><Statistic title="Active" value={active} /></Card></Col>
        <Col xs={8}><Card size="small"><Statistic title="Admins" value={admins} /></Card></Col>
      </Row>

      <Card>
        <Input.Search allowClear placeholder={canManage ? 'Search name, e-mail, job title or department' : 'Search name, job title or department'}
          value={search} onChange={(e) => setSearch(e.target.value)} onSearch={(v) => load(v)} style={{ maxWidth: 420, marginBottom: 16 }} />
        <Table rowKey="id" loading={loading} dataSource={rows} columns={columns} pagination={{ pageSize: 20, hideOnSinglePage: true }}
          scroll={{ x: true }} locale={{ emptyText: canManage ? 'No one yet. Use "Add team member" to invite your first colleague.' : 'No team members found.' }} />
        {canManage && (
          <Paragraph type="secondary" style={{ marginTop: 12, marginBottom: 0 }}>
            To change someone's details, switch them off or remove them, use <Link to="/admin/dashboard">Admin dashboard → Employees</Link>.
          </Paragraph>
        )}
      </Card>

      <Modal title="Add team member" open={open} onCancel={() => setOpen(false)} onOk={addPerson} okText="Add and send welcome e-mail" confirmLoading={saving} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Full name" rules={[{ required: true, whitespace: true, message: 'Enter their name' }, { max: 120 }]}>
            <Input autoComplete="off" />
          </Form.Item>
          <Form.Item name="email" label="Work e-mail" rules={[{ required: true, type: 'email', message: 'Enter a valid e-mail address' }]}>
            <Input autoComplete="off" />
          </Form.Item>
          <Form.Item name="position" label="Job title" rules={[{ max: 80 }]}><Input placeholder="e.g. Site supervisor" /></Form.Item>
          <Form.Item name="department" label="Department" rules={[{ max: 80 }]}><Input placeholder="e.g. Operations" /></Form.Item>
          <Form.Item name="phone" label="Phone (optional)" rules={[{ max: 30 }]}><Input /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default TeamManagementPage;
