// Settings > Roles (company administrators): custom roles with a level per area (none / view / edit / full),
// a base access level, identity-provider groups, and members. Enforced on the server for every request.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Drawer, Input, Popconfirm, Radio, Select, Space, Table, Tag, Typography, message } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import api from '../../services/api';

const { Text, Paragraph } = Typography;
const LEVEL_TEXT = { none: 'No access', view: 'View', edit: 'Add and change', full: 'Full (delete, approve)' };
const LEVEL_COLOR = { none: 'default', view: 'blue', edit: 'green', full: 'purple' };
const errOf = (e, d) => (e && e.response && e.response.data && e.response.data.error) || d;

export default function CompanyRoles() {
  const [meta, setMeta] = useState(null);
  const [roles, setRoles] = useState([]);
  const [edit, setEdit] = useState(null);          // role being edited (or new)
  const [members, setMembers] = useState([]);
  const [people, setPeople] = useState([]);
  const [pick, setPick] = useState([]);
  const load = useCallback(async () => {
    try {
      const [m, r] = await Promise.all([api.get('/enterprise/roles/areas'), api.get('/enterprise/roles')]);
      setMeta(m.data); setRoles(r.data.data);
    } catch (e) { message.error(errOf(e, 'Could not load roles.')); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const open = async (r) => {
    setEdit(r ? { ...r, groupsText: (r.idp_groups || []).join('\n') } : {
      name: '', description: '', base: 'worker', groupsText: '', permissions: Object.fromEntries((meta ? meta.areas : []).map((a) => [a.key, 'edit'])) });
    setPick([]);
    if (r) {
      try { const x = await api.get(`/enterprise/roles/${r.id}/members`); setMembers(x.data.data); } catch (e) { setMembers([]); }
    } else setMembers([]);
    try { const p = await api.get('/enterprise/people'); setPeople(p.data.data); } catch (e) { setPeople([]); }
  };
  const save = async () => {
    const body = { name: edit.name, description: edit.description, base: edit.base, permissions: edit.permissions,
      idp_groups: String(edit.groupsText || '').split(/\n|,/).map((x) => x.trim()).filter(Boolean) };
    try {
      const r = edit.id ? await api.put(`/enterprise/roles/${edit.id}`, body) : await api.post('/enterprise/roles', body);
      message.success('Role saved'); setEdit({ ...r.data.data, groupsText: (r.data.data.idp_groups || []).join('\n') }); load();
    } catch (e) { message.error(errOf(e, 'Could not save the role.')); }
  };
  const fromTemplate = async (key) => {
    try { await api.post('/enterprise/roles', { template: key }); message.success('Role added'); load(); }
    catch (e) { message.error(errOf(e, 'Could not add the role.')); }
  };
  const del = async (r) => { try { await api.delete(`/enterprise/roles/${r.id}`); load(); } catch (e) { message.error(errOf(e, 'Could not delete it.')); } };
  const changeMembers = async (add, remove) => {
    try { const x = await api.post(`/enterprise/roles/${edit.id}/members`, { add, remove }); setMembers(x.data.data); setPick([]); load(); }
    catch (e) { message.error(errOf(e, 'Could not change members.')); }
  };
  const setAll = (lvl) => setEdit({ ...edit, permissions: Object.fromEntries(meta.areas.map((a) => [a.key, lvl])) });
  if (!meta) return <Card loading />;
  return (
    <Card title="Roles" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>New role</Button>}>
      <Paragraph type="secondary">Give people a role that limits what they can see and change, area by area. A role only ever takes access away: the base level (worker, supervisor or manager) sets the most they can do. Company administrators always have full access. People without a role keep their normal access.</Paragraph>
      <Space wrap style={{ marginBottom: 12 }}>
        <Text>Start from:</Text>
        {meta.templates.map((t) => <Button key={t.key} size="small" onClick={() => fromTemplate(t.key)} disabled={roles.some((r) => r.name === t.name)}>{t.name}</Button>)}
      </Space>
      <Table size="small" rowKey="id" pagination={false} dataSource={roles} locale={{ emptyText: 'No roles yet' }}
        columns={[
          { title: 'Role', key: 'n', render: (_, r) => <span><b>{r.name}</b><br /><Text type="secondary" style={{ fontSize: 12 }}>{r.description}</Text></span> },
          { title: 'Base', dataIndex: 'base', render: (b) => (meta.bases.find((x) => x.key === b) || {}).label },
          { title: 'Access', key: 'a', render: (_, r) => {
            const c = {}; Object.values(r.permissions).forEach((v) => { c[v] = (c[v] || 0) + 1; });
            return <Space size={2} wrap>{['full', 'edit', 'view', 'none'].filter((k) => c[k]).map((k) => <Tag key={k} color={LEVEL_COLOR[k]}>{LEVEL_TEXT[k]}: {c[k]}</Tag>)}</Space>;
          } },
          { title: 'People', dataIndex: 'members', width: 80 },
          { title: 'IdP groups', key: 'g', render: (_, r) => (r.idp_groups || []).map((g) => <Tag key={g}>{g}</Tag>) },
          { title: '', key: 'x', width: 150, render: (_, r) => (
            <Space><Button size="small" onClick={() => open(r)}>Edit</Button>
              <Popconfirm title={`Delete "${r.name}"? Its ${r.members} people go back to their normal access.`} onConfirm={() => del(r)}><Button size="small" danger>Delete</Button></Popconfirm></Space>) }]} />
      <Drawer open={!!edit} onClose={() => setEdit(null)} width={760} title={edit && edit.id ? `Role: ${edit.name}` : 'New role'}
        extra={<Button type="primary" onClick={save} disabled={!edit || !String(edit.name || '').trim()}>Save</Button>}>
        {edit && (
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Input addonBefore="Name" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} aria-label="Role name" />
            <Input addonBefore="Description" value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
            <Space><Text>Base access:</Text>
              <Radio.Group value={edit.base} onChange={(e) => setEdit({ ...edit, base: e.target.value })} options={meta.bases.map((b) => ({ value: b.key, label: b.label }))} optionType="button" />
            </Space>
            <div>
              <Space style={{ marginBottom: 8 }}><Text strong>Access by area</Text><Text type="secondary">Set all:</Text>
                {['none', 'view', 'edit', 'full'].map((l) => <Button key={l} size="small" onClick={() => setAll(l)}>{LEVEL_TEXT[l]}</Button>)}</Space>
              <Table size="small" pagination={false} rowKey="key" dataSource={meta.areas}
                columns={[{ title: 'Area', dataIndex: 'label' },
                  { title: 'Access', key: 'l', render: (_, a) => (
                    <Radio.Group size="small" value={edit.permissions[a.key]} onChange={(e) => setEdit({ ...edit, permissions: { ...edit.permissions, [a.key]: e.target.value } })}
                      aria-label={`Access to ${a.label}`} options={['none', 'view', 'edit', 'full'].map((l) => ({ value: l, label: LEVEL_TEXT[l] }))} optionType="button" />) }]} />
            </div>
            <div>
              <Text strong>Identity-provider groups (optional)</Text>
              <Paragraph type="secondary" style={{ marginBottom: 4 }}>People who sign in with company SSO and belong to one of these groups get this role automatically. Use the group name or ID your provider sends (Entra ID sends group object IDs). One per line.</Paragraph>
              <Input.TextArea rows={2} value={edit.groupsText} onChange={(e) => setEdit({ ...edit, groupsText: e.target.value })} aria-label="IdP groups" />
            </div>
            {edit.id ? (
              <div>
                <Text strong>People with this role ({members.length})</Text>
                <Space style={{ display: 'flex', margin: '8px 0' }}>
                  <Select mode="multiple" showSearch optionFilterProp="label" style={{ minWidth: 420 }} placeholder="Add people" value={pick} onChange={setPick} aria-label="Add people"
                    options={people.filter((p) => !p.admin && !members.some((m) => m.id === p.id)).map((p) => ({ value: p.id, label: `${p.name || ''} (${p.email})${p.company_role ? ` · now: ${p.company_role}` : ''}` }))} />
                  <Button onClick={() => changeMembers(pick, [])} disabled={!pick.length}>Add</Button>
                </Space>
                <Table size="small" rowKey="id" pagination={{ pageSize: 20 }} dataSource={members}
                  columns={[{ title: 'Name', dataIndex: 'name' }, { title: 'Email', dataIndex: 'email' },
                    { title: 'Given by', dataIndex: 'source', render: (s) => (s === 'sso' ? <Tag color="blue">SSO group</Tag> : <Tag>admin</Tag>) },
                    { title: '', key: 'x', render: (_, m) => <Button size="small" onClick={() => changeMembers([], [m.id])}>Remove</Button> }]} />
              </div>
            ) : <Alert type="info" showIcon message="Save the role first, then add people to it." />}
          </Space>
        )}
      </Drawer>
    </Card>
  );
}
