// Sections a company admin can hide from the menus (2026-12-29). Hiding only tidies the menus: direct links still open.
// API: GET/PUT /company/modules
import { useEffect, useState } from 'react';
import { apiGet, apiPut } from './api';

export const MODULES = [
  { group: 'Daily safety', items: [
    ['today', 'Today on site', ['/today']], ['site_index', 'Site safety index', ['/site-index']], ['ready_check', 'Ready Check', ['/ready-check']],
    ['risk_assessment', 'Risk assessment', ['/risk-assessment']], ['roll_call', 'Roll call', ['/roll-call']], ['site_sign_in', 'Site sign-in', ['/site-sign-in']],
    ['inspections', 'Inspections', ['/inspections']], ['capa', 'CAPA & audit', ['/capa']], ['site_check', 'Site check (camera photos)', ['/site-check']],
    ['toolbox_talks', 'Toolbox talks', ['/toolbox-talks']], ['workplace_voice', 'Workplace Voice', ['/workplace-voice']] ] },
  { group: 'Injuries and people', items: [
    ['injury_cases', 'Injury cases', ['/injury-cases']], ['sif', 'SIF review', ['/sif']], ['first_aid', 'First aid', ['/first-aid']],
    ['contractors', 'Contractors', ['/contractors']], ['competence', 'Competence', ['/competence']] ] },
  { group: 'Tools and reports', items: [
    ['ehs_tools', 'EHS tools', ['/ehs-tools']], ['lifting', 'Lifting operations', ['/lifting']], ['analytics', 'Analytics', ['/analytics']],
    ['ai_documents', 'AI documents', ['/ai-documents']], ['project_planner', 'HSE project planner', ['/project-planner']], ['tenders', 'Tender helper', ['/tenders']], ['camera', 'Camera monitoring', ['/camera-monitoring']], ['reports', 'Reports', ['/reports']] ] },
  { group: 'Big sections', items: [
    ['environmental', 'Environmental', ['/environmental-management']], ['esg', 'ESG reporting', ['/esg']], ['hospital', 'Hospital', ['/hospital-management']] ] },
  { group: 'HSE industry workspaces', items: [
    ['hse_oil_gas', 'Oil & gas', []], ['hse_construction', 'Construction', []], ['hse_healthcare', 'Healthcare', []], ['hse_mining', 'Mining', []],
    ['hse_chemical', 'Chemical', []], ['hse_aviation', 'Aviation', []], ['hse_maritime', 'Maritime', []], ['hse_general', 'General industry', []] ] },
];
const PATHS = {};
MODULES.forEach((g) => g.items.forEach(([k, , paths]) => paths.forEach((p) => { PATHS[p] = k; })));

let cache = null;
let loading = null;
// any odd reply (error, old server, test mock) means nothing hidden: menus must never break
const norm = (d) => ({ hidden: Array.isArray(d?.hidden) ? d.hidden.filter((k) => typeof k === 'string') : [], can_manage: !!d?.can_manage });
const EVT = 'company-modules-changed';

export function loadHidden(force) {
  if (cache && !force) return Promise.resolve(cache);
  if (loading && !force) return loading;
  loading = apiGet('/company/modules').then((r) => { cache = norm(r?.data); return cache; })
    .catch(() => { cache = { hidden: [], can_manage: false }; return cache; }).finally(() => { loading = null; });
  return loading;
}

export async function saveHidden(hidden) {
  const r = await apiPut('/company/modules', { hidden });
  cache = norm(r?.data);
  window.dispatchEvent(new Event(EVT));
  return cache;
}

/** Hidden section keys for the signed-in company; re-renders when an admin saves. */
export function useHiddenModules(enabled = true) {
  const [hidden, setHidden] = useState(cache ? cache.hidden : []);   // always an array
  useEffect(() => {
    if (!enabled) return undefined;
    let live = true;
    const pull = () => loadHidden().then((c) => { if (live) setHidden(c.hidden || []); });
    pull();
    const on = () => { if (live) setHidden((cache && cache.hidden) || []); };
    window.addEventListener(EVT, on);
    return () => { live = false; window.removeEventListener(EVT, on); };
  }, [enabled]);
  return hidden;
}

/** True when the menu path belongs to a hidden section. */
export const isHiddenPath = (path, hidden) => !!(path && Array.isArray(hidden) && hidden.length && PATHS[String(path).split('?')[0]] && hidden.includes(PATHS[String(path).split('?')[0]]));
