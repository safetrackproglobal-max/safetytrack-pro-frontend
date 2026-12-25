// Close-to-real 3D models of each crane type for the lift 3D view (Lift3D.js, "Real look").
// Generic machines, not any maker's model: sizes come from the plan (boom, jib, tower height, outrigger spread, radius).
// Contract with Lift3D: build the base into `fixed` and everything that slews into `upper`, and return `anim`:
//   anim.boom = { pivot, base, L, a0 }  (boom group pivoting at the foot pin; Lift3D rotates pivot.rotation.z = th - a0)
//   anim.onBoom = [fn(th)]               (luffing cylinders, pendants, topping lifts that follow the boom angle)
//   anim.trolley                         (object whose position.x is the hook radius), anim.maxR (largest radius)
import * as THREE from 'three';
import { boomHead, carrierDetails, stripeBeamEnd } from './craneDetail';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const TYPE_INFO = {
  mobile_crane: ['All-terrain mobile crane', 'Telescopic boom on a wheeled carrier, set up on outriggers and mats'],
  crawler_crane: ['Crawler crane', 'Lattice boom on tracks, boom hoisted by ropes from the gantry'],
  loader_crane: ['Truck loader crane', 'Telescopic crane behind the truck cab, on stabilisers'],
  offshore_crane: ['Offshore pedestal crane', 'Lattice boom on a pedestal on the platform deck'],
  port_crane: ['Mobile harbour crane', 'Lattice boom on a wheeled portal, operator cab on the tower'],
  excavator: ['Excavator lifting with a hook', 'Tracked excavator used as a crane (lifting mode and hook needed)'],
  tower_crane: ['Hammerhead tower crane', 'Fixed horizontal jib with a trolley, counter-jib with ballast'],
  luffing_tower_crane: ['Luffing-jib tower crane', 'Jib raises and lowers to change radius'],
  self_erecting_tower_crane: ['Self-erecting tower crane', 'Unfolds from its base, slews at the base, operated from the ground'],
  pick_and_carry_crane: ['Pick-and-carry crane', 'Articulated carrier, lifts and travels on tyres, no outriggers'],
  spider_crane: ['Spider (mini) crawler crane', 'Compact tracked crane on four folding outriggers'],
  derrick_crane: ['Guy derrick crane', 'Boom on a guyed mast, boom raised by the topping lift'],
  floating_crane: ['Floating crane (crane barge)', 'Lattice boom on a barge, capacity depends on list and trim'],
  overhead_crane: ['Overhead bridge crane', 'Double-girder bridge on runway beams, hoist crab on top'],
  gantry_crane: ['Gantry crane', 'Bridge on legs running on ground rails'],
  telehandler: ['Telehandler', 'Telescopic boom with forks or a crane hook'],
  forklift: ['Counterbalance forklift', 'Load on the forks, counterweight at the back'],
  hoist: ['Beam hoist / lifting gantry', 'Chain or wire-rope hoist on a beam'],
  vacuum: ['Vacuum lifter', 'Vacuum pad under a hoist'],
  jacking: ['Jacking and skidding', 'Hydraulic jacks with packing under the load'],
};

// ---------------------------------------------------------------- materials (one set per model, shared by its parts)
export function craneMaterials(dark) {
  const S = (color, metalness, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
  return {
    paint: S(0xf2b705, 0.3, 0.42),
    paint2: S(0xe5e7eb, 0.3, 0.45),
    dark: S(0x2b2f36, 0.45, 0.55),
    steel: S(0x9aa4b1, 0.75, 0.35),
    chrome: S(0xe8ebef, 1.0, 0.12),
    rubber: S(0x18181b, 0.0, 0.9, { side: THREE.DoubleSide }),
    rim: S(0xc8cdd4, 0.8, 0.3),
    glass: S(0x4a7898, 0.35, 0.05, { envMapIntensity: 1.6 }),
    cwt: S(0x4b5563, 0.3, 0.6),
    concrete: S(dark ? 0x8a8580 : 0xb4aea8, 0.0, 0.95),
    timber: S(0x8b5a2b, 0.0, 0.85),
    rope: S(0x3b3b42, 0.7, 0.4),
    grating: S(0x6b7280, 0.6, 0.5),
    hull: S(0x334155, 0.4, 0.5),
    red: S(0xb91c1c, 0.2, 0.5),
  };
}

// ---------------------------------------------------------------- geometry helpers
const UP = new THREE.Vector3(0, 1, 0);
const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(p[0], p[1], p[2] || 0));

function shade(m) { m.castShadow = true; m.receiveShadow = true; return m; }

export function rbox(M, w, h, d, x, y, z, r = 0) {
  const rr = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  const g = rr > 0.005 ? new RoundedBoxGeometry(w, h, d, 2, rr) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, M); m.position.set(x, y, z);
  return shade(m);
}

// cylinder along z (wheels, sheaves, pins)
export function cylZ(M, r, len, x, y, z, seg = 24) {
  const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(g, M); m.position.set(x, y, z); return shade(m);
}
// cylinder along x
function cylX(M, r, len, x, y, z, seg = 20) {
  const g = new THREE.CylinderGeometry(r, r, len, seg); g.rotateZ(Math.PI / 2);
  const m = new THREE.Mesh(g, M); m.position.set(x, y, z); return shade(m);
}
// vertical cylinder from y0 up by h
export function cylY(M, r, h, x, y0, z, seg = 28) {
  const g = new THREE.CylinderGeometry(r, r, h, seg);
  const m = new THREE.Mesh(g, M); m.position.set(x, y0 + h / 2, z); return shade(m);
}

function rodGeo(a, b, r, seg = 6) {
  const va = V(a); const vb = V(b); const len = va.distanceTo(vb);
  if (len < 1e-4) return null;
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, vb.sub(va).normalize()));
  g.translate(va.x, va.y, va.z);
  return g;
}
export function rodMesh(M, a, b, r, seg = 8) { const g = rodGeo(a, b, r, seg); return g ? shade(new THREE.Mesh(g, M)) : new THREE.Group(); }

export function merged(geos, M) {
  const list = geos.filter(Boolean);
  if (!list.length) return new THREE.Group();
  const g = mergeGeometries(list, false); list.forEach((x) => x.dispose());
  return shade(new THREE.Mesh(g, M));
}

// a rod that can be re-aimed each frame (ropes, pendants, cylinder rods): unit cylinder scaled to the length
const UNIT = () => new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0);
export function liveRod(M, r) { const m = new THREE.Mesh(UNIT(), M); m.userData.r = r; m.castShadow = true; return m; }
export function setRod(m, a, b) {
  const va = V(a); const vb = V(b); const d = vb.clone().sub(va); const len = d.length();
  m.visible = len > 1e-3; if (!m.visible) return;
  m.position.copy(va); m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.scale.set(m.userData.r, len, m.userData.r);
}

// hydraulic cylinder between two points: fixed-length barrel at a, chrome rod to b
function hydro(M, r, barrelFrac = 0.62) {
  const g = new THREE.Group();
  const barrel = new THREE.Mesh(UNIT(), M.paint); const rod = new THREE.Mesh(UNIT(), M.chrome);
  barrel.castShadow = true; rod.castShadow = true; g.add(rod, barrel);
  let bl = null;
  g.userData.set = (a, b) => {
    const va = V(a); const d = V(b).sub(va); const len = d.length(); if (len < 1e-3) return;
    if (bl == null) bl = len * barrelFrac;
    g.position.copy(va); g.quaternion.setFromUnitVectors(UP, d.normalize());
    barrel.scale.set(r, Math.min(bl, len * 0.95), r); rod.scale.set(r * 0.55, len, r * 0.55);
  };
  return g;
}

