// Close-to-real detail for the 3D lift (2026-12-25): reeved hoist rope (several falls), boom head with sheaves, a real
// hook block (shaped cheek plates, sheaves, swivel, forged hook with latch), wire-rope slings with master link,
// thimbles and shackles on lifting lugs, a solid load package, and carrier details (mudguards, lights, mirrors, steps,
// beacon, exhaust, hazard stripes). Generic, not any maker's design. All sizes in metres.
import * as THREE from 'three';

const std = (color, metalness, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
export const DM = {
  hookPaint: std(0xf59e0b, 0.35, 0.38),
  blockPaint: std(0xf2b705, 0.32, 0.4),
  steel: std(0xb6bec8, 0.9, 0.28),
  darkSteel: std(0x3f4650, 0.75, 0.42),
  wire: std(0x6b7280, 0.85, 0.38),
  sheave: std(0x1f2937, 0.6, 0.45),
  red: std(0xdc2626, 0.2, 0.4, { emissive: 0x7f1d1d, emissiveIntensity: 0.6 }),
  amber: std(0xf59e0b, 0.1, 0.3, { emissive: 0xf59e0b, emissiveIntensity: 0.8 }),
  lamp: std(0xfef9c3, 0.1, 0.2, { emissive: 0xfef3c7, emissiveIntensity: 0.9 }),
  loadPaint: std(0x2563eb, 0.35, 0.45),
  loadFrame: std(0x1e293b, 0.6, 0.45),
};

let stripeTex = null;
export function hazardMat() {
  if (!stripeTex) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#f2b705'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#111827';
    for (let i = -64; i < 128; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 16, 0); x.lineTo(i - 48, 64); x.lineTo(i - 64, 64); x.closePath(); x.fill(); }
    stripeTex = new THREE.CanvasTexture(c); stripeTex.wrapS = THREE.RepeatWrapping; stripeTex.wrapT = THREE.RepeatWrapping; stripeTex.colorSpace = THREE.SRGBColorSpace;
  }
  return std(0xffffff, 0.3, 0.45, { map: stripeTex });
}

const shade = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
const cylZ = (M, r, len, x, y, z, seg = 24) => { const m = shade(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), M)); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); return m; };
const cylY = (M, r, h, x, y, z, seg = 20) => { const m = shade(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), M)); m.position.set(x, y + h / 2, z); return m; };
const boxM = (M, w, h, d, x, y, z) => { const m = shade(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M)); m.position.set(x, y, z); return m; };

// how many falls (parts of line) the hoist rope is reeved with: about 5-6 t per fall, 2 to 10
export function ropeParts(loadT, family) {
  if (family === 'tower') return loadT > 6 ? 4 : 2;
  return Math.max(2, Math.min(10, Math.ceil((Number(loadT) || 2) / 6)));
}
// z positions of the falls across the sheave stack
export function fallOffsets(parts, k = 1) {
  const n = Math.max(1, parts); const gap = 0.085 * k;
  return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap);
}

// sheave: a grooved disc whose axle runs along z
function sheave(r, t, x, y, z, M = DM.sheave) {
  const g = new THREE.Group();
  g.add(cylZ(M, r, t, x, y, z, 32));
  const groove = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, t * 0.28, 8, 32), DM.darkSteel); groove.position.set(x, y, z); g.add(groove);
  g.add(cylZ(DM.steel, r * 0.22, t * 1.25, x, y, z, 16));
  return g;
}

