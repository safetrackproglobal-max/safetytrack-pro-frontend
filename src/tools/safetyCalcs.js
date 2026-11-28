// Safety calculations shared by the app and the free public tools. Pure functions only.

// 5 x 5 risk matrix: [level, colour, action]
export const riskLevel = (s) => (s >= 15 ? ['Critical', 'red', 'Stop the work. Do not start until the risk is reduced.']
  : s >= 10 ? ['High', 'volcano', 'Reduce the risk before work starts; senior approval needed.']
    : s >= 5 ? ['Medium', 'gold', 'Reduce the risk as far as reasonably practicable.']
      : ['Low', 'green', 'Keep existing controls in place.']);

// Noise dose (%) for periods [{db, h}] with a criterion level and exchange rate (OSHA 90/5, NIOSH 85/3)
export const noiseDose = (periods, criterion, exchange) => periods.reduce((n, r) => n + r.h / (8 / 2 ** ((r.db - criterion) / exchange)), 0) * 100;
// OSHA 8-hour TWA from an OSHA dose (1910.95 Appendix A)
export const oshaTwa = (dosePct) => (dosePct > 0 ? 16.61 * Math.log10(dosePct / 100) + 90 : null);

export const GAS_DEFAULT = { o2min: 19.5, o2max: 23.5, lel: 10, h2s: 5, co: 25 };
export const gasProblems = (v, lim) => {
  const bad = [];
  if (!(v.o2 >= lim.o2min && v.o2 <= lim.o2max)) bad.push(`Oxygen ${v.o2}% is outside ${lim.o2min} - ${lim.o2max}%`);
  if (v.lel >= lim.lel) bad.push(`Flammable gas ${v.lel}% LEL is at or above ${lim.lel}%`);
  if (v.h2s >= lim.h2s) bad.push(`H2S ${v.h2s} ppm is at or above ${lim.h2s} ppm`);
  if (v.co >= lim.co) bad.push(`CO ${v.co} ppm is at or above ${lim.co} ppm`);
  return bad;
};

// Revised NIOSH Lifting Equation. Waters TR et al. (1994), NIOSH 94-110. FM: Table 5, CM: Table 7.
const FM_TABLE = [   // [lifts/min, <=1h V<75, V>=75, <=2h V<75, V>=75, <=8h V<75, V>=75]
  [0.2, 1.00, 1.00, 0.95, 0.95, 0.85, 0.85], [0.5, 0.97, 0.97, 0.92, 0.92, 0.81, 0.81], [1, 0.94, 0.94, 0.88, 0.88, 0.75, 0.75],
  [2, 0.91, 0.91, 0.84, 0.84, 0.65, 0.65], [3, 0.88, 0.88, 0.79, 0.79, 0.55, 0.55], [4, 0.84, 0.84, 0.72, 0.72, 0.45, 0.45],
  [5, 0.80, 0.80, 0.60, 0.60, 0.35, 0.35], [6, 0.75, 0.75, 0.50, 0.50, 0.27, 0.27], [7, 0.70, 0.70, 0.42, 0.42, 0.22, 0.22],
  [8, 0.60, 0.60, 0.35, 0.35, 0.18, 0.18], [9, 0.52, 0.52, 0.30, 0.30, 0.00, 0.15], [10, 0.45, 0.45, 0.26, 0.26, 0.00, 0.13],
  [11, 0.41, 0.41, 0.00, 0.23, 0.00, 0.00], [12, 0.37, 0.37, 0.00, 0.21, 0.00, 0.00], [13, 0.00, 0.34, 0.00, 0.00, 0.00, 0.00],
  [14, 0.00, 0.31, 0.00, 0.00, 0.00, 0.00], [15, 0.00, 0.28, 0.00, 0.00, 0.00, 0.00]];
export const niosh = ({ load, H, V, D, A, F, dur, coupling }) => {
  const HM = H <= 25 ? 1 : H > 63 ? 0 : 25 / H;
  const VM = V > 175 ? 0 : 1 - 0.003 * Math.abs(V - 75);
  const DM = D <= 25 ? 1 : D > 175 ? 0 : 0.82 + 4.5 / D;
  const AM = A > 135 ? 0 : 1 - 0.0032 * A;
  const row = F > 15 ? null : FM_TABLE.find((r) => F <= r[0]) || null;
  const col = { 1: 1, 2: 3, 8: 5 }[dur] + (V >= 75 ? 1 : 0);
  const FM = row ? row[col] : 0;
  const CM = coupling === 'good' ? 1 : coupling === 'fair' ? (V < 75 ? 0.95 : 1) : 0.9;
  const RWL = 23 * HM * VM * DM * AM * FM * CM;
  const LI = RWL > 0 ? load / RWL : Infinity;
  return { HM, VM, DM, AM, FM, CM, RWL, LI };
};
export const NIOSH_FIX = {
  HM: 'Bring the load closer to the body (reduce H): remove obstacles, use a turntable or smaller containers.',
  VM: 'Lift from about knuckle height (75 cm): raise low loads on a pallet stand or lift table, lower high shelves.',
  DM: 'Reduce how far the load travels up or down: store it at the height where it is used.',
  AM: 'Stop the twisting: rearrange the layout so the person turns their feet, not the back.',
  FM: 'Lift less often or for shorter periods: job rotation, breaks, or mechanical handling.',
  CM: 'Give the load good handles or hand-hold cut-outs.',
};

// Injury rates. 200,000 h = 100 full-time workers x 40 h x 50 weeks (BLS / OSHA basis).
export const rate = (cases, hours, base = 200000) => (hours > 0 && cases >= 0 ? (cases * base) / hours : null);
export const injuryRates = ({ hours, recordable, dart, lti, daysLost }) => ({
  trir: rate(recordable, hours),
  dart: rate(dart, hours),
  ltifr: rate(lti, hours, 1000000),
  ltifr200k: rate(lti, hours),
  severity: rate(daysLost, hours),
});
