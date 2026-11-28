// Platform owner: the two signatures printed on practice-exam certificates. Stored privately on the server
// (not in the code, not at a public address) and embedded in each certificate; until uploaded, drawn marks are used.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Empty, Popconfirm, Row, Skeleton, Space, Tag, Typography, Upload, message } from 'antd';
import { DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import { apiDelete, apiGet, apiPost } from '../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.response?.data?.error || e?.data?.error || e?.message || 'Something went wrong';

const CertificateSignatures = () => {
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(null);
  const load = useCallback(() => {
    apiGet('/admin/certificate-signatures').then((r) => setRows(r.data || [])).catch((e) => { message.error(err(e)); setRows([]); });
  }, []);
  useEffect(() => { load(); }, [load]);
  const upload = async (role, file) => {
    const f = new FormData(); f.append('file', file);
    setBusy(role);
    try { await apiPost(`/admin/certificate-signatures/${role}`, f, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 60000 }); message.success('Signature saved'); load(); }
    catch (e) { message.error(err(e)); } finally { setBusy(null); }
    return false;
  };
  const remove = async (role) => {
    try { await apiDelete(`/admin/certificate-signatures/${role}`); message.success('Removed'); load(); } catch (e) { message.error(err(e)); }
  };
  if (rows === null) return <Skeleton active />;
  return (
    <Card style={{ borderRadius: 16 }} title="Certificate signatures">
      <Paragraph type="secondary">
        These signatures are printed on practice-exam certificates of completion. Upload a clear photo or scan on white paper:
        the background is removed and the signature is trimmed automatically. They are stored privately on the server, never in the public code.
      </Paragraph>
      {rows.length === 0 ? <Empty /> : (
        <Row gutter={[16, 16]}>
          {rows.map((r) => (
            <Col xs={24} md={12} key={r.role}>
              <Card size="small" style={{ borderRadius: 12 }} title={r.name}
                extra={r.uploaded ? <Tag color="green">uploaded</Tag> : r.image ? <Tag color="blue">from the old folder</Tag> : <Tag>drawn mark in use</Tag>}>
                <div style={{ height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fafafa', borderRadius: 8, marginBottom: 8 }}>
                  {r.image ? <img src={r.image} alt={`Signature of ${r.name}`} style={{ maxHeight: 96, maxWidth: '100%' }} /> : <Text type="secondary">No signature uploaded</Text>}
                </div>
                <Space wrap>
                  <Upload accept="image/png,image/jpeg" showUploadList={false} beforeUpload={(file) => upload(r.role, file)}>
                    <Button icon={<UploadOutlined />} loading={busy === r.role}>{r.uploaded ? 'Replace' : 'Upload'}</Button>
                  </Upload>
                  {r.uploaded && (
                    <Popconfirm title="Remove this signature? New certificates will use the drawn mark." onConfirm={() => remove(r.role)}>
                      <Button danger icon={<DeleteOutlined />}>Remove</Button>
                    </Popconfirm>
                  )}
                </Space>
              </Card>
            </Col>
          ))}
        </Row>
      )}
      <Alert style={{ marginTop: 12 }} type="info" showIcon message="Certificates already issued keep the signature they were made with. New certificates use the current one." />
    </Card>
  );
};

export default CertificateSignatures;