// boom head on a telescopic boom drawn along +x (inner boom group): sheaves, rope guard, anemometer, tip light,
// and the hoist rope running along the top of the boom from the winch end
export function boomHead(g, L, W, H, parts) {
  const ns = Math.max(1, Math.ceil(parts / 2)); const r = Math.max(0.22, Math.min(0.42, W * 0.42)); const t = 0.07;
  const offs = fallOffsets(ns, 1.6);
  offs.forEach((z) => g.add(sheave(r, t, L - 0.08, -0.02, z)));
  g.add(boxM(DM.darkSteel, 0.1, 0.1, Math.max(0.5, W * 1.05), L + r * 0.75, -0.02 + r * 0.6, 0));           // rope guard
  g.add(cylY(DM.darkSteel, 0.025, 0.9, L - 0.55, H / 2, 0, 8));                                              // anemometer mast
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2; const cup = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8, 0, Math.PI), DM.darkSteel);
    cup.position.set(L - 0.55 + Math.cos(a) * 0.14, H / 2 + 0.9, Math.sin(a) * 0.14); g.add(cup);
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), DM.red); lamp.position.set(L - 0.25, H / 2 + 0.12, 0); g.add(lamp);
  // hoist rope along the boom top: from the base (winch side) to the head sheave
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, L, 8), DM.wire);
  rope.rotation.z = -Math.PI / 2; rope.position.set(L / 2 - 0.1, H / 2 + 0.06, offs[0]); g.add(rope);
  // hazard stripes on the head
  const hz = boxM(hazardMat(), 0.6, H * 0.5, W * 1.02, L - 0.9, 0, 0); hz.material.map.repeat.set(2, 1); g.add(hz);
}

// hook block with x at the hook line; y = hook bottom; bh = block height; parts = falls reeved into it
export function realHookBlock(x, y, bh, parts, capT) {
  const g = new THREE.Group();
  const k = Math.max(0.8, Math.min(1.7, 0.75 + (Number(capT) || 10) / 70));
  const ns = Math.max(1, Math.floor(parts / 2)); const sheaveT = 0.075 * k; const stack = ns * (sheaveT + 0.03 * k);
  const h = Math.max(0.6, bh || 0.9); const yTop = y + h; const r = 0.3 * k;
  // cheek plates: rounded top, straight sides
  const pw = r * 2.5; const ph = h * 0.72; const s = new THREE.Shape();
  s.moveTo(-pw / 2, 0); s.lineTo(pw / 2, 0); s.lineTo(pw / 2, ph - pw / 2); s.absarc(0, ph - pw / 2, pw / 2, 0, Math.PI, false); s.lineTo(-pw / 2, 0);
  const pg = new THREE.ExtrudeGeometry(s, { depth: 0.05 * k, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
  [1, -1].forEach((sg) => { const m = shade(new THREE.Mesh(pg, DM.blockPaint)); m.position.set(x, yTop - ph, sg > 0 ? stack / 2 + 0.01 : -stack / 2 - 0.05 * k - 0.01); g.add(m); });
  // sheaves inside, axle bolts
  fallOffsets(ns, (sheaveT + 0.03 * k) / 0.085).forEach((z) => g.add(sheave(r, sheaveT, x, yTop - pw / 2 - 0.02, z)));
  [1, -1].forEach((sg) => g.add(cylZ(DM.steel, 0.06 * k, 0.04, x, yTop - pw / 2 - 0.02, sg * (stack / 2 + 0.07 * k), 16)));
  // crosshead, swivel, nut
  g.add(boxM(DM.blockPaint, pw * 0.9, 0.16 * k, stack + 0.12 * k, x, yTop - ph + 0.02, 0));
  g.add(cylY(DM.darkSteel, 0.09 * k, 0.12 * k, x, yTop - ph - 0.12 * k, 0, 16));
  g.add(cylY(DM.steel, 0.055 * k, 0.16 * k, x, yTop - ph - 0.26 * k, 0, 12));
  // forged hook: shank down, bowl, tip up, along a smooth curve
  const hk = 0.28 * k; const base = yTop - ph - 0.26 * k;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -hk * 0.45, 0), new THREE.Vector3(-hk * 0.12, -hk * 0.85, 0),
    new THREE.Vector3(hk * 0.2, -hk * 1.18, 0), new THREE.Vector3(hk * 0.55, -hk * 0.98, 0), new THREE.Vector3(hk * 0.62, -hk * 0.62, 0)]);
  const tube = shade(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.055 * k, 12, false), DM.hookPaint));
  tube.position.set(x, base, 0); g.add(tube);
  const tip = shade(new THREE.Mesh(new THREE.SphereGeometry(0.055 * k, 12, 10), DM.hookPaint)); tip.position.set(x + hk * 0.62, base - hk * 0.62, 0); g.add(tip);
  // safety latch from the tip back to the shank
  const latch = boxM(DM.steel, 0.012, 0.02, 0.06 * k, 0, 0, 0);
  const a = new THREE.Vector3(x + hk * 0.62, base - hk * 0.6, 0); const b = new THREE.Vector3(x + 0.03, base - hk * 0.35, 0);
  latch.scale.x = a.distanceTo(b) / 0.012; latch.position.copy(a.clone().add(b).multiplyScalar(0.5)); latch.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); g.add(latch);
  const bowl = base - hk * 1.18 - 0.055 * k;
  g.position.y = y - bowl;            // the hook point of the plan is the bottom of the bowl
  g.userData.k = k;
  return g;
}

