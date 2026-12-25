// Real site context in the 3D lift view (2026-12-25): ground image (satellite or the plan's background drawing / drone
// photo), CAD reference lines from a DXF, and imported 3D models (GLB / OBJ / IFC) placed in plan metres.
// All positions use the same plan -> 3D mapping as the lift path (planTo3D): the crane at the origin, +X towards the pick.
import * as THREE from 'three';

export const xy = (q) => (Array.isArray(q) ? [Number(q[0]), Number(q[1])] : [Number(q.x), Number(q.y)]);

export function planTo3D(path, px, py) {
  const [ox, oy] = (path && path.origin) || [0, 0];
  const dx = px - ox; const dy = py - oy;
  const r = Math.hypot(dx, dy);
  const b = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const o = ((b - ((path && path.pick_bearing) || 0)) * Math.PI) / 180;
  return [r * Math.cos(o), r * Math.sin(o)];
}

// ground image: a quad whose corners are the rect corners in plan metres (so rotation to the pick is exact)
export function addGround(group, path, texture, rect, opacity = 1) {
  if (!texture || !rect) return null;
  // rect: {x, y, w, h} (axis-aligned in plan) or {corners: [4 x {x, y}]} (a placed photo: top-left, top-right, bottom-right, bottom-left)
  const cp = rect.corners ? rect.corners.map((q) => xy(q)) : [[rect.x, rect.y], [rect.x + rect.w, rect.y], [rect.x + rect.w, rect.y + rect.h], [rect.x, rect.y + rect.h]];
  const c = cp.map(([x, y]) => planTo3D(path, x, y));
  const y = 0.02;
  const pos = new Float32Array([c[0][0], y, c[0][1], c[1][0], y, c[1][1], c[2][0], y, c[2][1], c[3][0], y, c[3][1]]);
  const uv = new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex([0, 2, 1, 0, 3, 2]);
  geo.computeVertexNormals();
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: texture, roughness: 1, metalness: 0, transparent: opacity < 1, opacity, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  m.userData.siteGround = true;
  group.add(m);
  return m;
}

// outline obstacles (map buildings, CAD outlines, model footprints): extruded true polygons
export function addOutline(group, path, points, height, color = 0x8b5cf6, opacity = 0.55) {
  const pts = points.map((q) => { const [x, y] = xy(q); return planTo3D(path, x, y); });
  if (pts.length < 3) return null;
  const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
  const h = height != null ? height : 0.3;
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.7, metalness: 0.05 }));
  m.rotation.x = Math.PI / 2; m.position.y = h; m.castShadow = true; m.receiveShadow = true;
  group.add(m);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xc4b5fd }));
  e.rotation.copy(m.rotation); e.position.copy(m.position); group.add(e);
  return { mesh: m, centre: pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length], [0, 0]), height: h };
}

// CAD reference lines from a DXF (type 'cad' shapes in the drawing), drawn flat on the ground
export function addCad(group, path, shapes) {
  const mat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
  let n = 0;
  (shapes || []).forEach((s) => {
    if (s.type !== 'cad' || !Array.isArray(s.points) || s.points.length < 2 || n > 3000) return;
    const pts = s.points.map((q) => { const [x, y] = xy(q); const [a, b] = planTo3D(path, x, y); return new THREE.Vector3(a, 0.05, b); });
    if (s.closed) pts.push(pts[0].clone());
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
    n += 1;
  });
  return n;
}

