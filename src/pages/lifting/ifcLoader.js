// IFC (BIM) models for the lift planner. The file is read in a Web Worker (/web-ifc/ifc-worker.js, see
// scripts/ifc-worker.js) with web-ifc (That Open Company, MPL-2.0, unmodified), so a big model does not freeze the page
// and the app's strict Content-Security-Policy stays as it is. web-ifc gives Y-up geometry in metres, the same axes as
// the 3D view; geometry with the same colour comes back merged into one mesh.
import * as THREE from 'three';

let worker = null;
let seq = 0;
const waiting = new Map();

function getWorker() {
  if (!worker) {
    worker = new Worker(`${process.env.PUBLIC_URL || ''}/web-ifc/ifc-worker.js`);
    worker.onmessage = (ev) => {
      const w = waiting.get(ev.data && ev.data.id);
      if (!w) return;
      waiting.delete(ev.data.id);
      if (ev.data.ok) w.res(ev.data); else w.rej(new Error(ev.data.error || 'The IFC file could not be read.'));
    };
    worker.onerror = (e) => {
      waiting.forEach((w) => w.rej(new Error('The IFC reader could not start.')));
      waiting.clear();
      if (worker) worker.terminate();
      worker = null;
      if (e && e.preventDefault) e.preventDefault();
    };
  }
  return worker;
}

export function isIfc(buf) {
  const head = new TextDecoder().decode(new Uint8Array(buf.slice(0, 2000)));
  return head.trimStart().startsWith('ISO-10303-21;') && /FILE_SCHEMA\s*\(\s*\(\s*'IFC/i.test(head);
}

export function parseIfc(buf, maxTriangles = 3000000) {
  return new Promise((res, rej) => {
    seq += 1;
    const id = seq;
    waiting.set(id, { res, rej });
    const copy = buf.slice(0);   // the caller keeps its buffer
    getWorker().postMessage({ id, buf: copy, maxTriangles }, [copy]);
  }).then((out) => {
    if (!out.meshes.length) throw new Error('The IFC file has no 3D geometry.');
    const group = new THREE.Group();
    group.name = 'ifc';
    out.meshes.forEach((m) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(m.nrm, 3));
      g.setIndex(new THREE.BufferAttribute(m.idx, 1));
      const op = m.color[3];
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(m.color[0], m.color[1], m.color[2]), roughness: 0.75, metalness: 0.05,
        transparent: op < 0.99, opacity: Math.max(0.15, op), side: THREE.DoubleSide, depthWrite: op >= 0.99,
      });
      group.add(new THREE.Mesh(g, mat));
    });
    group.userData.triangles = out.triangles;
    group.userData.truncated = out.truncated;
    return group;
  });
}