// master link on the hook, wire-rope legs with thimble eyes, shackles on lugs (pts = [top, bottom])
export function masterLink(x, y, k = 1) {
  const m = shade(new THREE.Mesh(new THREE.TorusGeometry(0.12 * k, 0.025 * k, 10, 28), DM.steel));
  m.scale.set(1, 1.5, 1); m.position.set(x, y, 0); return m;
}
export function wireLeg(a, b, r = 0.02) {
  const va = new THREE.Vector3(...a); const vb = new THREE.Vector3(...b); const L = va.distanceTo(vb);
  const g = new THREE.Group();
  const rope = shade(new THREE.Mesh(new THREE.CylinderGeometry(r, r, Math.max(0.01, L - 0.3), 8), DM.wire));
  rope.position.copy(va.clone().add(vb).multiplyScalar(0.5));
  rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); g.add(rope);
  [va, vb].forEach((p, i) => {
    const eye = shade(new THREE.Mesh(new THREE.TorusGeometry(0.07, r * 0.9, 8, 18), DM.steel));
    const dir = vb.clone().sub(va).normalize(); const pos = p.clone().add(dir.clone().multiplyScalar(i ? -0.1 : 0.1));
    eye.position.copy(pos); eye.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); eye.rotateX(Math.PI / 2); g.add(eye);
    const ferrule = shade(new THREE.Mesh(new THREE.CylinderGeometry(r * 1.8, r * 1.8, 0.12, 10), DM.darkSteel));
    ferrule.position.copy(p.clone().add(dir.clone().multiplyScalar(i ? -0.28 : 0.28))); ferrule.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); g.add(ferrule);
  });
  return g;
}
export function shackleAndLug(x, y, z, k = 1) {
  const g = new THREE.Group();
  const lug = new THREE.Shape(); const w = 0.16 * k; const h = 0.16 * k;
  lug.moveTo(-w / 2, 0); lug.lineTo(w / 2, 0); lug.lineTo(w / 2, h * 0.5); lug.absarc(0, h * 0.5, w / 2, 0, Math.PI, false); lug.lineTo(-w / 2, 0);
  const hole = new THREE.Path(); hole.absarc(0, h * 0.5, w * 0.2, 0, Math.PI * 2, true); lug.holes.push(hole);
  const lg = new THREE.ExtrudeGeometry(lug, { depth: 0.03 * k, bevelEnabled: false }); lg.translate(0, 0, -0.015 * k);
  const lm = shade(new THREE.Mesh(lg, DM.loadFrame)); lm.position.set(x, y, z); lm.rotation.y = Math.PI / 2; g.add(lm);
  const bow = shade(new THREE.Mesh(new THREE.TorusGeometry(0.06 * k, 0.014 * k, 8, 16, Math.PI), DM.hookPaint));
  bow.position.set(x, y + h * 0.5, z); g.add(bow);
  g.add(cylZ(DM.steel, 0.012 * k, 0.12 * k, x, y + h * 0.5, z, 8));
  return g;
}

