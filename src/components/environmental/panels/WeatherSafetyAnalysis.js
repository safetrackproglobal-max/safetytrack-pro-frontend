// Weather safety analysis for outdoor work: heat stress, air quality, wind, storms, rain, visibility, UV, dust, fire.
// The checks are rules on the forecast (weather_safety.py, sources shown on each card). The briefing on top is written
// by AI from those same numbers only, and is marked as AI.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Collapse, Skeleton, Tag, Tooltip } from 'antd';
import { ReloadOutlined, RobotOutlined, SafetyOutlined, WarningOutlined, ClockCircleOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { useHistory } from 'react-router-dom';
import api from '../../../services/api';
import './weatherSafety.css';

const LV = { low: ['Low', 'green'], moderate: ['Moderate', 'gold'], high: ['High', 'orange'], extreme: ['Extreme', 'red'] };

// fetcher (optional): async () => analysis, e.g. the lift-day weather of a lift plan.
export default function WeatherSafetyAnalysis({ location, fetcher }) {
  const history = useHistory();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      if (fetcher) setData(await fetcher());
      else {
        const r = await api.get('/weather/safety-analysis', { params: { q: location || 'auto:ip', ai: 1 } });
        setData(r.data.data);
      }
    } catch (e) {
      setError(e?.response?.data?.error || 'The weather safety analysis is not available right now.');
    } finally { setLoading(false); }
  }, [location, fetcher]);
  useEffect(() => { load(); }, [load]);

  if (loading && !data) return <section className="wsa"><Skeleton active paragraph={{ rows: 5 }} /></section>;
  if (error && !data) return <section className="wsa"><Alert type="warning" showIcon message={error} action={<Button size="small" onClick={load}>Try again</Button>} /></section>;
  if (!data) return null;
  const [ol, oc] = LV[data.overall] || LV.low;
  const ai = data.ai;
  return (
    <section className={`wsa wsa-${data.overall}`} aria-labelledby="wsa-h">
      <div className="wsa-head">
        <SafetyOutlined className="wsa-ico" aria-hidden="true" />
        <div className="wsa-title">
          <h2 id="wsa-h">Weather safety for outdoor work</h2>
          <p>{data.headline}</p>
        </div>
        <Tag color={oc} className="wsa-level">{ol} risk</Tag>
        <Tooltip title="Refresh"><Button icon={<ReloadOutlined />} loading={loading} onClick={load} aria-label="Refresh weather safety analysis" /></Tooltip>
      </div>

      {(data.official_alerts || []).map((a, i) => (
        <Alert key={i} className="wsa-alert" type="error" showIcon icon={<ThunderboltOutlined />} message={`Official warning: ${a.headline}`} description={a.severity ? `Severity: ${a.severity}` : null} />
      ))}
      {data.midday_rule && data.midday_rule.active && (
        <Alert className="wsa-alert" type="warning" showIcon message={`${data.midday_rule.country}: midday outdoor-work ban in force (${data.midday_rule.hours})`} description={data.midday_rule.text} />
      )}
      {(data.lifts || []).map((l) => (
        <Alert key={l.ref} className="wsa-alert" type="error" showIcon icon={<WarningOutlined />} message={`Lift plan at risk: ${l.text}`}
          action={l.id ? <Button size="small" onClick={() => history.push(`/lifting/${l.id}`)}>Open plan</Button> : null} />
      ))}

      {ai ? (
        <div className="wsa-ai">
          <div className="wsa-ai-h"><RobotOutlined aria-hidden="true" /> <b>AI briefing</b> <span>written from the checks below; check before you act on it</span></div>
          <p>{ai.briefing}</p>
          <div className="wsa-cols">
            {ai.supervisor_actions?.length > 0 && <div><h3>Supervisor actions</h3><ol>{ai.supervisor_actions.map((x) => <li key={x}>{x}</li>)}</ol></div>}
            {ai.toolbox_points?.length > 0 && <div><h3>Toolbox talk points</h3><ul>{ai.toolbox_points.map((x) => <li key={x}>{x}</li>)}</ul></div>}
            {ai.watch_for?.length > 0 && <div><h3>Stop work if</h3><ul>{ai.watch_for.map((x) => <li key={x}>{x}</li>)}</ul></div>}
          </div>
        </div>
      ) : data.ai_error ? <p className="wsa-muted">{data.ai_error}</p> : null}

      {data.hourly?.length > 0 && (
        <div className="wsa-hours">
          <h3><ClockCircleOutlined aria-hidden="true" /> Next hours{data.best_window ? <span> · best working window today: <b>{data.best_window}</b></span> : null}</h3>
          <ol className="wsa-strip" aria-label="Hourly risk">
            {data.hourly.slice(0, 18).map((h) => (
              <li key={`${h.date}${h.time}`} className={`wsa-h wsa-h-${h.level}`} title={`${h.time}: ${LV[h.level][0]} risk`}>
                <b>{h.time}</b>
                <span>{h.temp_c != null ? `${Math.round(h.temp_c)}°` : '-'}</span>
                <small>feels {h.feels_c != null ? `${Math.round(h.feels_c)}°` : '-'}</small>
                <small>{h.gust_ms != null ? `${h.gust_ms} m/s` : ''}</small>
                {h.thunder && <small className="wsa-thunder">thunder</small>}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="wsa-grid">
        {(data.risks || []).map((r) => {
          const [l, c] = LV[r.level] || LV.low;
          return (
            <article key={r.key} className={`wsa-card wsa-c-${r.level}`}>
              <header><h3>{r.label}</h3><Tag color={c}>{l}</Tag></header>
              <p className="wsa-val">{r.value}</p>
              <p>{r.summary}</p>
              <h4>What to do</h4>
              <ul>{r.measures.map((m) => <li key={m}>{m}</li>)}</ul>
              {(r.incidents.length > 0 || r.impact.length > 0) && (
                <Collapse ghost size="small" items={[{
                  key: 'more', label: 'What can go wrong and which work is affected',
                  children: (
                    <>
                      {r.incidents.length > 0 && <><h4>Possible incidents</h4><ul>{r.incidents.map((m) => <li key={m}>{m}</li>)}</ul></>}
                      {r.impact.length > 0 && <><h4>Work affected</h4><ul>{r.impact.map((m) => <li key={m}>{m}</li>)}</ul></>}
                    </>
                  ),
                }]} />
              )}
              <small className="wsa-basis">Basis: {r.basis}</small>
            </article>
          );
        })}
      </div>
      <p className="wsa-muted">Based on the forecast for {data.location?.name}{data.location?.country ? `, ${data.location.country}` : ''} at {data.location?.localtime}.
        Measure conditions on site (wind at the crane, WBGT) before work; the forecast and estimates do not replace measurements.</p>
    </section>
  );
}