// lattice section between a and b: square (4 chords) or triangular (3), with battens and zig-zag lacing, merged into one mesh
export function latticeGeos(a, b, { w, h = w, tri = false, bays, chord, lace, taper = null, up = null }) {
  const va = V(a); const vb = V(b); const len = va.distanceTo(vb); const dir = vb.clone().sub(va).normalize();
  const upv = up ? V(up) : (Math.abs(dir.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0));
  const s = new THREE.Vector3().crossVectors(dir, upv).normalize();
  const n = new THREE.Vector3().crossVectors(s, dir).normalize();
  const nb0 = Math.max(2, bays || Math.round(len / Math.max(w, 0.8)));
  const nb = LITE ? Math.max(2, Math.round(nb0 / 2)) : nb0;
  const cs = tri ? [[-0.5, -0.5], [0.5, -0.5], [0, 0.5]] : [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  const st = [];
  for (let i = 0; i <= nb; i += 1) {
    const t = i / nb; const k = taper ? taper(t) : 1;
    const P = va.clone().addScaledVector(dir, len * t);
    st.push(cs.map(([x, y]) => P.clone().addScaledVector(s, x * w * k).addScaledVector(n, y * h * k)));
  }
  const geos = []; const m = cs.length;
  for (let i = 0; i <= nb; i += 1) {
    for (let c = 0; c < m; c += 1) {
      const c2 = (c + 1) % m;
      geos.push(rodGeo(st[i][c], st[i][c2], lace));
      if (i < nb) {
        geos.push(rodGeo(st[i][c], st[i + 1][c], chord));
        geos.push(i % 2 ? rodGeo(st[i][c], st[i + 1][c2], lace) : rodGeo(st[i][c2], st[i + 1][c], lace));
      }
    }
  }
  return geos;
}
let LITE = false;                                  // phones / small screens: fewer lattice bays
const BOOM_TAPER = (t) => (t < 0.1 ? 0.55 + 4.5 * t : t > 0.86 ? 1 - ((t - 0.86) / 0.14) * 0.45 : 1);

// crawler track: pads around a stadium-shaped loop (length along x, height h, width w at side z)
function trackGeos(len, h, w, z, pad = 0.07) {
  const re = (h - pad) / 2; const st = len - 2 * re; const cy = h / 2;
  const per = 2 * st + 2 * Math.PI * re; const n = Math.max(12, Math.round(per / 0.3));
  const geos = [];
  for (let k = 0; k < n; k += 1) {
    let d = (per * k) / n; let x; let y; let ang;
    if (d < st) { x = -st / 2 + d; y = cy - re; ang = 0; } else if ((d -= st) < Math.PI * re) {
      const p = -Math.PI / 2 + d / re; x = st / 2 + re * Math.cos(p); y = cy + re * Math.sin(p); ang = p + Math.PI / 2;
    } else if ((d -= Math.PI * re) < st) { x = st / 2 - d; y = cy + re; ang = Math.PI; } else {
      d -= st; const p = Math.PI / 2 + d / re; x = -st / 2 + re * Math.cos(p); y = cy + re * Math.sin(p); ang = p + Math.PI / 2;
    }
    const g = new THREE.BoxGeometry(0.25, pad, w); g.rotateZ(ang); g.translate(x, y, z); geos.push(g);
  }
  return geos;
}
function addTrack(grp, M, len, h, w, z) {
  grp.add(merged(trackGeos(len, h, w, z), M.dark));
  const re = h / 2 - 0.05;
  grp.add(rbox(M.steel, len - 2 * re, h * 0.5, w * 0.6, 0, h / 2, z, 0.04));
  [-(len / 2 - h / 2), len / 2 - h / 2].forEach((x) => grp.add(cylZ(M.steel, re * 0.92, w * 0.9, x, h / 2, z)));
  const nr = Math.max(2, Math.round((len - h) / 1.2));
  for (let i = 0; i < nr; i += 1) grp.add(cylZ(M.dark, h * 0.17, w * 0.92, -(len - h) / 2 + ((len - h) * (i + 0.5)) / nr, h * 0.22, z, 14));
}

// tyre (rounded, lathe) + rim + hub; axis along z
function tyre(grp, M, x, z, r, w) {
  const ri = r * 0.62;
  const pts = [[ri, -w / 2], [r - 0.07, -w / 2], [r, -w / 2 + 0.07], [r, w / 2 - 0.07], [r - 0.07, w / 2], [ri, w / 2]].map(([a, b]) => new THREE.Vector2(a, b));
  const g = new THREE.LatheGeometry(pts, 30); g.rotateX(Math.PI / 2);
  const t = shade(new THREE.Mesh(g, M.rubber)); t.position.set(x, r, z); grp.add(t);
  grp.add(cylZ(M.rim, ri, w * 0.9, x, r, z, 24));
  grp.add(cylZ(M.dark, ri * 0.4, w * 0.96, x, r, z, 12));
}

// cab with glass on the front (+x) and both sides
function cab(M, lx, h, dz, cx, y0, cz) {
  const g = new THREE.Group();
  g.add(rbox(M.paint, lx, h, dz, cx, y0 + h / 2, cz, 0.1));
  g.add(rbox(M.glass, 0.04, h * 0.5, dz * 0.82, cx + lx / 2 + 0.005, y0 + h * 0.62, cz));
  [1, -1].forEach((s) => g.add(rbox(M.glass, lx * 0.7, h * 0.44, 0.04, cx + lx * 0.07, y0 + h * 0.62, cz + s * (dz / 2 + 0.005))));
  g.add(rbox(M.dark, lx * 0.9, 0.06, dz * 0.9, cx, y0 + h + 0.03, cz));
  return g;
}

// stack of counterweight slabs
function slabs(grp, M, n, w, t, d, x, y0, z, mat = M.cwt) {
  for (let i = 0; i < n; i += 1) grp.add(rbox(mat, w, t - 0.03, d, x, y0 + t * i + t / 2, z, 0.04));
}

// railing along a closed rectangle (deck edge)
function railing(M, x0, x1, z0, z1, y, h = 1.1) {
  const geos = [];
  const edges = [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]];
  edges.forEach(([[ax, az], [bx, bz]]) => {
    geos.push(rodGeo([ax, y + h, az], [bx, y + h, bz], 0.03), rodGeo([ax, y + h / 2, az], [bx, y + h / 2, bz], 0.02));
    const L = Math.hypot(bx - ax, bz - az); const n = Math.max(1, Math.round(L / 1.6));
    for (let i = 0; i <= n; i += 1) { const t = i / n; geos.push(rodGeo([ax + (bx - ax) * t, y, az + (bz - az) * t], [ax + (bx - ax) * t, y + h, az + (bz - az) * t], 0.025)); }
  });
  return merged(geos, M);
}

// boom in its own group pivoting at the foot pin; build(inner, L) draws along +x from 0 to L
function makePivot(base, tip, anim, build) {
  const g = new THREE.Group(); g.position.set(base[0], base[1], 0);
  const L = Math.hypot(tip[0] - base[0], tip[1] - base[1]); const a0 = Math.atan2(tip[1] - base[1], tip[0] - base[0]);
  const inner = new THREE.Group(); inner.rotation.z = a0; g.add(inner);
  build(inner, L);
  anim.boom = { pivot: g, base, L, a0 };
  return g;
}
const boomPt = (base, th, s, off = 0) => [base[0] + s * Math.cos(th) + off * Math.sin(th), base[1] + s * Math.sin(th) - off * Math.cos(th), 0];

function teleBoom(g, M, L, W, H, n) {
  const seg = L / n;
  for (let i = 0; i < n; i += 1) {
    const x0 = i === 0 ? -0.9 : i * seg - 0.7; const x1 = i === n - 1 ? L - 0.5 : (i + 1) * seg + 0.2; const k = 1 - 0.09 * i;
    g.add(rbox(M.paint, x1 - x0, H * k, W * k, (x0 + x1) / 2, 0, 0, Math.min(0.08, W * k * 0.15)));
    if (i < n - 1) g.add(rbox(M.dark, 0.22, H * k + 0.03, W * k + 0.03, x1 - 0.11, 0, 0, 0.02));
  }
  const kh = 1 - 0.09 * (n - 1);
  g.add(rbox(M.paint, 0.9, H * kh * 1.15, W * kh * 1.05, L - 0.45, -0.04, 0, 0.06));
  [-0.11, 0.11].forEach((z) => g.add(cylZ(M.dark, Math.max(0.12, H * kh * 0.5), Math.min(0.12, W * kh * 0.3), L - 0.02, -0.1, z * W * kh * 1.4)));
  g.add(cylZ(M.steel, Math.max(0.08, W * 0.14), W + 0.3, 0, 0, 0, 16));
}

function latticeBoom(g, M, L, W) {
  const bays = Math.max(6, Math.round(L / (W * 1.05)));
  g.add(merged(latticeGeos([0, 0, 0], [L - 0.7, 0, 0], { w: W, h: W, bays, chord: W * 0.045, lace: W * 0.018, taper: BOOM_TAPER, up: [0, 1, 0] }), M.paint));
  g.add(rbox(M.paint, 1.0, W * 0.6, W * 0.5, L - 0.55, 0, 0, 0.05));
  g.add(cylZ(M.dark, W * 0.32, W * 0.4, L - 0.05, -0.05, 0));
  g.add(cylZ(M.steel, W * 0.09, W * 0.8, 0, 0, 0, 16));
}

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------------------------------------------------------------- machines
const PAD_COL = { ok: 0x16a34a, warn: 0xd97706, stop: 0xdc2626 };
// pad loads from the ground estimate come in the order front right, front left, rear left, rear right (right = +z)
const LEG_SIDE = { 'Front right': [1, 1], 'Front left': [1, -1], 'Rear left': [-1, -1], 'Rear right': [-1, 1] };
function padMat(M, info, x, z, size) {
  const pad = (info.pads || []).find((p) => { const k = LEG_SIDE[p.name]; return k && Math.sign(k[0]) === Math.sign(x - (info.padCx || 0)) && Math.sign(k[1]) === Math.sign(z); });
  const [ml, mw] = info.mat || [size, size];
  const mat = pad ? new THREE.MeshStandardMaterial({ color: PAD_COL[pad.level] || PAD_COL.ok, roughness: 0.7, emissive: PAD_COL[pad.level] || 0, emissiveIntensity: 0.25 }) : M.timber;
  const m = rbox(mat, ml || size, 0.18, mw || size, x, 0.09, z, 0.02);
  if (pad && pad.load_t != null) info.padTags.push({ pos: [x, 0.9, z], text: `${pad.name}: ${pad.load_t} t`, level: pad.level });
  return m;
}

