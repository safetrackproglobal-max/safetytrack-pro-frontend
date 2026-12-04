// Past photo / video checks with their result; open one's issues in the fix list.
import React, { useEffect, useState } from 'react';
import { Button, Empty, Spin, Tag, message } from 'antd';
import { FilePdfOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { RISK, err, save, siteApi } from './siteApi';

export default function PastChecks({ onOpenIssues }) {
  const [rows, setRows] = useState(null);
  useEffect(() => { siteApi.reports().then(setRows).catch((e) => { message.error(err(e)); setRows([]); }); }, []);
  const pdf = async (r) => {
    try { const b = await api.get(`/safety-vision/reports/${r.id}/pdf`, { responseType: 'blob' }); save(b.data, `${(r.title || 'check').replace(/[^A-Za-z0-9_-]+/g, '_')}.pdf`); }
    catch (e) { message.error(err(e)); }
  };
  if (rows === null) return <div className="sc-load"><Spin /></div>;
  if (!rows.length) return <Empty description="No checks yet" />;
  return (
    <ul className="sc-list">
      {rows.map((r) => {
        const s = r.summary || {};
        return (
          <li key={r.id} className="sc-issue">
            <div className="sc-body">
              <div className="sc-row1"><strong>{r.title}</strong>
                <Tag color={s.overall === 'none' ? 'green' : RISK[s.overall]}>{s.overall === 'none' ? 'nothing wrong seen' : `${s.overall} risk`}</Tag>
                <Tag>{r.kind}</Tag></div>
              <div className="sc-meta">{r.location || 'No location'} · {(r.created_at || '').slice(0, 16).replace('T', ' ')} · {s.hazards || 0} problem(s){s.possible ? `, ${s.possible} to confirm` : ''} · model {r.model_version}</div>
              <div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Button size="small" onClick={() => onOpenIssues(r.id)}>Its issues</Button>
                <Button size="small" icon={<FilePdfOutlined />} onClick={() => pdf(r)}>PDF</Button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
