// Engineering workspace of a lift plan: side view (CAD rigging diagram), 3D model and plan view in one place,
// with full screen, a live inspector (what-if inputs + load against capacity) and the drawing set as PDF (A4 / A3) or print.
import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Button, ConfigProvider, Dropdown, InputNumber, Segmented, Spin, Tag, Tooltip, message } from 'antd';
import {
  FullscreenOutlined, FullscreenExitOutlined, FilePdfOutlined, PrinterOutlined, MenuFoldOutlined, MenuUnfoldOutlined,
} from '@ant-design/icons';
import api from '../../services/api';
import { RiggingDiagram, LoadMeters } from './LiftEngineering';
import LiftDrawing from './LiftDrawing';
import { saveBlob, fileSafe } from './svgExport';
import { padLevel } from './LiftGround';

const Lift3D = lazy(() => import('./Lift3D'));

const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);

const WHATIF = [
  ['crane.radius_m', 'Radius', 'm', 0.5], ['crane.boom_m', 'Boom / jib length', 'm', 0.5], ['load.weight_t', 'Load weight', 't', 0.1],
  ['rigging.angle_deg', 'Sling angle from vertical', '°', 1], ['crane.lift_height_m', 'Lift height', 'm', 0.5],
  ['crane.chart_capacity_t', 'Rated capacity (if no chart)', 't', 0.1],
];

function Inspector({ res, d, set, disabled }) {
  const v = (res.diagram && res.diagram.values) || {};
  const util = res.utilization_pct;
  const col = util > 100 ? '#dc2626' : util > 90 ? '#ea580c' : util > 75 ? '#d97706' : '#16a34a';
  const cat = { routine: ['Routine', 'green'], complex: ['Complex', 'orange'], critical: ['Critical', 'red'] }[res.category] || ['-', 'default'];
  const stops = (res.checks || []).filter((c) => c.level === 'stop');
  const hasParts = (get(d, 'load.items') || []).length > 0;
  return (
    <aside className="ws-insp" aria-label="Lift figures">
      <div className="ws-util" style={{ borderColor: col }}>
        <span>Capacity used</span>
        <b style={{ color: col }}>{util != null ? `${util}%` : '-'}</b>
        <small>{res.gross_t != null ? `${res.gross_t} t lifted` : ''}{res.capacity_t ? ` of ${res.capacity_t} t at ${res.governing_radius_m ?? '-'} m` : ''}</small>
        <Tag color={cat[1]}>{cat[0]} lift</Tag>
      </div>
      <dl className="ws-vals">
        {(v.boom_angle_deg ?? v.jib_angle_deg) != null && <><dt>{v.jib_angle_deg != null ? 'Jib angle' : 'Boom angle'}</dt><dd>{v.boom_angle_deg ?? v.jib_angle_deg}°</dd></>}
        <dt>Hook height</dt><dd>{v.hook_height_m ?? '-'} m</dd>
        <dt>Tip height</dt><dd>{v.tip_height_m ?? '-'} m</dd>
        <dt>Sling length</dt><dd>{v.sling_length_m ?? '-'} m</dd>
        <dt>Wind limit</dt><dd>{res.wind_limit_ms ?? '-'} m/s</dd>
        {res.ground_kpa != null && <><dt>Ground pressure</dt><dd>{res.ground_kpa} kPa</dd></>}
      </dl>
      {stops.length > 0 && <ul className="ws-stops">{stops.slice(0, 4).map((c) => <li key={c.key + c.text}>{c.text}</li>)}</ul>}
      <h3>What if</h3>
      <p className="lp-muted">Change a figure and every view, meter and check updates. Changes are part of the plan; save to keep them.</p>
      <div className="ws-whatif">
        {WHATIF.map(([path, label, unit, step]) => (
          <label key={path}><span>{label}</span>
            <InputNumber size="small" value={get(d, path)} min={0} step={step} disabled={disabled || (path === 'load.weight_t' && hasParts)}
              addonAfter={unit} onChange={(x) => set(path, x)} aria-label={label} />
          </label>
        ))}
      </div>
      <h3>Load against capacity</h3>
      <LoadMeters meters={res.meters} />
    </aside>
  );
}

