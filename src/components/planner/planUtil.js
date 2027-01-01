// Small helpers shared by the planner screens.
import dayjs from 'dayjs';

export const ISO = 'YYYY-MM-DD';
export const COLOUR = { stop: '#d92d20', warn: '#f79009', blind: '#7a5af8', ok: '#12b76a', rest: '#2e90fa', off: '#98a2b3' };    // state of a site
export const nice = (d) => (d ? dayjs(d).format('D MMM YYYY') : '');
export const short = (d) => dayjs(d).format('D MMM');
export const when = (t) => (t ? dayjs(/Z$/.test(t) ? t : `${t}Z`).format('D MMM YYYY, HH:mm') : '');
export const count = (n, one, many) => `${n} ${n === 1 ? one : many || `${one}s`}`;
export const live = (site) => (site?.activities || []).filter((a) => !a.cancelled);
export const stops = (a) => (a.holds || []).filter((h) => h.effect === 'block' && !h.released);
/** Work that cannot go on now: marked by a person, or held by a warning or a permit while it is due. */
export const isStopped = (a, today) => !a.cancelled && a.percent < 100 && (a.blocked || (a.start <= today && stops(a).length > 0));
export const stateOf = (a, today) => (a.cancelled ? ['default', 'Cancelled'] : a.percent >= 100 ? ['green', 'Done'] : isStopped(a, today) ? ['red', 'Blocked'] : a.end < today ? ['orange', 'Late'] : a.percent > 0 ? ['blue', 'In progress'] : a.start <= today ? ['gold', 'Due to start'] : ['default', 'Not started']);

/** Stock of one PPE row: [colour, words]. */
export const stockOf = (r, t) => (r.in_stock === null || r.in_stock === undefined ? ['default', 'Stock not counted'] : t?.short > 0 ? ['red', `${t.short.toLocaleString()} short`] : ['green', 'Enough in stock']);
/** What an activity still needs before it can start: [{ key, text, tab, filter, to }] */
export function openNeeds(p, a) {
  const plan = p.plan || {}; const totals = Object.fromEntries((p.ppe_totals?.rows || []).map((r) => [r.id, r])); const out = [];
  if (a.permit && !(a.permits || []).some((x) => ['green', 'blue'].includes(x.colour))) out.push({ key: 'permit', text: a.permits?.length ? `Permit ${a.permits[0].number}: ${a.permits[0].state}` : `Permit: ${a.permit}`, to: '/document-management?tab=ptw' });
  (plan.training || []).filter((r) => (a.needs?.training || []).includes(r.id) && !p.progress[r.id]).forEach((r) => out.push({ key: r.id, text: `Training: ${r.course}`, tab: 'control' }));
  (plan.ppe || []).filter((r) => (a.needs?.ppe || []).includes(r.id) && totals[r.id]?.short > 0).forEach((r) => out.push({ key: r.id, text: `PPE: ${r.item}, ${totals[r.id].short} short`, tab: 'ppe', filter: 'short' }));
  stops(a).forEach((h) => out.push({ key: h.key, text: h.text, hold: true }));
  return out;
}

const PREP = { documents: ['Document', 'title'], permits: ['Permit', 'permit'], training: ['Training', 'course'], subcontractors: ['Subcontractors', 'requirement'], welfare: ['Welfare', 'facility'] };
/** Every preparation of the plan with its status. A reviewed document with the same title counts as done. */
export function prepRows(p) {
  if (!p.plan) return [];
  const reviewed = new Set(p.documents.filter((d) => d.reviewed_by).map((d) => d.title.toLowerCase()));
  return Object.entries(PREP).flatMap(([sec, [kind, key]]) => (p.plan[sec] || []).map((r) => {
    const x = p.prep?.[r.id] || {};
    const done = !!p.progress[r.id] || (sec === 'documents' && reviewed.has((r.title || '').toLowerCase()));
    return { id: r.id, section: sec, kind, name: r[key], done, status: done ? 'done' : x.status === 'blocked' ? 'blocked' : 'pending', owner: x.owner || '', due: x.due || '', note: x.note || '' };
  }));
}

/** Rows for the progress chart, with the label of today for the marker. Long projects get the year in the label. */
export function curveRows(site) {
  const c = site.curve || [];
  const f = c.length > 1 && dayjs(c[c.length - 1].d).diff(dayjs(c[0].d), 'day') > 330 ? 'D MMM YY' : 'D MMM';
  const rows = c.map((x) => ({ name: dayjs(x.d).format(f), planned: x.planned, actual: x.actual, original: x.original }));
  const on = c.some((x) => x.d === site.today) ? dayjs(site.today).format(f) : null;
  const series = [{ key: 'planned', label: 'Planned', color: '#257de0', dash: '6 4' }, { key: 'actual', label: 'Actual', color: '#f47230' }];
  if (c.some((x) => x.original !== undefined)) series.push({ key: 'original', label: 'Original plan', color: '#6a4ce2', dash: '2 4' });
  return { rows, today: on, series };
}
