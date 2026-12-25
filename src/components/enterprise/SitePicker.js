// Site field for module forms: offers the company's sites and areas (Settings > Sites & structure) and still
// accepts free text, so nothing breaks for companies that have not set up a structure.
import React, { useEffect, useState } from 'react';
import { AutoComplete } from 'antd';
import api from '../../services/api';

let cache = null;
let pending = null;
function loadUnits() {
  if (cache) return Promise.resolve(cache);
  if (!pending) {
    pending = api.get('/enterprise/org-units').then((r) => { cache = (r.data.data || []).filter((u) => u.active && u.kind !== 'department'); return cache; })
      .catch(() => { pending = null; return []; });
  }
  return pending;
}

export default function SitePicker({ value, onChange, disabled, placeholder = 'Site', style, ...rest }) {
  const [units, setUnits] = useState(cache || []);
  useEffect(() => { let on = true; loadUnits().then((u) => { if (on) setUnits(u); }); return () => { on = false; }; }, []);
  const byId = Object.fromEntries(units.map((u) => [u.id, u]));
  const path = (u) => { const p = u.parent_id && byId[u.parent_id]; return p ? `${p.name} › ` : ''; };
  const q = String(value || '').toLowerCase();
  const options = units.filter((u) => !q || u.name.toLowerCase().includes(q) || (u.code || '').toLowerCase().includes(q))
    .slice(0, 50).map((u) => ({ value: u.name, label: <span>{path(u)}<b>{u.name}</b>{u.code ? ` · ${u.code}` : ''}</span> }));
  return <AutoComplete value={value} onChange={onChange} disabled={disabled} options={options} placeholder={placeholder} style={{ width: '100%', ...style }} allowClear {...rest} />;
}