function wheeled(sc, fixed, upper, M, anim, loader, info = {}) {
  const base = sc.boom_base || [0, loader ? 2.4 : 2.8]; const tip = sc.tip;
  fixed.add(rbox(M.dark, 11.2, 0.45, 1.0, -0.7, 1.05, 0));                                   // chassis frame
  if (!loader) {
    fixed.add(rbox(M.paint, 9.0, 0.8, 2.55, -1.5, 1.7, 0, 0.08));                           // carrier deck
    fixed.add(cab(M, 1.9, 2.0, 1.2, 3.95, 1.3, 0.68));                                       // driver's cab, front left
    fixed.add(rbox(M.paint, 1.9, 1.2, 1.25, 3.95, 1.9, -0.66, 0.12));                        // engine hood
  } else {
    fixed.add(cab(M, 2.0, 2.2, 2.5, 3.9, 1.3, 0));                                           // truck cab
    fixed.add(rbox(M.steel, 6.2, 0.22, 2.5, -3.2, 1.5, 0, 0.03));                            // flatbed
    [1.2, -1.2].forEach((z) => fixed.add(rbox(M.paint, 6.2, 0.5, 0.06, -3.2, 1.85, z)));
  }
  fixed.add(rbox(M.dark, 0.25, 0.45, 2.5, 4.98, 1.0, 0, 0.05));                              // bumper
  const axles = loader ? [-4.6, -3.2, 3.6] : [-4.8, -3.3, 0.9, 2.4, 3.9];
  const tr = loader ? 0.52 : 0.62;
  axles.forEach((x) => [1.0, -1.0].forEach((z) => tyre(fixed, M, x, z, tr, 0.5)));
  if (!loader && !info.lite) carrierDetails(fixed, upper, M, axles, tr);
  const setup = info.outriggers || 'full';
  const onTyres = setup === 'on_tyres';
  const spread = info.spread_m || sc.outrigger_spread_m || (loader ? 5.5 : 7) * (setup === 'partial' ? 0.75 : 1);
  const sp = onTyres ? 1.25 : spread / 2;
  const cx = loader ? -2.0 : -1.28; const B = info.base_m || (loader ? 7.2 : 8.85);
  info.padCx = cx;
  [cx - B / 2, cx + B / 2].forEach((x) => {
    fixed.add(rbox(M.paint, 0.55, 0.42, 2.5, x, 1.15, 0, 0.04));
    [1, -1].forEach((s) => {
      const bl = Math.max(0.2, sp - 1.25);
      if (!onTyres) fixed.add(rbox(M.paint, 0.4, 0.32, bl, x, 1.15, s * (1.25 + bl / 2), 0.03));
      if (!onTyres && !info.lite && bl > 0.6) stripeBeamEnd(fixed, x, 1.25, bl, s);
      fixed.add(cylY(M.paint, 0.16, 0.6, x, 0.75, s * sp, 16));
      if (onTyres) return;                                                                   // jacks up, carrier on its tyres
      fixed.add(cylY(M.chrome, 0.1, 0.5, x, 0.28, s * sp, 12));
      fixed.add(cylY(M.dark, 0.36, 0.1, x, 0.18, s * sp, 24));
      fixed.add(padMat(M, info, x, s * sp, 1.2));
    });
  });
  if (onTyres) info.padTags.push({ pos: [3.9, 4.3, 1.4], text: 'On tyres: use the on-rubber chart', level: 'warn' });
  else if (setup === 'partial') info.padTags.push({ pos: [cx + B / 2, 2.4, sp + 0.6], text: 'Outriggers part extended', level: 'warn' });
  upper.add(cylY(M.dark, loader ? 0.6 : 1.15, 0.22, 0, 2.1, 0, 40));                          // slewing ring
  if (!loader) {
    upper.add(rbox(M.paint, 4.6, 0.5, 2.5, -1.9, 2.57, 0, 0.06));                           // superstructure frame
    upper.add(rbox(M.paint, 2.6, 0.9, 1.0, -2.6, 3.25, -0.75, 0.12));                       // engine / winch house
    upper.add(cylZ(M.rope, 0.32, 0.8, -1.7, 3.05, 0.35));                                    // hoist winch drum
    [1, -1].forEach((s) => upper.add(rbox(M.paint, 1.4, 0.9, 0.1, -0.2, 2.95, s * 0.52)));    // boom foot plates
    upper.add(cab(M, 1.7, 1.55, 0.9, 1.0, 2.35, 1.05));                                      // crane cab beside the boom
    const tail = sc.tail_m || 5;
    const nS = info.cwt_t ? clamp(Math.ceil(info.cwt_t / 6), 1, 8) : 3;
    slabs(upper, M, nS, 1.4, 0.42, 2.5, -tail + 0.7, 2.82, 0);
    if (info.cwt_t) info.padTags.push({ pos: [-tail + 0.7, 3.2 + nS * 0.42, 0], text: `Counterweight ${info.cwt_t} t`, level: 'info', upper: true });
  } else {
    upper.add(cylY(M.paint, 0.42, base[1] - 2.3, 0, 2.3, 0, 24));                           // column
    upper.add(rbox(M.dark, 0.5, 0.9, 0.4, -0.6, 2.6, 1.0, 0.05));                            // control stand
  }
  if (base && tip) {
    const v = sc.values || {}; const L0 = v.boom_m || Math.hypot(tip[0] - base[0], tip[1] - base[1]);
    const W = loader ? 0.38 : clamp(L0 / 45, 0.55, 1.1); const H = W * 1.25;
    const n = loader ? 4 : clamp(Math.round(L0 / 10) + 1, 3, 6);
    const kh = 1 - 0.09 * (n - 1);
    upper.add(makePivot(base, tip, anim, (g, L) => { teleBoom(g, M, L, W, H, n); if (!loader && !info.lite) boomHead(g, L, W * kh, H * kh, info.parts || 2); }));
    const hy = hydro(M, (loader ? 0.11 : 0.2) * (W / 0.8 + 0.4)); upper.add(hy);
    const A = loader ? [0.55, 2.4, 0] : [1.15, 2.35, 0]; const s = Math.min(anim.boom.L * 0.38, loader ? 2.2 : 8);
    anim.onBoom.push((th) => hy.userData.set(A, boomPt(base, th, s, H / 2)));
  }
}