// a textured OBJ in a zip (drone / photogrammetry export): the .obj, its .mtl and the texture images. Texture names in
// the MTL are matched to the files in the zip by name (any folder, any case); the blob URLs are freed once loaded.
async function loadObjZip(buf) {
  const [{ unzipSync }, { OBJLoader }, { MTLLoader }] = await Promise.all([
    import('three/examples/jsm/libs/fflate.module.js'), import('three/examples/jsm/loaders/OBJLoader.js'), import('three/examples/jsm/loaders/MTLLoader.js')]);
  const files = unzipSync(new Uint8Array(buf), { filter: (f) => /\.(obj|mtl|jpe?g|png|webp)$/i.test(f.name) && !/(^|\/)__MACOSX\//.test(f.name) });
  const names = Object.keys(files);
  const objName = names.find((n) => /\.obj$/i.test(n));
  if (!objName) throw new Error('No .obj model in the zip.');
  const dec = new TextDecoder();
  const objText = dec.decode(files[objName]);
  const base = (n) => n.split(/[\\/]/).pop().toLowerCase();   // MTL files often use Windows paths
  const byBase = {};
  names.forEach((n) => { byBase[base(n)] = n; });
  const urls = {};
  const mimeOf = (n) => (/\.png$/i.test(n) ? 'image/png' : /\.webp$/i.test(n) ? 'image/webp' : 'image/jpeg');
  names.filter((n) => /\.(jpe?g|png|webp)$/i.test(n)).forEach((n) => { urls[base(n)] = URL.createObjectURL(new Blob([files[n]], { type: mimeOf(n) })); });
  const mtlRef = (objText.match(/^mtllib\s+(.+)$/m) || [])[1];
  const mtlName = (mtlRef && byBase[base(mtlRef.trim())]) || names.find((n) => /\.mtl$/i.test(n));
  const loader = new OBJLoader();
  const pending = [];
  if (mtlName) {
    const manager = new THREE.LoadingManager();
    manager.setURLModifier((u) => urls[base(decodeURIComponent(u))] || u);
    const done = new Promise((res) => { manager.onLoad = res; manager.onError = res; });
    pending.push(done);
    const mats = new MTLLoader(manager).parse(dec.decode(files[mtlName]), '');
    mats.preload();
    loader.setMaterials(mats);
  }
  const obj = loader.parse(objText);
  obj.traverse((x) => {
    if (!x.isMesh) return;
    const list = Array.isArray(x.material) ? x.material : [x.material];
    list.forEach((m) => { if (m && m.map) m.map.colorSpace = THREE.SRGBColorSpace; });
    if (!mtlName) x.material = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.7 });
  });
  // free the blob URLs once the textures are in (or after 30 s at the latest)
  Promise.race([Promise.all(pending), new Promise((r) => setTimeout(r, 30000))]).then(() => Object.values(urls).forEach((u) => URL.revokeObjectURL(u)));
  obj.userData.textured = Object.keys(urls).length > 0;
  return obj;
}

// imported models: GLB / OBJ / textured OBJ zip / IFC (BIM) blobs placed at plan x, y with a rotation (degrees, plan bearing) and scale
export async function addModels(group, path, models, loadBlob) {
  const out = [];
  if (!models || !models.length) return out;
  const [{ GLTFLoader }, { OBJLoader }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'), import('three/examples/jsm/loaders/OBJLoader.js')]);
  for (const md of models) {
    try {
      const { buf, ext } = await loadBlob(md.file_id);
      let obj;
      if (ext === 'glb') {
        const g = await new Promise((res, rej) => new GLTFLoader().parse(buf, '', res, rej));
        obj = g.scene;
      } else if (ext === 'objzip') {
        obj = await loadObjZip(buf);
      } else if (ext === 'ifc') {
        const { parseIfc } = await import('./ifcLoader');
        obj = await parseIfc(buf);
      } else {
        obj = new OBJLoader().parse(new TextDecoder().decode(buf));
        obj.traverse((x) => { if (x.isMesh) x.material = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.7 }); });
      }
      const holder = new THREE.Group();
      holder.add(obj);
      const s = Number(md.scale) || 1;
      obj.scale.setScalar(s);
      // sit the model on the ground, centred on its own footprint
      const box = new THREE.Box3().setFromObject(obj);
      const ctr = box.getCenter(new THREE.Vector3());
      obj.position.set(-ctr.x, -box.min.y, -ctr.z);
      const [x, z] = planTo3D(path, Number(md.x) || 0, Number(md.y) || 0);
      holder.position.set(x, 0, z);
      holder.rotation.y = -(((Number(md.rot_deg) || 0) - ((path && path.pick_bearing) || 0)) * Math.PI) / 180;
      holder.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      holder.userData.model = md;
      group.add(holder);
      const size = box.getSize(new THREE.Vector3());
      out.push({ id: md.file_id, size: [size.x, size.y, size.z] });
    } catch (e) {
      out.push({ id: md.file_id, error: String(e && e.message ? e.message : e).slice(0, 120) });
    }
  }
  return out;
}