export default function LiftWorkspace({ plan, form, res, set, update, disabled, meta }) {
  const box = useRef(null);
  const [view, setView] = useState('side');
  const [full, setFull] = useState(false);
  const [insp, setInsp] = useState(true);
  const [vh, setVh] = useState(window.innerHeight);
  const [busy, setBusy] = useState('');
  const d = form.data || {};
  const title = `${plan.ref} ${form.title || ''}`.trim();

  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement) setFull(false); };
    const onResize = () => setVh(window.innerHeight);
    const onEsc = (e) => { if (e.key === 'Escape' && full && !document.fullscreenElement) setFull(false); };
    document.addEventListener('fullscreenchange', onFs); window.addEventListener('resize', onResize); window.addEventListener('keydown', onEsc);
    return () => { document.removeEventListener('fullscreenchange', onFs); window.removeEventListener('resize', onResize); window.removeEventListener('keydown', onEsc); };
  }, [full]);
  useEffect(() => {
    document.body.classList.toggle('ws-noscroll', full);
    return () => document.body.classList.remove('ws-noscroll');
  }, [full]);

  const toggleFull = useCallback(async () => {
    if (!full) {
      setFull(true);
      try { if (box.current && box.current.requestFullscreen) await box.current.requestFullscreen(); } catch (e) { /* CSS full screen is used instead */ }
    } else {
      setFull(false);
      try { if (document.fullscreenElement) await document.exitFullscreen(); } catch (e) { /* ignore */ }
    }
  }, [full]);

  const drawingSet = async (paper, print) => {
    setBusy(paper + (print ? 'p' : ''));
    const w = print ? window.open('', '_blank') : null;
    try {
      const r = await api.get(`/lifting/${plan.id}/drawings.pdf`, { params: { paper, inline: print ? 1 : undefined }, responseType: 'blob' });
      const blob = new Blob([r.data], { type: 'application/pdf' });
      if (w) { w.location.href = URL.createObjectURL(blob); } else saveBlob(blob, `${fileSafe(`${plan.ref} drawings ${paper.toUpperCase()}`)}.pdf`);
    } catch (e) {
      if (w) w.close();
      message.error('The drawing set could not be made');
    } finally { setBusy(''); }
  };

  const height = full ? Math.max(360, vh - 150) : 540;
  const pdfMenu = (
    <Dropdown trigger={['click']} menu={{
      items: [
        { key: 'a4', label: 'Drawing set PDF, A4 landscape' }, { key: 'a3', label: 'Drawing set PDF, A3 landscape' },
        { type: 'divider' }, { key: 'pa4', label: 'Print drawing set (A4)', icon: <PrinterOutlined /> }, { key: 'pa3', label: 'Print drawing set (A3)', icon: <PrinterOutlined /> },
      ],
      onClick: ({ key }) => drawingSet(key.replace('p', ''), key.startsWith('p')),
    }}>
      <Button icon={<FilePdfOutlined />} loading={!!busy}>Drawings PDF</Button>
    </Dropdown>
  );
  const scene = res.diagram && res.diagram.scene;
  const ge = res.ground_est;
  const ugShapes = React.useMemo(() => ((form.drawing && form.drawing.shapes) || []).filter((s) => s.type === 'underground'), [form.drawing]);
  const gMl = Number(d.ground?.mat_l_m) || null; const gMw = Number(d.ground?.mat_w_m) || null;
  const padSize = gMl || (ge && ge.mat && ge.mat.mat_m) || Number(d.crane?.pad_m) || 0.6;
  const allowKpa = Number(d.ground?.allowable_kpa) || null;
  const pads = ge && ge.pads ? ge.pads.map((p, i) => {
    const t = ge.worst && ge.worst.loads ? ge.worst.loads[i] : null;
    return { ...p, load_t: t, level: padLevel(t, gMl && gMw ? gMl * gMw : padSize * padSize, allowKpa) };
  }) : null;
  // what the 3D model shows from the plan: outrigger set-up, counterweight, pad loads (ground estimate), tower top, people
  const LEGN = ['Front right', 'Front left', 'Rear left', 'Rear right'];
  const info3dKey = JSON.stringify([d.crane?.outriggers, d.crane?.counterweight_t, d.crane?.tower_top, d.people?.signaller, d.people?.riggers,
    ge && ge.method, ge && ge.base_m, ge && ge.spread_m, ge && ge.worst && ge.worst.loads, gMl, gMw, allowKpa,
    d.load?.shape, d.wind?.forecast_ms, d.wind?.crane_limit_ms, d.wind?.sail_area_m2, d.wind?.drag_coef, res.gross_t]);
  const info3d = React.useMemo(() => {
    const loads = ge && ge.method === 'outriggers' && ge.worst && ge.worst.loads;
    return {
      outriggers: d.crane?.outriggers || null, cwt_t: Number(d.crane?.counterweight_t) || null, tower_top: d.crane?.tower_top || null,
      base_m: (ge && ge.base_m) || null, spread_m: (ge && ge.spread_m) || null, mat: gMl && gMw ? [gMl, gMw] : null,
      pads: loads ? loads.map((t, i) => ({ name: LEGN[i], load_t: t, level: padLevel(t, gMl && gMw ? gMl * gMw : padSize * padSize, allowKpa) })) : null,
      people: { signaller: d.people?.signaller || null, riggers: d.people?.riggers || null },
      load_shape: d.load?.shape || null,
      wind: Number(d.wind?.forecast_ms) ? { forecast_ms: Number(d.wind.forecast_ms), limit_ms: Number(d.wind?.crane_limit_ms) || null,
        area_m2: Number(d.wind?.sail_area_m2) || null, cd: Number(d.wind?.drag_coef) || null, mass_t: Number(res.gross_t) || null } : null,
    };
  }, [info3dKey]); // eslint-disable-line
  return (
    <ConfigProvider getPopupContainer={() => box.current || document.body}>
    <div ref={box} className={`ws${full ? ' ws-full' : ''}`}>
      <div className="ws-head">
        <Segmented value={view} onChange={setView} options={[
          { value: 'side', label: 'Side view (CAD)' }, { value: '3d', label: '3D model' }, { value: 'plan', label: 'Plan view' },
        ]} />
        {full && <b className="ws-title">{title}</b>}
        <span className="ld-sp" />
        {pdfMenu}
        {full && <Tooltip title={insp ? 'Hide figures' : 'Show figures'}><Button icon={insp ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />} onClick={() => setInsp(!insp)} aria-label="Show or hide the figures panel" /></Tooltip>}
        <Tooltip title={full ? 'Exit full screen (Esc)' : 'Full screen'}>
          <Button type={full ? 'primary' : 'default'} icon={full ? <FullscreenExitOutlined /> : <FullscreenOutlined />} onClick={toggleFull}>{full ? 'Exit' : 'Full screen'}</Button>
        </Tooltip>
      </div>
      <div className={`ws-body${full && insp ? ' ws-with-insp' : ''}`}>
        <div className="ws-view">
          {view === 'side' && (
            <RiggingDiagram geo={res.diagram} title={title} util={res.utilization_pct} capacity={res.capacity_t} height={height}
              notes={d.diagram_notes} onNotes={disabled ? undefined : (n) => set('diagram_notes', n)} />
          )}
          {view === '3d' && (
            <Suspense fallback={<div className="ws-loading" style={{ height }}><Spin tip="Loading 3D" /></div>}>
              <Lift3D scene={scene} height={height} title={title} slewPath={res.slew} liftPath={res.lift_path} underground={ugShapes}
                typeLabel={((meta && meta.equipment_types) || []).find((t) => t.key === form.equipment_type)?.label} info={info3d} live={res} planId={plan && plan.id} />
            </Suspense>
          )}
          {view === 'plan' && (
            <LiftDrawing value={form.drawing} readOnly={disabled} files={plan.files || []} planRadius={d.crane?.radius_m} height={height} title={title} slew={res.slew} liftPath={res.lift_path} presets={(meta && meta.obstacle_presets) || []} ugKinds={(meta && meta.underground_kinds) || []} pads={pads} padSize={padSize}
              onChange={(dr) => update({ drawing: dr })} />
          )}
        </div>
        {full && insp && <Inspector res={res} d={d} set={set} disabled={disabled} />}
      </div>
    </div>
    </ConfigProvider>
  );
}