function crawler(sc, fixed, upper, M, anim, excavator, info = {}) {
  const base = sc.boom_base || [0, excavator ? 2.0 : 2.6]; const tip = sc.tip;
  const tl = excavator ? 4.6 : 7.2; const th = excavator ? 0.9 : 1.2; const tz = excavator ? 1.25 : 1.6;
  [tz, -tz].forEach((z) => addTrack(fixed, M, tl, th, excavator ? 0.7 : 0.95, z));
  fixed.add(rbox(M.steel, excavator ? 2.4 : 3.2, 0.5, tz * 2 - 0.6, 0, th * 0.8, 0, 0.05));     // car body
  const ry = th * 0.8 + 0.25;
  upper.add(cylY(M.dark, excavator ? 0.95 : 1.3, 0.22, 0, ry, 0, 40));
  const fy = ry + 0.22;
  if (excavator) {
    upper.add(rbox(M.paint, 4.2, 1.1, 2.5, -1.0, fy + 0.55, 0, 0.12));
    upper.add(cab(M, 1.4, 1.6, 0.95, 0.5, fy, 0.75));
    upper.add(rbox(M.cwt, 1.0, 1.0, 2.5, -3.2, fy + 0.6, 0, 0.3));
    if (tip) {
      upper.add(makePivot(base, tip, anim, (g, L) => {
        g.add(rbox(M.paint, L - 0.2, 0.7, 0.5, L / 2 - 0.1, 0, 0, 0.08));
        g.add(cylZ(M.dark, 0.2, 0.6, L - 0.1, -0.2, 0)); g.add(cylZ(M.steel, 0.12, 0.8, 0, 0, 0));
      }));
      const hy = hydro(M, 0.16); upper.add(hy);
      anim.onBoom.push((t) => hy.userData.set([0.9, fy + 0.1, 0], boomPt(base, t, Math.min(anim.boom.L * 0.4, 3.2), 0.35)));
    }
    return;
  }
  upper.add(rbox(M.paint, 5.6, 0.5, 2.8, -1.6, fy + 0.25, 0, 0.05));                         // upper frame
  upper.add(rbox(M.paint, 3.4, 1.3, 1.9, -2.3, fy + 1.15, -0.4, 0.12));                       // machinery house
  upper.add(cab(M, 1.7, 1.7, 0.95, 0.35, fy + 0.05, 1.28));
  const W = tip ? clamp(Math.hypot(tip[0] - base[0], tip[1] - base[1]) / 30, 1.1, 2.0) : 1.4;
  [1, -1].forEach((s) => upper.add(rbox(M.paint, 1.3, 1.0, 0.14, -0.1, base[1], s * (W * 0.3 + 0.12))));
  const tail = sc.tail_m || 5.5;
  const nS = info.cwt_t ? clamp(Math.ceil(info.cwt_t / 10), 1, 9) : 4;
  slabs(upper, M, nS, 1.5, 0.46, 3.0, -tail + 0.75, fy + 0.5, 0);
  if (info.cwt_t) info.padTags.push({ pos: [-tail + 0.75, fy + 1.0 + nS * 0.46, 0], text: `Counterweight ${info.cwt_t} t`, level: 'info', upper: true });
  const G = [-1.9, base[1] + 3.8];
  const legs = [];
  [0.75, -0.75].forEach((z) => { legs.push(rodGeo([-0.8, fy + 0.5, z], [G[0], G[1], z * 0.8], 0.11), rodGeo([-3.5, fy + 0.5, z], [G[0], G[1], z * 0.8], 0.11)); });
  upper.add(merged(legs, M.paint));
  upper.add(cylZ(M.dark, 0.3, 1.4, G[0], G[1], 0));
  if (tip) {
    upper.add(makePivot(base, tip, anim, (g, L) => latticeBoom(g, M, L, W)));
    const ps = [0.4, -0.4].map((z) => { const r = liveRod(M.rope, 0.035); r.userData.z = z; upper.add(r); return r; });
    anim.onBoom.push((t) => { const tp = boomPt(base, t, anim.boom.L - 0.4); ps.forEach((r) => setRod(r, [G[0], G[1], r.userData.z], [tp[0], tp[1], r.userData.z * W * 0.8])); });
  }
}

function hammerhead(sc, fixed, upper, M, anim, info = {}) {
  const v = sc.values || {}; const H = v.tower_height_m || 20; const J = v.jib_m || 30; const CJ = 0.3 * J;
  const flat = info.tower_top === 'flat_top';
  fixed.add(rbox(M.concrete, 6, 1.5, 6, 0, -0.74, 0, 0.05));
  const mh = H - 1.3;
  fixed.add(merged(latticeGeos([0, 0, 0], [0, mh, 0], { w: 1.8, bays: Math.max(4, Math.round(mh / 1.9)), chord: 0.09, lace: 0.04 }), M.paint));
  for (let y = 5.8; y < mh; y += 5.8) fixed.add(rbox(M.paint, 1.98, 0.14, 1.98, 0, y, 0));
  upper.add(cylY(M.dark, 1.15, 0.3, 0, H - 1.3, 0, 32));
  upper.add(rbox(M.paint, 2.4, 0.7, 2.4, 0, H - 0.65, 0, 0.05));                             // slewing unit
  upper.add(merged(latticeGeos([0.9, H + 0.8, 0], [J, H + 0.8, 0], { w: 1.3, h: 1.6, tri: true, bays: Math.max(6, Math.round(J / 2)), chord: 0.07, lace: 0.035, up: [0, 1, 0] }), M.paint));
  upper.add(rbox(M.paint, 0.3, 1.5, 1.3, J + 0.1, H + 0.75, 0));                             // jib tip frame
  [0.9, -0.9].forEach((z) => upper.add(rbox(M.paint, CJ + 1, 0.35, 0.25, -(CJ + 1) / 2 + 0.6, H + 0.17, z)));
  upper.add(rbox(M.grating, CJ, 0.05, 1.6, -CJ / 2, H + 0.37, 0));
  upper.add(railing(M.paint, -CJ, 0, -0.95, 0.95, H + 0.37, 1.0));
  for (let i = 0; i < 4; i += 1) upper.add(rbox(M.concrete, 0.55, 2.2, 2.0, -CJ + 0.4 + i * 0.6, H - 0.9, 0, 0.03));
  upper.add(cylZ(M.rope, 0.38, 1.0, -CJ + 3.4, H + 0.85, 0));
  upper.add(rbox(M.dark, 0.8, 0.7, 0.7, -CJ + 3.4, H + 0.75, 0.9, 0.06));
  const A = [0, H + 7.5, 0]; const cat = [];
  if (!flat) {
  [[0.9, 0.9], [0.9, -0.9], [-0.9, 0.9], [-0.9, -0.9]].forEach(([x, z]) => cat.push(rodGeo([x, H, z], A, 0.09)));
  [2.5, 5].forEach((y) => { const k = 1 - y / 7.5; [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]].forEach(([a, b, c, d]) => cat.push(rodGeo([a * 0.9 * k, H + y, b * 0.9 * k], [c * 0.9 * k, H + y, d * 0.9 * k], 0.04))); });
  upper.add(merged(cat, M.paint));
  upper.add(merged([rodGeo(A, [0.38 * J, H + 1.6, 0], 0.05), rodGeo(A, [0.75 * J, H + 1.6, 0], 0.05),
    rodGeo(A, [-CJ + 0.3, H + 0.35, 0.8], 0.05), rodGeo(A, [-CJ + 0.3, H + 0.35, -0.8], 0.05)], M.steel));
  } else upper.add(merged(latticeGeos([0, H + 0.8, 0], [-CJ + 0.4, H + 0.8, 0], { w: 1.3, h: 1.6, tri: true, bays: Math.max(3, Math.round(CJ / 2)), chord: 0.07, lace: 0.035, up: [0, 1, 0] }), M.paint));
  upper.add(cab(M, 1.8, 2.0, 1.5, 1.8, H - 2.1, 1.75));
  if (sc.tip) {
    const tg = new THREE.Group(); tg.position.x = sc.tip[0];
    tg.add(rbox(M.paint, 1.6, 0.4, 1.45, 0, H - 0.15, 0, 0.05));
    [[0.6, 0.6], [0.6, -0.6], [-0.6, 0.6], [-0.6, -0.6]].forEach(([x, z]) => tg.add(cylZ(M.dark, 0.13, 0.1, x, H + 0.1, z, 12)));
    [0.35, -0.35].forEach((x) => tg.add(cylZ(M.dark, 0.25, 0.1, x, sc.tip[1] + 0.05, 0, 16)));
    upper.add(tg); anim.trolley = tg; anim.maxR = J * 0.97;
  }
}

function luffingTower(sc, fixed, upper, M, anim) {
  const v = sc.values || {}; const H = v.tower_height_m || 20;
  const base = sc.boom_base || [0, H + 1.5];
  fixed.add(rbox(M.concrete, 6, 1.5, 6, 0, -0.74, 0, 0.05));
  fixed.add(merged(latticeGeos([0, 0, 0], [0, H - 0.3, 0], { w: 2.0, bays: Math.max(4, Math.round(H / 2)), chord: 0.1, lace: 0.045 }), M.paint));
  upper.add(cylY(M.dark, 1.2, 0.3, 0, H - 0.3, 0, 32));
  upper.add(rbox(M.paint, 4, 1.5, 4, 0, H + 0.75, 0, 0.08));                                 // machinery deck
  upper.add(rbox(M.paint, 5.5, 0.6, 2.2, -4.75, H + 0.6, 0, 0.05));                          // counter-jib
  for (let i = 0; i < 3; i += 1) upper.add(rbox(M.concrete, 0.6, 1.8, 2.2, -7.1 + i * 0.65, H - 0.55, 0, 0.03));
  upper.add(rbox(M.paint, 2.6, 1.3, 2.4, -3.6, H + 1.55, 0, 0.12));                          // winch house
  const Ap = [-0.2, H + 7.5];
  upper.add(merged([[1, 0.9], [1, -0.9], [-1, 0.9], [-1, -0.9]].map(([x, z]) => rodGeo([x, H + 1.5, z], [Ap[0], Ap[1], z * 0.5], 0.13)), M.paint));
  upper.add(cylZ(M.dark, 0.3, 1.2, Ap[0], Ap[1], 0));
  upper.add(cab(M, 1.8, 1.9, 1.5, 2.7, H - 0.2, 1.7));
  if (sc.tip) {
    upper.add(makePivot(base, sc.tip, anim, (g, L) => latticeBoom(g, M, L, 1.2)));
    const ps = [0.35, -0.35].map((z) => { const r = liveRod(M.rope, 0.035); r.userData.z = z; upper.add(r); return r; });
    anim.onBoom.push((t) => { const tp = boomPt(base, t, anim.boom.L - 0.4); ps.forEach((r) => setRod(r, [Ap[0], Ap[1], r.userData.z], [tp[0], tp[1], r.userData.z])); });
  }
}