// footprint of a placed model as plan points (for the clash checks): rectangle of width w along the model's own x axis
// and depth d along its z axis. In 3D the model's +X points at plan bearing rot_deg (see addModels) and its +Z at rot+90.
export function modelFootprint(md, w, d) {
  const a = ((Number(md.rot_deg) || 0) * Math.PI) / 180;
  const ux = Math.sin(a); const uy = -Math.cos(a);     // bearing rot_deg in plan (x right, y down)
  const vx = Math.cos(a); const vy = Math.sin(a);      // bearing rot_deg + 90
  const cx = Number(md.x) || 0; const cy = Number(md.y) || 0;
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([sx, sy]) => [
    Math.round((cx + (sx * w) / 2 * ux + (sy * d) / 2 * vx) * 100) / 100,
    Math.round((cy + (sx * w) / 2 * uy + (sy * d) / 2 * vy) * 100) / 100]);
}

// 3D ground point -> plan metres (inverse of planTo3D)
export function from3DToPlan(path, X, Z) {
  const [ox, oy] = (path && path.origin) || [0, 0];
  const r = Math.hypot(X, Z); const o = Math.atan2(Z, X);
  const b = o + (((path && path.pick_bearing) || 0) * Math.PI) / 180;
  return [Math.round((ox + r * Math.sin(b)) * 100) / 100, Math.round((oy - r * Math.cos(b)) * 100) / 100];
}

// sun azimuth (true bearing, degrees clockwise from north) and elevation for a date at lat / lon (NOAA approximation)
export function sunPosition(date, lat, lon) {
  const rad = Math.PI / 180;
  const jd = date.getTime() / 86400000 + 2440587.5; const n = jd - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360; const g = ((357.528 + 0.9856003 * n) % 360) * rad;
  const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad; const eps = (23.439 - 0.0000004 * n) * rad;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)); const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const gmst = (280.46061837 + 360.98564736629 * n) % 360;
  const ha = ((gmst + lon) * rad - ra);
  const phi = lat * rad;
  const el = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(ha));
  return { azimuth: ((az / rad) % 360 + 360) % 360, elevation: el / rad };
}

// site photos as camera pins (a post with a coloured head); the label sprite comes from the caller
export function addPhotoPins(group, path, photos, makeLabel) {
  (photos || []).forEach((ph) => {
    if (ph.x == null || ph.y == null) return;
    const [x, z] = planTo3D(path, Number(ph.x), Number(ph.y));
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0x0369a1 }));
    post.position.set(x, 1.1, z); group.add(post);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0ea5e9, emissiveIntensity: 0.4 }));
    head.position.set(x, 2.4, z); group.add(head);
    if (ph.direction_deg != null) {
      const a = -((ph.direction_deg - ((path && path.pick_bearing) || 0)) * Math.PI) / 180;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.8, 12), new THREE.MeshStandardMaterial({ color: 0x0ea5e9 }));
      cone.rotation.z = -Math.PI / 2; const holder = new THREE.Group(); holder.add(cone); cone.position.x = 0.6;
      holder.position.set(x, 2.4, z); holder.rotation.y = a; group.add(holder);
    }
    if (makeLabel) { const lb = makeLabel(`Photo: ${ph.caption || 'site photo'}`); lb.position.set(x, 3.2, z); group.add(lb); }
  });
}