// solid load package: painted body, steel edge frame, lifting lugs at the sling points (pts in load-local x / z)
export function loadPackage(l, h, w, pts, body = true) {
  const g = new THREE.Group();
  if (body) g.add(boxM(DM.loadPaint, l * 0.98, h * 0.96, w * 0.98, 0, 0, 0));
  const e = 0.06;
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => g.add(boxM(DM.loadFrame, e, h, e, sx * (l / 2 - e / 2), 0, sz * (w / 2 - e / 2))));
  [1, -1].forEach((sy) => {
    [1, -1].forEach((sz) => g.add(boxM(DM.loadFrame, l, e, e, 0, sy * (h / 2 - e / 2), sz * (w / 2 - e / 2))));
    [1, -1].forEach((sx) => g.add(boxM(DM.loadFrame, e, e, w, sx * (l / 2 - e / 2), sy * (h / 2 - e / 2), 0)));
  });
  // a data plate and skids under it
  g.add(boxM(std(0xe5e7eb, 0.4, 0.4), 0.35, 0.2, 0.01, l * 0.3, h * 0.1, w / 2 + 0.006));
  [1, -1].forEach((sz) => g.add(boxM(DM.loadFrame, l, 0.12, 0.14, 0, -h / 2 - 0.06, sz * w * 0.35)));
  (pts || []).forEach(([px, pz]) => g.add(shackleAndLug(px, h / 2, pz)));
  return g;
}

// carrier details for a wheeled mobile crane (generic all-terrain layout used by craneModels.wheeled)
export function carrierDetails(fixed, upper, M, axles, tr) {
  // mudguards over every wheel
  axles.forEach((ax) => [1.0, -1.0].forEach((z) => {
    const geo = new THREE.CylinderGeometry(tr + 0.12, tr + 0.12, 0.62, 20, 1, true, -Math.PI / 2, Math.PI);
    const m = shade(new THREE.Mesh(geo, M.dark)); m.rotation.x = Math.PI / 2; m.position.set(ax, tr, z * 1.02); fixed.add(m);
  }));
  // headlights, indicators, grille, mirrors, steps
  [0.85, -0.85].forEach((z) => {
    fixed.add(boxM(DM.lamp, 0.05, 0.16, 0.3, 5.12, 1.45, z));
    fixed.add(boxM(DM.amber, 0.05, 0.08, 0.14, 5.12, 1.25, z * 1.12));
    const arm = boxM(M.dark, 0.05, 0.05, 0.4, 4.85, 2.85, z > 0 ? 1.55 : -1.55); fixed.add(arm);
    fixed.add(boxM(M.dark, 0.06, 0.38, 0.2, 4.85, 2.65, z > 0 ? 1.78 : -1.78));
  });
  for (let i = 0; i < 6; i += 1) fixed.add(boxM(M.dark, 0.9, 0.025, 0.03, 4.25, 1.95 + i * 0.07, -0.05));     // grille bars
  [3.3, 3.75].forEach((x, i) => fixed.add(boxM(DM.darkSteel, 0.36, 0.05, 0.28, x, 0.7 + i * 0.32, 1.42)));   // steps
  // beacon on the cab roof and on the superstructure, exhaust stack
  fixed.add(cylY(DM.amber, 0.09, 0.16, 3.95, 3.33, 0.68, 14));
  upper.add(cylY(DM.amber, 0.08, 0.15, -3.4, 3.7, -0.75, 14));
  upper.add(cylY(M.dark, 0.07, 0.9, -1.8, 3.6, -1.05, 10));
  // superstructure handrails
  const rail = (a, b) => { const v = new THREE.Vector3(...a); const w = new THREE.Vector3(...b); const m = shade(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, v.distanceTo(w), 8), DM.amber)); m.position.copy(v.clone().add(w).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), w.clone().sub(v).normalize()); upper.add(m); };
  rail([-3.8, 3.75, -1.25], [-1.4, 3.75, -1.25]);
  [-3.8, -2.6, -1.4].forEach((x) => rail([x, 3.15, -1.25], [x, 3.75, -1.25]));
}

// hazard stripes on the ends of the outrigger beams
export function stripeBeamEnd(fixed, x, z, len, s) {
  const m = boxM(hazardMat(), 0.42, 0.34, 0.5, x, 1.15, s * (z + len / 2 - 0.25));
  m.material.map.repeat.set(2, 1); fixed.add(m);
}