function selfErecting(sc, fixed, upper, M, anim) {
  const v = sc.values || {}; const H = v.tower_height_m || 16; const J = v.jib_m || 26;
  const sp = (sc.outrigger_spread_m || 4.5) / 2;
  fixed.add(rbox(M.paint, sp * 2, 0.45, 0.5, 0, 0.75, 0, 0.04)); fixed.add(rbox(M.paint, 0.5, 0.45, sp * 2, 0, 0.75, 0, 0.04));
  [[sp, 0], [-sp, 0], [0, sp], [0, -sp]].forEach(([x, z]) => {
    fixed.add(cylY(M.chrome, 0.08, 0.4, x, 0.3, z, 12)); fixed.add(cylY(M.dark, 0.3, 0.1, x, 0.18, z, 20));
    fixed.add(rbox(M.timber, 1.0, 0.18, 1.0, x, 0.09, z, 0.02));
  });
  [1.6, -1.6].forEach((x) => [0.8, -0.8].forEach((z) => tyre(fixed, M, x * 0.6, z * 0.55, 0.32, 0.25)));
  upper.add(cylY(M.dark, 0.8, 0.12, 0, 0.98, 0, 32));
  upper.add(rbox(M.paint, 2.6, 0.3, 1.9, -0.5, 1.25, 0, 0.04));
  slabs(upper, M, 3, 1.4, 0.42, 1.8, -1.2, 1.4, 0, M.concrete);
  const m1 = H * 0.55;
  upper.add(merged(latticeGeos([0, 1.1, 0], [0, m1, 0], { w: 1.3, bays: Math.max(3, Math.round(m1 / 1.5)), chord: 0.07, lace: 0.03 }), M.paint));
  upper.add(merged(latticeGeos([0, m1 - 0.8, 0], [0, H, 0], { w: 1.05, bays: Math.max(3, Math.round((H - m1) / 1.4)), chord: 0.06, lace: 0.028 }), M.paint));
  upper.add(merged(latticeGeos([0.3, H + 0.45, 0], [J, H + 0.45, 0], { w: 1.0, h: 0.9, tri: true, bays: Math.max(6, Math.round(J / 1.6)), chord: 0.055, lace: 0.026, up: [0, 1, 0] }), M.paint));
  upper.add(cylZ(M.dark, 0.12, 1.2, J * 0.45, H + 0.45, 0, 12));                             // folding joint
  upper.add(rbox(M.paint, 3.2, 0.3, 0.9, -1.6, H + 0.3, 0, 0.03));
  upper.add(rodMesh(M.paint, [0, H, 0], [0, H + 3.5, 0], 0.08));
  upper.add(merged([rodGeo([0, H + 3.5, 0], [0.55 * J, H + 0.9, 0], 0.03), rodGeo([0, H + 3.5, 0], [-3, H + 0.45, 0], 0.03)], M.rope));
  upper.add(rbox(M.dark, 0.45, 0.7, 0.3, sp - 0.4, 1.5, 0.9, 0.05));                         // ground control box
  if (sc.tip) {
    const tg = new THREE.Group(); tg.position.x = sc.tip[0];
    tg.add(rbox(M.paint, 1.0, 0.32, 0.9, 0, H - 0.12, 0, 0.04));
    tg.add(cylZ(M.dark, 0.2, 0.1, 0, sc.tip[1] + 0.05, 0, 14));
    upper.add(tg); anim.trolley = tg; anim.maxR = J * 0.97;
  }
}

function offshore(sc, fixed, upper, M, anim) {
  const base = sc.boom_base || [0, 7]; const py = base[1];
  fixed.add(rbox(M.grating, 24, 0.5, 14, 4, -0.25, 0, 0.05));
  fixed.add(railing(M.paint, -8, 16, -7, 7, 0, 1.1));
  fixed.add(merged([[-6, -5.5], [-6, 5.5], [14, -5.5], [14, 5.5]].map(([x, z]) => rodGeo([x, -0.5, z], [x, -6.6, z], 0.6, 20)), M.paint));
  fixed.add(cylY(M.paint, 1.1, py - 1.4, 0, 0, 0, 32));
  fixed.add(cylY(M.dark, 1.4, 0.2, 0, py - 1.4, 0, 32));
  upper.add(cylY(M.dark, 1.3, 0.25, 0, py - 1.2, 0, 32));
  upper.add(rbox(M.paint, 4.5, 2.0, 3.2, -0.8, py - 0.15, 0, 0.15));
  upper.add(cab(M, 1.6, 1.8, 1.1, 1.0, py - 1.0, 2.15));
  const G = [-2.2, py + 5];
  upper.add(merged([0.9, -0.9].flatMap((z) => [rodGeo([-1.2, py + 0.85, z * 1.3], [G[0], G[1], z], 0.12), rodGeo([-2.9, py + 0.85, z * 1.3], [G[0], G[1], z], 0.12)]), M.paint));
  if (sc.tip) {
    const W = clamp(Math.hypot(sc.tip[0], sc.tip[1] - py) / 28, 1.0, 1.7);
    upper.add(makePivot(base, sc.tip, anim, (g, L) => latticeBoom(g, M, L, W)));
    const ps = [0.35, -0.35].map((z) => { const r = liveRod(M.rope, 0.035); r.userData.z = z; upper.add(r); return r; });
    anim.onBoom.push((t) => { const tp = boomPt(base, t, anim.boom.L - 0.4); ps.forEach((r) => setRod(r, [G[0], G[1], r.userData.z], [tp[0], tp[1], r.userData.z * 1.6])); });
  }
}

function harbour(sc, fixed, upper, M, anim) {
  const base = sc.boom_base || [0, 9]; const py = base[1];
  [[3, 3], [3, -3], [-3, 3], [-3, -3]].forEach(([x, z]) => {
    fixed.add(rbox(M.paint, 0.9, py - 2.0, 0.9, x, (py - 2.0) / 2 + 0.6, z, 0.06));
    fixed.add(rbox(M.dark, 1.8, 0.5, 1.1, x, 0.85, z, 0.05));
    [-0.55, 0.55].forEach((dx) => tyre(fixed, M, x + dx, z, 0.45, 0.4));
  });
  fixed.add(rbox(M.paint, 7.2, 0.8, 7.2, 0, py - 1.6, 0, 0.08));
  upper.add(cylY(M.dark, 1.6, 0.3, 0, py - 1.2, 0, 36));
  upper.add(rbox(M.paint, 6.2, 2.2, 3.4, -1.6, py + 0.2, 0, 0.15));
  upper.add(rbox(M.paint, 1.0, 9, 1.0, 0.2, py + 5.8, -1.3, 0.05));
  upper.add(cab(M, 1.8, 1.8, 1.4, 0.6, py + 10.3, -1.3));
  slabs(upper, M, 3, 1.4, 0.65, 3.4, -5.4, py - 0.9, 0);
  if (sc.tip) {
    const W = clamp(Math.hypot(sc.tip[0], sc.tip[1] - py) / 26, 1.2, 1.9);
    upper.add(makePivot(base, sc.tip, anim, (g, L) => latticeBoom(g, M, L, W)));
    const hy = hydro(M, 0.3); upper.add(hy);
    anim.onBoom.push((t) => hy.userData.set([2.0, py - 0.7, 0], boomPt(base, t, Math.min(anim.boom.L * 0.33, 12), W * 0.5)));
  }
}

