/* IFC (BIM) reader for the lift planner, run as a Web Worker from /web-ifc/ (copied there before every build).
   web-ifc (That Open Company, MPL-2.0, unmodified) needs runtime code generation (Emscripten embind), so only this
   folder gets a Content-Security-Policy with 'unsafe-eval'; the app pages keep their strict policy. The worker has no
   page access and may only connect to this site. In: { id, buf, maxTriangles }. Out: meshes merged by colour, Y-up metres. */
/* global WebIFC */
importScripts('web-ifc-api-iife.js');

let ready = null;
function api() {
  if (!ready) {
    const a = new WebIFC.IfcAPI();
    a.SetWasmPath('./');
    ready = a.Init(undefined, true).then(() => a);
  }
  return ready;
}

self.onmessage = async (ev) => {
  const { id, buf, maxTriangles } = ev.data || {};
  try {
    const a = await api();
    const mid = a.OpenModel(new Uint8Array(buf), { COORDINATE_TO_ORIGIN: true });
    if (mid < 0) throw new Error('This IFC file could not be opened.');
    const buckets = new Map();
    let tris = 0; let cut = false;
    try {
      a.StreamAllMeshes(mid, (mesh) => {
        const geoms = mesh.geometries;
        for (let i = 0; i < geoms.size(); i += 1) {
          const pg = geoms.get(i);
          const geo = a.GetGeometry(mid, pg.geometryExpressID);
          const v = a.GetVertexArray(geo.GetVertexData(), geo.GetVertexDataSize());
          const ix = a.GetIndexArray(geo.GetIndexData(), geo.GetIndexDataSize());
          if (tris + ix.length / 3 > maxTriangles) { cut = true; if (geo.delete) geo.delete(); continue; }
          tris += ix.length / 3;
          const c = pg.color;
          const key = `${Math.round(c.x * 255)},${Math.round(c.y * 255)},${Math.round(c.z * 255)},${Math.round(c.w * 100)}`;
          let b = buckets.get(key);
          if (!b) { b = { pos: [], nrm: [], idx: [], color: [c.x, c.y, c.z, c.w], n: 0 }; buckets.set(key, b); }
          const t = pg.flatTransformation;
          for (let k = 0; k < v.length; k += 6) {
            const x = v[k]; const y = v[k + 1]; const z = v[k + 2];
            b.pos.push(t[0] * x + t[4] * y + t[8] * z + t[12], t[1] * x + t[5] * y + t[9] * z + t[13], t[2] * x + t[6] * y + t[10] * z + t[14]);
            // rotation part only (IFC placements have no shear), normalised in case of a uniform unit scale
            const nx = v[k + 3]; const ny = v[k + 4]; const nz = v[k + 5];
            const qx = t[0] * nx + t[4] * ny + t[8] * nz; const qy = t[1] * nx + t[5] * ny + t[9] * nz; const qz = t[2] * nx + t[6] * ny + t[10] * nz;
            const ql = Math.hypot(qx, qy, qz) || 1;
            b.nrm.push(qx / ql, qy / ql, qz / ql);
          }
          for (let k = 0; k < ix.length; k += 1) b.idx.push(ix[k] + b.n);
          b.n += v.length / 6;
          if (geo.delete) geo.delete();
        }
      });
    } finally {
      a.CloseModel(mid);
    }
    const meshes = []; const move = [];
    buckets.forEach((b) => {
      const pos = new Float32Array(b.pos); const nrm = new Float32Array(b.nrm);
      const idx = b.n > 65535 ? new Uint32Array(b.idx) : new Uint16Array(b.idx);
      meshes.push({ pos, nrm, idx, color: b.color });
      move.push(pos.buffer, nrm.buffer, idx.buffer);
    });
    self.postMessage({ id, ok: true, meshes, triangles: tris, truncated: cut }, move);
  } catch (e) {
    self.postMessage({ id, ok: false, error: String((e && e.message) || e).slice(0, 200) });
  }
};
