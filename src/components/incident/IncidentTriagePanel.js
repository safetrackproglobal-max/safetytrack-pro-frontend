// AI severity suggestion for one incident (backend: /api/incidents/<id>/triage).
// The suggestion never changes the reported severity by itself: a supervisor accepts it or picks another level.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Space, Tag, Typography, Select, message } from 'antd';
import api from '../../services/api';

const { Text } = Typography;
const LEVELS = ['Low', 'Medium', 'High', 'Critical'];
const COLOR = { Low: 'green', Medium: 'gold', High: 'orange', Critical: 'red' };

export default function IncidentTriagePanel({ incidentId, onSeverityChange }) {
  const [data, setData] = useState(null);
  const [reported, setReported] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState(null);

  const load = useCallback(async () => {
    try {
      const r = await api.get(`/incidents/${incidentId}/triage`);
      setData(r.data?.data || null);
      setReported(r.data?.reported_severity || null);
    } catch (e) {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [incidentId]);

  useEffect(() => {
    load();
    // the suggestion is made in the background right after reporting: look again shortly
    const t = setTimeout(load, 8000);
    return () => clearTimeout(t);
  }, [load]);

  const run = async () => {
    setBusy(true);
    try {
      const r = await api.post(`/incidents/${incidentId}/triage/run`);
      setData(r.data?.data || null);
    } catch (e) {
      message.error(e.response?.data?.error || 'Could not make a suggestion.');
    } finally {
      setBusy(false);
    }
  };

  const decide = async (severity) => {
    setBusy(true);
    try {
      const r = await api.post(`/incidents/${incidentId}/triage/decide`, { severity });
      setData(r.data?.data || null);
      setReported(r.data?.reported_severity || severity);
      if (onSeverityChange) onSeverityChange(r.data?.reported_severity || severity);
      message.success(`Severity set to ${severity}.`);
    } catch (e) {
      message.error(e.response?.data?.error || 'Could not save the decision.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return null;

  return (
    <Card size="small" style={{ marginBottom: 16 }} title="Severity suggestion"
      extra={!data?.decision && <Button size="small" onClick={run} loading={busy}>{data ? 'Suggest again' : 'Suggest now'}</Button>}>
      {!data && <Text type="secondary">No suggestion yet. It is made automatically after reporting, or press "Suggest now".</Text>}
      {data && (
        <Space direction="vertical" style={{ width: '100%' }}>
          <Space wrap>
            <span>Suggested: <Tag color={COLOR[data.severity]}>{data.severity}</Tag></span>
            <span>Worst credible outcome: <Tag color={COLOR[data.potential_severity]}>{data.potential_severity}</Tag></span>
            {data.category && <span>Category: <Tag>{data.category}</Tag></span>}
            {data.sif_potential && <Tag color="red">Possible serious injury or fatality</Tag>}
            <Text type="secondary">{data.source === 'ai' ? 'AI' : 'Keyword rules (AI not available)'}{typeof data.confidence === 'number' ? `, confidence ${data.confidence}%` : ''}</Text>
          </Space>
          {data.reasons?.length > 0 && <ul style={{ margin: 0, paddingLeft: 18 }}>{data.reasons.map((x, i) => <li key={i}>{x}</li>)}</ul>}
          {data.missing_info?.length > 0 && (
            <Alert type="info" showIcon message="Check before deciding" description={<ul style={{ margin: 0, paddingLeft: 18 }}>{data.missing_info.map((x, i) => <li key={i}>{x}</li>)}</ul>} />
          )}
          {data.decision ? (
            <Text>Decided: <Tag color={COLOR[data.decided_severity]}>{data.decided_severity}</Tag>({data.decision === 'accepted' ? 'suggestion accepted' : 'changed by a supervisor'})</Text>
          ) : (
            <Space wrap>
              <Text>Reported: <Tag color={COLOR[reported]}>{reported || '-'}</Tag></Text>
              <Button type="primary" size="small" loading={busy} onClick={() => decide(data.severity)}>Accept {data.severity}</Button>
              <Select size="small" style={{ width: 130 }} placeholder="Other level" value={pick} onChange={setPick}
                options={LEVELS.filter((l) => l !== data.severity).map((l) => ({ value: l, label: l }))} />
              <Button size="small" disabled={!pick} loading={busy} onClick={() => decide(pick)}>Set</Button>
            </Space>
          )}
          <Text type="secondary" style={{ fontSize: 12 }}>{data.note}</Text>
        </Space>
      )}
    </Card>
  );
}