function floating(sc, fixed, upper, M, anim) {
  const v = sc.values || {}; const deck = v.deck_height_m ?? 2.9;
  const base = sc.boom_base || [0, deck + 1.6]; const py = base[1];
  fixed.add(rbox(M.hull, 21, deck + 1.2, 12, 0, (deck - 1.2) / 2, 0, 0.4));
  fixed.add(rbox(M.red, 21.04, 0.35, 12.04, 0, 0.05, 0, 0.1));
  fixed.add(rbox(M.grating, 20.4, 0.06, 11.4, 0, deck + 0.03, 0));
  fixed.add(railing(M.paint, -10.2, 10.2, -5.7, 5.7, deck, 1.0));
  [[-9, 5], [-9, -5], [9, 5], [9, -5]].forEach(([x, z]) => fixed.add(cylY(M.dark, 0.25, 0.6, x, deck, z, 16)));
  upper.add(cylY(M.dark, 1.6, 0.25, 0, deck, 0, 36));
  upper.add(rbox(M.paint, 5, 1.4, 4, -1.0, deck + 0.95, 0, 0.12));
  upper.add(cab(M, 1.6, 1.7, 1.2, 1.2, deck + 0.3, 2.4));
  slabs(upper, M, 3, 1.6, 0.5, 3.6, -(sc.tail_m || 6) + 0.8, deck + 0.3, 0);
  const G = [-3.0, py + 8];
  upper.add(merged([1.1, -1.1].flatMap((z) => [rodGeo([-1.2, deck + 1.6, z * 1.4], [G[0], G[1], z], 0.15), rodGeo([-4.2, deck + 1.6, z * 1.4], [G[0], G[1], z], 0.15)]), M.paint));
  if (sc.tip) {
    const W = clamp(Math.hypot(sc.tip[0], sc.tip[1] - py) / 26, 1.2, 2.0);
    upper.add(makePivot(base, sc.tip, anim, (g, L) => latticeBoom(g, M, L, W)));
    const ps = [0.45, -0.45].map((z) => { const r = liveRod(M.rope, 0.04); r.userData.z = z; upper.add(r); return r; });
    anim.onBoom.push((t) => { const tp = boomPt(base, t, anim.boom.L - 0.4); ps.forEach((r) => setRod(r, [G[0], G[1], r.userData.z], [tp[0], tp[1], r.userData.z * 1.6])); });
  }
}

function derrick(sc, fixed, upper, M, anim) {
  const v = sc.values || {}; const Mh = v.mast_m || 8; const base = sc.boom_base || [0, 1.2];
  fixed.add(rbox(M.concrete, 3, 0.6, 3, 0, -0.3, 0, 0.04));
  const anchors = [[-Mh * 0.9, 0], [-Mh * 0.35, Mh * 0.8], [-Mh * 0.35, -Mh * 0.8], [Mh * 0.5, Mh * 0.9], [Mh * 0.5, -Mh * 0.9]];
  fixed.add(merged(anchors.map(([x, z]) => rodGeo([0, Mh, 0], [x, 0.3, z], 0.03)), M.rope));
  anchors.forEach(([x, z]) => fixed.add(rbox(M.concrete, 0.9, 0.6, 0.9, x, 0.0, z, 0.03)));
  fixed.add(rbox(M.paint, 1.8, 1.3, 1.6, -2.6, 0.65, 2.2, 0.1));
  [-0.35, 0.35].forEach((dx) => fixed.add(cylZ(M.rope, 0.3, 1.2, -2.6 + dx, 1.45, 2.2)));
  upper.add(merged(latticeGeos([0, 0, 0], [0, Mh, 0], { w: 0.6, bays: Math.max(4, Math.round(Mh / 0.9)), chord: 0.05, lace: 0.022 }), M.paint));
  upper.add(cylY(M.dark, 0.35, 0.25, 0, Mh, 0, 20));
  if (sc.tip) {
    upper.add(makePivot(base, sc.tip, anim, (g, L) => latticeBoom(g, M, L, 0.7)));
    const r = liveRod(M.rope, 0.03); upper.add(r);
    anim.onBoom.push((t) => setRod(r, [0, Mh, 0], boomPt(base, t, anim.boom.L - 0.3)));
  }
}

function spider(sc, fixed, upper, M, anim) {
  const base = sc.boom_base || [0, 1.3]; const sp = (sc.outrigger_spread_m || 4.5) / 2;
  [0.55, -0.55].forEach((z) => addTrack(fixed, M, 2.4, 0.45, 0.28, z));
  fixed.add(rbox(M.paint, 2.4, 0.7, 1.3, 0, 0.85, 0, 0.1));
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => {
    fixed.add(rodMesh(M.paint, [a * 0.4, 0.9, b * 0.3], [a * sp * 0.8, 1.5, b * sp * 0.8], 0.08));
    fixed.add(rodMesh(M.paint, [a * sp * 0.8, 1.5, b * sp * 0.8], [a * sp, 0.15, b * sp], 0.07));
    fixed.add(cylY(M.dark, 0.18, 0.06, a * sp, 0.12, b * sp, 16));
    fixed.add(rbox(M.timber, 0.6, 0.12, 0.6, a * sp, 0.06, b * sp, 0.02));
  });
  upper.add(cylY(M.dark, 0.45, 0.1, 0, 1.2, 0, 24));
  upper.add(rbox(M.paint, 1.0, 0.35, 0.8, -0.25, 1.47, 0, 0.06));
  if (sc.tip) {
    upper.add(makePivot(base, sc.tip, anim, (g, L) => teleBoom(g, M, L, 0.32, 0.4, clamp(Math.round(L / 3) + 1, 3, 6))));
    const hy = hydro(M, 0.07); upper.add(hy);
    anim.onBoom.push((t) => hy.userData.set([0.45, 1.3, 0], boomPt(base, t, Math.min(anim.boom.L * 0.3, 1.8), 0.2)));
  }
}

function pickCarry(sc, fixed, upper, M, anim) {
  const base = sc.boom_base || [0, 2.0];
  fixed.add(rbox(M.paint, 4.6, 1.3, 2.5, -2.7, 1.55, 0, 0.12));
  fixed.add(rbox(M.paint, 3.6, 1.0, 2.3, 2.0, 1.4, 0, 0.1));
  fixed.add(cylY(M.dark, 0.32, 1.2, -0.1, 0.8, 0, 20));
  fixed.add(cab(M, 1.4, 1.5, 1.2, -1.2, 2.2, 0.55));
  [-3.9, -2.4, 2.0].forEach((x) => [1.05, -1.05].forEach((z) => tyre(fixed, M, x, z, 0.65, 0.55)));
  if (sc.tip) {
    upper.add(makePivot(base, sc.tip, anim, (g, L) => teleBoom(g, M, L, 0.7, 0.85, clamp(Math.round(L / 6) + 1, 3, 5))));
    const hs = [0.5, -0.5].map((z) => { const h = hydro(M, 0.16); h.userData.z = z; upper.add(h); return h; });
    anim.onBoom.push((t) => hs.forEach((h) => { const p = boomPt(base, t, Math.min(anim.boom.L * 0.4, 5), 0.42); h.userData.set([2.6, 1.9, h.userData.z], [p[0], p[1], h.userData.z * 0.6]); }));
  }
}

function overhead(sc, fixed, M, anim) {
  const v = sc.values || {}; const span = v.span_m || 16; const Hr = v.runway_height_m || 8; const len = Math.max(20, span);
  const gantry = sc.type === 'gantry_crane';
  [0, span].forEach((x) => {
    if (gantry) {
      fixed.add(rbox(M.steel, 0.2, 0.15, len + 10, x, 0.075, 0));
      fixed.add(merged([2.6, -2.6].map((z) => rodGeo([x, 0.9, z], [x, Hr - 0.2, z * 0.25], 0.28, 14)), M.paint));
      fixed.add(rbox(M.paint, 0.8, 0.5, 6.2, x, 0.95, 0, 0.05));
      [2.6, -2.6].forEach((z) => { fixed.add(rbox(M.dark, 0.7, 0.55, 1.6, x, 0.45, z, 0.04)); [-0.45, 0.45].forEach((dz) => fixed.add(cylX(M.steel, 0.25, 0.3, x, 0.27, z + dz))); });
    } else {
      [-len / 2, 0, len / 2].forEach((z) => {
        fixed.add(rbox(M.steel, 0.45, Hr - 0.7, 0.45, x, (Hr - 0.7) / 2, z, 0.02));
        fixed.add(rbox(M.concrete, 1.0, 0.3, 1.0, x, 0.15, z, 0.02));
      });
      fixed.add(rbox(M.steel, 0.5, 0.7, len + 0.5, x, Hr - 0.35, 0, 0.02));
      fixed.add(rbox(M.dark, 0.12, 0.12, len + 0.5, x, Hr + 0.06, 0));
      fixed.add(rbox(M.paint, 0.9, 0.6, 3.2, x, Hr + 0.42, 0, 0.06));
    }
  });
  if (gantry) fixed.add(rbox(M.paint, span + 1.6, 1.4, 1.2, span / 2, Hr + 0.5, 0, 0.06));
  else [0.75, -0.75].forEach((z) => fixed.add(rbox(M.paint, span, 1.0, 0.45, span / 2, Hr + 0.62, z, 0.05)));
  if (sc.tip) {
    const top = gantry ? Hr + 1.2 : Hr + 1.12;
    const tg = new THREE.Group(); tg.position.x = sc.tip[0];
    tg.add(rbox(M.paint, 1.7, 0.5, 2.1, 0, top + 0.25, 0, 0.06));
    tg.add(cylX(M.rope, 0.3, 1.0, 0, top + 0.7, 0.3));
    tg.add(rbox(M.dark, 0.5, 0.45, 0.5, 0.75, top + 0.72, -0.5, 0.05));
    tg.add(rodMesh(M.rope, [0, top, 0], [0, sc.tip[1], 0], 0.03));
    fixed.add(tg); anim.trolley = tg; anim.maxR = span - 1;
  }
}

