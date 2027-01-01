// The people of the company, for "assign to" fields. Gives the number of the person, and the name as second value.
import React, { useEffect, useState } from 'react';
import { Select } from 'antd';
import api from '../../services/api';

let kept = null;                                               // one request per page visit
export const loadPeople = () => { if (!kept) kept = api.get('/inspections/people').then((r) => r.data.data || []).catch(() => { kept = null; return []; }); return kept; };
export const personName = async (id) => ((await loadPeople()).find((p) => String(p.id) === String(id)) || {}).name;

export default function PeopleSelect({ value, onChange, asText, ...rest }) {
  const [people, setPeople] = useState(null);
  useEffect(() => { let on = true; loadPeople().then((p) => { if (on) setPeople(p); }); return () => { on = false; }; }, []);
  return <Select allowClear showSearch optionFilterProp="label" loading={!people} placeholder="Choose a person" notFoundContent={people ? 'Nobody found. Add people to your company first.' : 'Loading'} value={value ?? undefined} style={{ width: '100%' }}
    onChange={(v, o) => onChange && onChange(v, Array.isArray(o) ? o.map((x) => x.label) : o && o.label)} options={(people || []).map((p) => ({ value: asText ? String(p.id) : p.id, label: p.name }))} {...rest} />;
}