function telehandler(sc, upper, M) {
  const L = sc.load || {};
  upper.add(rbox(M.paint, 5.0, 0.9, 2.1, -0.7, 1.15, 0, 0.12));
  upper.add(cab(M, 1.4, 1.7, 0.9, -0.5, 1.6, -0.7));
  upper.add(rbox(M.paint, 1.8, 0.7, 0.8, -2.2, 1.95, 0.6, 0.12));
  [-2.4, 1.0].forEach((x) => [1.05, -1.05].forEach((z) => tyre(upper, M, x, z, 0.62, 0.5)));
  [1, -1].forEach((s) => { upper.add(rodMesh(M.paint, [1.6, 1.0, s * 0.8], [1.9, 0.15, s * 1.4], 0.09)); upper.add(rbox(M.dark, 0.5, 0.1, 0.5, 1.9, 0.05, s * 1.4, 0.02)); });
  if (!sc.tip) return;
  const pv = [-2.6, 2.4]; const [tx, ty] = sc.tip; const len = Math.hypot(tx - pv[0], ty - pv[1]); const ang = Math.atan2(ty - pv[1], tx - pv[0]);
  const bg = new THREE.Group(); bg.position.set(pv[0], pv[1], 0); bg.rotation.z = ang;
  teleBoom(bg, M, len, 0.5, 0.55, 3); upper.add(bg);
  const hy = hydro(M, 0.12); upper.add(hy);
  hy.userData.set([-0.6, 1.6, 0], [pv[0] + 2.2 * Math.cos(ang) + 0.27 * Math.sin(ang), pv[1] + 2.2 * Math.sin(ang) - 0.27 * Math.cos(ang), 0]);
  if (!(sc.slings && sc.slings.legs)) {
    const fy = ty - 0.5; const x0 = (sc.radius_m ?? tx) - (L.l || 1.2) / 2;
    upper.add(rbox(M.dark, 0.12, 1.0, 1.2, x0 - 0.06, fy + 0.5, 0));
    [0.35, -0.35].forEach((z) => upper.add(rbox(M.steel, L.l || 1.2, 0.06, 0.12, x0 + (L.l || 1.2) / 2, fy, z)));
  }
}

function forklift(sc, upper, M) {
  const L = sc.load || {};
  upper.add(rbox(M.paint, 2.4, 0.9, 1.25, -1.6, 0.85, 0, 0.12));
  upper.add(rbox(M.cwt, 0.7, 1.2, 1.25, -3.05, 1.0, 0, 0.2));
  upper.add(rbox(M.dark, 0.5, 0.5, 0.55, -1.9, 1.55, 0, 0.1));
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 8, 20), M.dark); sw.position.set(-1.15, 1.75, 0); sw.rotation.y = Math.PI / 2; sw.rotation.x = 0.5; upper.add(sw);
  upper.add(merged([[-2.6, 0.58], [-2.6, -0.58], [-1.0, 0.58], [-1.0, -0.58]].map(([x, z]) => rodGeo([x, 1.3, z], [x, 2.5, z], 0.04)), M.dark));
  upper.add(rbox(M.dark, 1.8, 0.07, 1.25, -1.8, 2.52, 0));
  [0.62, -0.62].forEach((z) => { tyre(upper, M, -0.75, z, 0.42, 0.3); tyre(upper, M, -2.5, z, 0.35, 0.26); });
  const top = Math.max((L.bottom || 0) + (L.h || 1) + 1.0, 3.0);
  [0.45, -0.45].forEach((z) => upper.add(rbox(M.dark, 0.14, top, 0.1, -0.05, top / 2, z)));
  [0.3, -0.3].forEach((z) => upper.add(rbox(M.dark, 0.1, top * 0.9, 0.08, 0.06, top * 0.45 + 0.1, z)));
  const fy = Math.max(0.05, (L.bottom || 0) - 0.05);
  upper.add(rbox(M.dark, 0.1, 0.9, 1.1, 0.15, fy + 0.45, 0));
  const fl = Math.max(1.0, (L.l || 1.2) * 0.9);
  [0.35, -0.35].forEach((z) => upper.add(rbox(M.steel, fl, 0.06, 0.12, 0.2 + fl / 2, fy, z)));
}

function hoistFrame(sc, fixed, M) {
  if (!sc.tip) return;
  const Hb = sc.tip[1] + 0.9;
  fixed.add(merged([-4, 4].flatMap((x) => [rodGeo([x, 0.3, 1.3], [x * 0.6, Hb, 0], 0.11), rodGeo([x, 0.3, -1.3], [x * 0.6, Hb, 0], 0.11), rodGeo([x, 0.6, 1.3], [x, 0.6, -1.3], 0.08)]), M.paint));
  [-4, 4].forEach((x) => [1.3, -1.3].forEach((z) => fixed.add(cylZ(M.dark, 0.15, 0.1, x, 0.15, z, 14))));
  fixed.add(rbox(M.paint, 9, 0.5, 0.3, 0, Hb + 0.25, 0, 0.03));
  fixed.add(rbox(M.dark, 0.6, 0.25, 0.45, 0, Hb - 0.12, 0, 0.04));
  fixed.add(rbox(M.red, 0.45, 0.6, 0.4, 0, Hb - 0.55, 0, 0.08));
}

function jacks(sc, fixed, M) {
  const L = sc.load || {}; const b = L.bottom || 0; const x = L.x ?? 0;
  if (b < 0.05) return;
  const dx = Math.max(0.2, (L.l || 2) / 2 - 0.3); const dz = Math.max(0.15, (L.w || 1.5) / 2 - 0.25);
  [[dx, dz], [dx, -dz], [-dx, dz], [-dx, -dz]].forEach(([a, c]) => {
    fixed.add(cylY(M.red, 0.16, b * 0.55, x + a, 0, c, 16));
    fixed.add(cylY(M.chrome, 0.1, b * 0.45, x + a, b * 0.55, c, 12));
  });
  [-dx - 0.6, dx + 0.6].forEach((a) => {
    const n = Math.max(1, Math.floor(b / 0.15));
    for (let i = 0; i < n; i += 1) fixed.add(rbox(M.timber, i % 2 ? 0.25 : 0.9, 0.14, i % 2 ? 0.9 : 0.25, x + a, 0.07 + i * 0.15, 0, 0.01));
  });
}

// ---------------------------------------------------------------- entry point
export function buildReal(sc, fixed, upper, M, info0 = {}) {
  const info = { ...info0, padTags: [] };
  LITE = !!info.lite;
  const anim = { onBoom: [], padTags: info.padTags }; const t = sc.type; const fam = sc.family;
  if (fam === 'overhead') overhead(sc, fixed, M, anim);
  else if (fam === 'forklift') forklift(sc, upper, M);
  else if (fam === 'telehandler') telehandler(sc, upper, M);
  else if (fam === 'jacking') jacks(sc, fixed, M);
  else if (fam === 'hoist') hoistFrame(sc, fixed, M);
  else if (t === 'tower_crane' || (fam === 'tower' && !['luffing_tower_crane', 'self_erecting_tower_crane'].includes(t))) hammerhead(sc, fixed, upper, M, anim, info);
  else if (t === 'luffing_tower_crane') luffingTower(sc, fixed, upper, M, anim);
  else if (t === 'self_erecting_tower_crane') selfErecting(sc, fixed, upper, M, anim);
  else if (t === 'crawler_crane') crawler(sc, fixed, upper, M, anim, false, info);
  else if (t === 'excavator') crawler(sc, fixed, upper, M, anim, true);
  else if (t === 'offshore_crane') offshore(sc, fixed, upper, M, anim);
  else if (t === 'port_crane') harbour(sc, fixed, upper, M, anim);
  else if (t === 'floating_crane') floating(sc, fixed, upper, M, anim);
  else if (t === 'derrick_crane') derrick(sc, fixed, upper, M, anim);
  else if (t === 'spider_crane') spider(sc, fixed, upper, M, anim);
  else if (t === 'pick_and_carry_crane') pickCarry(sc, fixed, upper, M, anim);
  else if (fam === 'boom') wheeled(sc, fixed, upper, M, anim, t === 'loader_crane', info);
  if (anim.boom) anim.onBoom.forEach((fn) => fn(anim.boom.a0));
  return anim;
}

// hook block with side plates, sheaves and a hook; hook point (bottom of the block) at y
export function hookBlock(x, y, h, color = 0xf97316) {
  const g = new THREE.Group();
  const P = new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.45 });
  const D = new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: 0.5, roughness: 0.5 });
  const S = new THREE.MeshStandardMaterial({ color: 0xb8bfc8, metalness: 0.85, roughness: 0.3 });
  const bh = Math.max(0.5, h || 0.9);
  [0.2, -0.2].forEach((z) => g.add(rbox(P, 0.75, bh * 0.68, 0.08, x, y + bh * 0.6, z, 0.03)));
  [0.07, -0.07].forEach((z) => g.add(cylZ(D, 0.27, 0.09, x, y + bh * 0.64, z, 20)));
  g.add(rbox(P, 0.8, 0.16, 0.52, x, y + bh - 0.08, 0, 0.04));
  g.add(rbox(D, 0.5, 0.1, 0.44, x, y + bh * 0.26, 0, 0.02));
  g.add(cylY(S, 0.055, 0.2, x, y + 0.08, 0, 12));
  const hk = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 10, 24, Math.PI * 1.5), S);
  hk.position.set(x, y - 0.02, 0); hk.rotation.z = Math.PI * 0.75; hk.castShadow = true; g.add(hk);
  return g;
}

// sky and ground textures for the real look
export function skyTexture(dark) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const ctx = c.getContext('2d'); const gr = ctx.createLinearGradient(0, 0, 0, 256);
  if (dark) { gr.addColorStop(0, '#0b1626'); gr.addColorStop(0.6, '#1e3a5f'); gr.addColorStop(1, '#3b4d66'); } else { gr.addColorStop(0, '#5b9bd5'); gr.addColorStop(0.65, '#b9d7ee'); gr.addColorStop(1, '#eef3f7'); }
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function groundTexture(dark, size) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d'); ctx.fillStyle = dark ? '#3a3f45' : '#a8a39a'; ctx.fillRect(0, 0, 256, 256);
  let s = 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 2600; i += 1) {
    const l = dark ? 40 + rnd() * 40 : 120 + rnd() * 70;
    ctx.fillStyle = `rgba(${l},${l - 4},${l - 10},${0.35 + rnd() * 0.4})`;
    const r = 0.6 + rnd() * 1.8; ctx.fillRect(rnd() * 256, rnd() * 256, r, r);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(size / 8, size / 8); t.anisotropy = 4;
  return t;
}

// ---------------------------------------------------------------- people on the ground
export function person(vest = 0xd9f99d) {
  const g = new THREE.Group();
  const P = (c, r = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const trousers = P(0x1e3a8a); const skin = P(0x8d5a3b); const v = P(vest, 0.5); const hat = P(0xffffff, 0.4);
  [0.11, -0.11].forEach((z) => { const l = cylY(trousers, 0.075, 0.85, 0, 0, z, 10); g.add(l); });
  g.add(rbox(v, 0.28, 0.62, 0.44, 0, 1.15, 0, 0.08));
  [0.27, -0.27].forEach((z) => g.add(rodMesh(v, [0, 1.42, z], [0.1, 0.9, z * 1.15], 0.055)));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), skin); head.position.y = 1.6; g.add(head);
  const hh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), hat); hh.position.y = 1.64; g.add(hh);
  g.add(rbox(P(0xf97316, 0.5), 0.29, 0.06, 0.45, 0, 1.1, 0));                                 // reflective band
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// where the operator sits, for the blind side (null = operated from the ground or no cab view to model)
export function cabSide(sc) {
  const t = sc.type;
  if (['spider_crane', 'self_erecting_tower_crane', 'hoist', 'vacuum', 'jacking', 'overhead_crane', 'gantry_crane', 'derrick_crane'].includes(t)) return null;
  if (sc.family === 'tower' || sc.family === 'forklift' || sc.family === 'telehandler') return null;
  return 1;                                                                                    // cab on the right (+z) of the boom
}

// approximate blind side on the ground: the side away from the cab, behind the boom and the machinery house
export function blindSector(r0, r1) {
  const g = new THREE.RingGeometry(Math.max(0.5, r0), r1, 48, 1, (20 * Math.PI) / 180, (145 * Math.PI) / 180);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.06;
  return m;
}

// ---------------------------------------------------------------- load shapes (inside the load's l x h x w box, centred on 0)
// all parts share the load material so the clash colour still shows on the whole load
export const LOAD_SHAPES = ['box', 'skid', 'pipe', 'beam', 'container', 'vessel'];
export function loadShape(shape, l, h, w, M) {
  const g = new THREE.Group();
  const add = (m) => { m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  if (shape === 'pipe') {
    const r = Math.min(h, w) / 2; const c = new THREE.CylinderGeometry(r, r, l, 28); c.rotateZ(Math.PI / 2); add(new THREE.Mesh(c, M));
    const ir = new THREE.CylinderGeometry(r * 0.82, r * 0.82, l + 0.01, 28, 1, true); ir.rotateZ(Math.PI / 2);
    add(new THREE.Mesh(ir, new THREE.MeshStandardMaterial({ color: 0x1e293b, side: THREE.BackSide })));
  } else if (shape === 'beam') {
    const tf = Math.max(0.03, h * 0.1); const tw = Math.max(0.02, w * 0.08);
    add(new THREE.Mesh(new THREE.BoxGeometry(l, tf, w), M)).position.y = h / 2 - tf / 2;
    add(new THREE.Mesh(new THREE.BoxGeometry(l, tf, w), M)).position.y = -h / 2 + tf / 2;
    add(new THREE.Mesh(new THREE.BoxGeometry(l, h - 2 * tf, tw), M));
  } else if (shape === 'container') {
    add(new THREE.Mesh(new THREE.BoxGeometry(l * 0.985, h * 0.97, w * 0.97), M));
    const n = Math.max(6, Math.round(l / 0.3)); const rib = [];
    for (let i = 0; i < n; i += 1) [1, -1].forEach((sg) => { const b = new THREE.BoxGeometry(0.06, h * 0.9, 0.03); b.translate(-l / 2 + (l * (i + 0.5)) / n, 0, sg * w * 0.49); rib.push(b); });
    add(new THREE.Mesh(mergeGeometries(rib, false), M));
    [[1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1]].forEach(([a, b, c]) => {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.16), M)).position.set(a * (l / 2 - 0.09), b * (h / 2 - 0.06), c * (w / 2 - 0.08));
    });
  } else if (shape === 'vessel') {
    const r = Math.min(h, w) / 2; const body = Math.max(0.1, l - 2 * r * 0.6);
    const c = new THREE.CylinderGeometry(r, r, body, 32); c.rotateZ(Math.PI / 2); add(new THREE.Mesh(c, M));
    [1, -1].forEach((sg) => { const hd = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 14), M); hd.scale.set(0.6, 1, 1); hd.position.x = sg * body / 2; add(hd); });
    [0.3, -0.3].forEach((f) => add(new THREE.Mesh(new THREE.BoxGeometry(0.2, h * 0.25, w * 0.9), M)).position.set(f * l, -h / 2 + h * 0.125, 0));
  } else if (shape === 'skid') {
    const bh = Math.max(0.15, h * 0.15);
    [w / 2 - 0.08, -w / 2 + 0.08].forEach((z) => add(new THREE.Mesh(new THREE.BoxGeometry(l, bh, 0.16), M)).position.set(0, -h / 2 + bh / 2, z));
    for (let i = 0; i < 4; i += 1) add(new THREE.Mesh(new THREE.BoxGeometry(0.14, bh * 0.8, w), M)).position.set(-l / 2 + 0.07 + (i * (l - 0.14)) / 3, -h / 2 + bh / 2, 0);
    add(new THREE.Mesh(new THREE.BoxGeometry(l * 0.45, h * 0.55, w * 0.7), M)).position.set(-l * 0.2, -h / 2 + bh + h * 0.275, 0);
    const pr = Math.min(h, w) * 0.16; const py = -h / 2 + bh + h * 0.3;
    const c = new THREE.CylinderGeometry(pr, pr, h * 0.6, 20); add(new THREE.Mesh(c, M)).position.set(l * 0.25, py, 0);
    const c2 = new THREE.CylinderGeometry(pr * 0.5, pr * 0.5, l * 0.45, 12); c2.rotateZ(Math.PI / 2); add(new THREE.Mesh(c2, M)).position.set(l * 0.02, py + h * 0.22, w * 0.2);
  } else return null;
  return g;
}
