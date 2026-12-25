// 3D model of the lift, built from the same geometry as the 2D rigging diagram (diagram.scene from lift_engineering.py).
// Orbit / zoom / pan with the mouse or touch, view presets, slew the crane to see the swept area, layers and a PNG snapshot.
// Loaded on demand (React.lazy) so three.js is only downloaded when someone opens the 3D view.
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { addOutline, addGround, addCad, addModels, from3DToPlan, sunPosition, addPhotoPins } from './siteContext';
import { ropeParts, fallOffsets, realHookBlock, masterLink, wireLeg, loadPackage, DM } from './craneDetail';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildReal, craneMaterials, hookBlock, liveRod, rodMesh, rbox, setRod, skyTexture, groundTexture, TYPE_INFO, person, cabSide, blindSector, loadShape } from './craneModels';
import { STATUS as UST, utilStatus } from './CraneCharts';
import { OperatePanel, liveState, partKey, partLabel, liveClash, tandemState, TandemPanel } from './LiftOperate';
import api from '../../services/api';
import { Button, Modal, Segmented, Slider, Switch, Tag, Tooltip, message } from 'antd';
import {
  CameraOutlined, ReloadOutlined, ArrowLeftOutlined, ArrowRightOutlined, ArrowUpOutlined, ArrowDownOutlined, SyncOutlined,
  CaretRightOutlined, PauseOutlined, StepBackwardOutlined, WarningFilled, CloseCircleFilled, CheckCircleFilled,
} from '@ant-design/icons';

const COL = {
  body: 0xfacc15, cab: 0x38bdf8, dark: 0x1f2937, steel: 0x94a3b8, cwt: 0x64748b, boom: 0xf59e0b, rope: 0xe5e7eb, sling: 0xc084fc,
  block: 0xfb923c, load: 0x60a5fa, zone: 0xef4444, radius: 0x22d3ee, power: 0xef4444, mat: 0xa16207, concrete: 0x9ca3af, water: 0x0e7490,
};

function mat(color, opts = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.15, ...opts }); }

function box(w, h, d, color, x, y, z, opts) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  return m;
}

// A member between two points (beam, chord, leg).
function member(a, b, size, color, round = false) {
  const va = new THREE.Vector3(...a); const vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  if (len < 1e-4) return new THREE.Group();
  const g = round ? new THREE.CylinderGeometry(size / 2, size / 2, len, 8) : new THREE.BoxGeometry(size, len, size);
  const m = new THREE.Mesh(g, mat(color));
  m.position.copy(va.clone().add(vb).multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  m.castShadow = true;
  return m;
}

function line(points, color, dashed = false) {
  const g = new THREE.BufferGeometry().setFromPoints(points.map((p) => new THREE.Vector3(...p)));
  const m = dashed ? new THREE.LineDashedMaterial({ color, dashSize: 0.6, gapSize: 0.4 }) : new THREE.LineBasicMaterial({ color });
  const l = new THREE.Line(g, m);
  if (dashed) l.computeLineDistances();
  return l;
}

// Lattice section between two points (boom, jib, mast): four chords plus zig-zag lacing.
function lattice(a, b, width, color, bays = 10) {
  const grp = new THREE.Group();
  const va = new THREE.Vector3(...a); const vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va).normalize();
  const up = Math.abs(dir.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const s1 = new THREE.Vector3().crossVectors(dir, up).normalize().multiplyScalar(width / 2);
  const s2 = new THREE.Vector3().crossVectors(dir, s1).normalize().multiplyScalar(width / 2);
  const corners = [s1.clone().add(s2), s1.clone().sub(s2), s1.clone().negate().sub(s2), s1.clone().negate().add(s2)];
  const chord = Math.max(0.08, width * 0.12);
  corners.forEach((c) => grp.add(member(va.clone().add(c).toArray(), vb.clone().add(c).toArray(), chord, color)));
  for (let i = 0; i < bays; i += 1) {
    const p1 = va.clone().lerp(vb, i / bays); const p2 = va.clone().lerp(vb, (i + 1) / bays);
    for (let k = 0; k < 4; k += 1) {
      const c1 = corners[k]; const c2 = corners[(k + 1) % 4];
      grp.add(member(p1.clone().add(i % 2 ? c1 : c2).toArray(), p2.clone().add(i % 2 ? c2 : c1).toArray(), chord * 0.55, color));
    }
  }
  return grp;
}

function label(text, color = '#ffffff', bg = 'rgba(11,22,38,.82)', scale = 1) {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const fs = 44;
  ctx.font = `600 ${fs}px Segoe UI, Arial, sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + 36;
  c.width = w; c.height = fs + 26;
  ctx.font = `600 ${fs}px Segoe UI, Arial, sans-serif`;
  ctx.fillStyle = bg; ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(0, 0, c.width, c.height, 14); else ctx.rect(0, 0, c.width, c.height);
  ctx.fill();
  ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.fillText(text, 18, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, toneMapped: false }));
  const h = 0.9 * scale;
  sp.scale.set(h * (c.width / c.height), h, 1);
  sp.renderOrder = 10;
  return sp;
}

function ring(r, color, y = 0.03, dashed = false) {
  const pts = [];
  for (let i = 0; i <= 96; i += 1) { const a = (i / 96) * Math.PI * 2; pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  return line(pts, color, dashed);
}

// ───────────────────────────────────────────────────────────── machine builders
function buildBase(sc, grp) {
  const t = sc.type;
  const v = sc.values || {};
  if (t === 'floating_crane') {
    const deck = v.deck_height_m ?? 2.9;
    grp.add(box(21, deck + 1.2, 12, COL.steel, 0, (deck - 1.2) / 2, 0));
  } else if (t === 'derrick_crane') {
    grp.add(box(3, 0.6, 3, COL.concrete, 0, -0.3, 0));
    grp.add(box(1.6, 1.3, 1.6, COL.body, -1.4, 0.65, 0));
  } else if (t === 'spider_crane') {
    const sp = (sc.outrigger_spread_m || 4.5) / 2;
    grp.add(box(2.6, 0.5, 1.2, COL.dark, 0, 0.25, 0));
    grp.add(box(2, 0.8, 1.1, COL.body, 0, 0.9, 0));
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => {
      grp.add(member([a * 0.4, 0.9, b * 0.3], [a * sp * 0.8, 1.5, b * sp * 0.8], 0.14, COL.body));
      grp.add(member([a * sp * 0.8, 1.5, b * sp * 0.8], [a * sp, 0.12, b * sp], 0.14, COL.body));
      grp.add(box(0.6, 0.12, 0.6, COL.mat, a * sp, 0.06, b * sp));
    });
  } else if (t === 'pick_and_carry_crane') {
    grp.add(box(4.6, 1.3, 2.5, COL.body, -2.7, 1.55, 0));
    grp.add(box(3.6, 1.0, 2.3, COL.body, 2.0, 1.4, 0));
    grp.add(box(1.4, 1.5, 1.2, COL.cab, -1.2, 2.95, 0.4, { transparent: true, opacity: 0.85 }));
    [-3.9, -2.4, 2.0].forEach((x) => [1.15, -1.15].forEach((z) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.5, 20), mat(COL.dark));
      w.rotation.x = Math.PI / 2; w.position.set(x, 0.6, z); grp.add(w);
    }));
  } else if (t === 'crawler_crane' || t === 'excavator') {
    [1.6, -1.6].forEach((z) => grp.add(box(7.2, 1.2, 1.0, COL.dark, 0, 0.6, z)));
    grp.add(box(4.6, 0.4, 2.2, COL.steel, 0, 1.2, 0));
  } else if (sc.family === 'boom' && !['offshore_crane', 'port_crane'].includes(t)) {
    // mobile / loader: carrier, wheels, outriggers and mats
    grp.add(box(10.4, 1.2, 2.6, COL.body, -0.6, 1.5, 0));
    grp.add(box(1.6, 1.4, 2.4, COL.cab, 3.8, 2.8, 0, { transparent: true, opacity: 0.85 }));
    [-4.6, -3.2, 0.8, 2.3].forEach((x) => [1.2, -1.2].forEach((z) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.45, 20), mat(COL.dark));
      w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); grp.add(w);
    }));
    const sp = (sc.outrigger_spread_m || 7) / 2;
    [[-3.6, 1], [-3.6, -1], [2.6, 1], [2.6, -1]].forEach(([x, s]) => {
      grp.add(member([x, 1.4, s * 1.2], [x, 1.4, s * sp], 0.25, COL.steel));
      grp.add(member([x, 1.4, s * sp], [x, 0.18, s * sp], 0.25, COL.steel));
      grp.add(box(1.2, 0.18, 1.2, COL.mat, x, 0.09, s * sp));
    });
  } else if (t === 'offshore_crane') {
    grp.add(box(24, 0.5, 14, COL.steel, 4, -0.25, 0));
    grp.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1.2, 6.2, 20), mat(COL.steel)).translateY(3.1));
  } else if (t === 'port_crane') {
    [[-3, 1.5], [-3, -1.5], [2.5, 1.5], [2.5, -1.5]].forEach(([x, z]) => grp.add(box(0.8, 8, 0.8, COL.steel, x, 4, z)));
  }
}

// A boom or luffing jib in its own group, pivoting at the foot pin (animated as the radius changes).
function pivotBoom(base, tip, width, bays, anim) {
  const g = new THREE.Group(); g.position.set(base[0], base[1], 0);
  g.add(lattice([0, 0, 0], [tip[0] - base[0], tip[1] - base[1], 0], width, COL.boom, bays));
  anim.boom = { pivot: g, base, L: Math.hypot(tip[0] - base[0], tip[1] - base[1]), a0: Math.atan2(tip[1] - base[1], tip[0] - base[0]) };
  return g;
}

function buildUpper(sc, grp) {
  // everything that slews: superstructure, boom/jib, rope, hook, rigging, load
  const fam = sc.family; const t = sc.type; const v = sc.values || {};
  const tip = sc.tip; const base = sc.boom_base;
  const anim = {};
  if (fam === 'boom') {
    const py = base ? base[1] : 2.8;
    if (!['offshore_crane', 'port_crane', 'derrick_crane', 'floating_crane', 'spider_crane', 'pick_and_carry_crane'].includes(t)) {
      grp.add(box(4.2, 1.3, 2.4, COL.body, -1.5, py - 0.05, 0));
      grp.add(box(1.1, 1.5, 1.0, COL.cab, 1.2, py, 1.0, { transparent: true, opacity: 0.85 }));
    }
    if (t === 'offshore_crane' || t === 'port_crane' || t === 'floating_crane') grp.add(box(4.5, 2.0, 3.2, COL.body, -0.5, py - 0.2, 0));
    if (t === 'derrick_crane') {
      const M = v.mast_m || 8;
      grp.add(lattice([0, 0, 0], [0, M, 0], 0.6, COL.boom, Math.max(4, Math.round(M / 2))));
      if (tip) grp.add(line([[0, M, 0], [tip[0], tip[1], 0]], COL.rope));
    }
    if (sc.tail_m && !['offshore_crane', 'port_crane', 'derrick_crane'].includes(t)) grp.add(box(1.6, 1.5, 2.4, COL.cwt, -sc.tail_m + 0.8, py, 0));
    if (base && tip) grp.add(pivotBoom(base, tip, Math.max(0.6, Math.min(1.4, (v.boom_m || 20) / 25)), 12, anim));
  } else if (fam === 'tower') {
    const H = v.tower_height_m || 20; const J = v.jib_m || 30;
    if (t === 'self_erecting_tower_crane') {
      grp.add(lattice([0, 1.1, 0], [0, H, 0], 1.2, COL.boom, Math.max(5, Math.round(H / 2))));
      grp.add(lattice([0, H + 0.45, 0], [J, H + 0.45, 0], 0.9, COL.boom, Math.max(6, Math.round(J / 2.5))));
      grp.add(line([[0, H + 3.5, 0], [0.55 * J, H + 0.9, 0]], COL.rope));
      grp.add(member([0, H, 0], [0, H + 3.5, 0], 0.15, COL.boom));
    } else {
      grp.add(lattice([0, 0, 0], [0, H, 0], 2.0, COL.boom, Math.max(6, Math.round(H / 2.5))));
      if (t === 'luffing_tower_crane') grp.add(box(4, 1.5, 4, COL.body, 0, H + 0.75, 0));
      grp.add(box(1.6, 1.8, 1.6, COL.cab, 2.0, H + (t === 'luffing_tower_crane' ? 1.1 : 2.1), 1.6, { transparent: true, opacity: 0.85 }));
      if (t === 'luffing_tower_crane') {
        grp.add(box(5.5, 1, 2, COL.boom, -4.75, H + 0.5, 0));
        grp.add(box(2.6, 1.8, 2.2, COL.cwt, -6.2, H - 0.9, 0));
        grp.add(member([-1, H + 1.5, 0], [0, H + 7.5, 0], 0.25, COL.boom)); grp.add(member([1, H + 1.5, 0], [0, H + 7.5, 0], 0.25, COL.boom));
        if (base && tip) {
          grp.add(pivotBoom(base, tip, 1.1, 14, anim));
          grp.add(line([[0, H + 7.5, 0], [tip[0], tip[1], 0]], COL.rope));
        }
      } else {
        grp.add(lattice([0, H + 0.6, 0], [J, H + 0.6, 0], 1.2, COL.boom, Math.max(8, Math.round(J / 2.5))));
        grp.add(lattice([0, H + 0.6, 0], [-0.3 * J, H + 0.6, 0], 1.2, COL.boom, 4));
        grp.add(box(3, 2, 2, COL.cwt, -0.3 * J + 1.5, H - 1, 0));
        grp.add(member([0, H + 1.2, 0], [0, H + 7, 0], 0.3, COL.boom));
        grp.add(line([[0, H + 7, 0], [0.6 * J, H + 1.2, 0]], COL.rope)); grp.add(line([[0, H + 7, 0], [-0.3 * J, H + 1.2, 0]], COL.rope));
      }
    }
    if (tip && t !== 'luffing_tower_crane') { anim.trolley = box(1.2, 0.5, 1.4, COL.steel, tip[0], tip[1] + 0.25, 0); grp.add(anim.trolley); }
  } else if (fam === 'telehandler' && tip) {
    grp.add(member([-2.6, 2.4, 0], [tip[0], tip[1], 0], 0.5, COL.boom));
  }
  return anim;
}

// mark a mesh (and its children) as a part the person can click, inspect, fix or take off in the operate mode
function tagPart(o, kind, i) { o.traverse((x) => { x.userData.part = { kind, i }; }); return o; }

function buildRig(sc, upper, real, info = {}) {
  // hook, rigging and load move together (rig group); the rope is redrawn each frame from the tip to the hook
  const L = sc.load || {};
  const x = sc.radius_m ?? L.x ?? 0;
  const lx = L.x ?? x;
  const top = (L.bottom || 0) + (L.h || 1);
  // outer moves with the hook; turn spins the load about the hook line (tag lines / guided loads)
  const outer = new THREE.Group(); upper.add(outer);
  const turn = new THREE.Group(); turn.position.set(x, 0, 0); outer.add(turn);
  const grp = new THREE.Group(); grp.position.set(-x, 0, 0); turn.add(grp);
  let rope = null; let ropes = null; let hookObj = null; let spreader = null; const slings = [];
  if (sc.tip && sc.hook_y != null) {
    if (real) {
      const rm = new THREE.MeshStandardMaterial({ color: 0x3b3b42, metalness: 0.7, roughness: 0.4 });
      const offs = info.lite ? [0.08, -0.08] : fallOffsets(info.parts || 2, 1.4);         // reeved: one fall per part of line
      ropes = offs.map((dz) => { const r = liveRod(info.lite ? rm : DM.wire, info.lite ? 0.025 : 0.016); upper.add(r); setRod(r, [x, sc.tip[1], dz], [x, sc.hook_y + (sc.block_h || 0), dz]); return [r, dz]; });
    } else { rope = line([[x, sc.tip[1], 0], [x, sc.hook_y + (sc.block_h || 0), 0]], COL.rope); upper.add(rope); }
  }
  if (sc.hook_y != null) {
    hookObj = tagPart(real ? (info.lite ? hookBlock(x, sc.hook_y, sc.block_h || 0.9) : realHookBlock(x, sc.hook_y, sc.block_h || 0.9, info.parts || 2, sc.capacity_t))
      : box(0.7, sc.block_h || 0.9, 0.5, COL.block, x, sc.hook_y + (sc.block_h || 0.9) / 2, 0), 'hook');
    grp.add(hookObj);
    const s = sc.slings || {};
    const a = (s.spread || 0) / 2;
    const zs = s.legs >= 4 ? [-(L.w || 1) * 0.4, (L.w || 1) * 0.4] : [0];
    const pts = s.legs <= 1 || a <= 0 ? [[0, 0]] : [[-a, 0], [a, 0]];
    const sm = real ? new THREE.MeshStandardMaterial({ color: COL.sling, roughness: 0.8 }) : null;
    const wire = real && !info.lite;
    const sline0 = wire ? (p) => wireLeg(p[0], p[1], 0.02) : real ? (p) => rodMesh(sm, p[0], p[1], 0.035) : (p, c) => line(p, c);
    if (wire) grp.add(tagPart(masterLink(x, sc.hook_y - 0.12), 'hook'));
    const sline = (p, c) => { const o = tagPart(sline0(p, c), 'sling', slings.length); slings.push(o); return o; };
    if (s.spreader && a > 0) {
      const sy = top + 1.2;
      spreader = tagPart(real ? rbox(new THREE.MeshStandardMaterial({ color: 0xf2b705, metalness: 0.3, roughness: 0.45 }), a * 2 + 0.4, 0.35, 0.3, x, sy + 0.17, 0, 0.04) : box(a * 2 + 0.4, 0.35, 0.35, COL.steel, x, sy + 0.17, 0), 'spreader');
      grp.add(spreader);
      pts.forEach(([dx]) => {
        grp.add(sline([[x, sc.hook_y, 0], [x + dx, sy + 0.35, 0]], COL.sling));
        zs.forEach((z) => grp.add(sline([[x + dx, sy, 0], [x + dx, top, z]], COL.sling)));
      });
    } else {
      pts.forEach(([dx]) => zs.forEach((z) => grp.add(sline([[x, sc.hook_y, 0], [x + dx, top, z]], COL.sling))));
    }
  }
  const ld = tagPart(box(L.l || 2, L.h || 1, L.w || 1.5, COL.load, lx, (L.bottom || 0) + (L.h || 1) / 2, 0, { transparent: true, opacity: 0.88 }), 'load');
  grp.add(ld);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(ld.geometry), new THREE.LineBasicMaterial({ color: 0x1e3a8a }));
  edges.position.copy(ld.position); tagPart(edges, 'load'); grp.add(edges);
  if (real && !info.lite && (!info.load_shape || info.load_shape === 'box')) {
    // solid painted package with an edge frame and lifting lugs where the slings land (the box keeps its clash colour)
    ld.material = DM.loadPaint.clone(); edges.visible = false;
    const s2 = sc.slings || {}; const a2 = (s2.spread || 0) / 2; const zs2 = s2.legs >= 4 ? [-(L.w || 1) * 0.4, (L.w || 1) * 0.4] : [0];
    const lugPts = []; (s2.legs <= 1 || a2 <= 0 ? [0] : [-a2, a2]).forEach((dx) => zs2.forEach((z) => lugPts.push([x + dx - lx, z])));
    const pk = loadPackage(L.l || 2, L.h || 1, L.w || 1.5, lugPts, false); pk.position.copy(ld.position); tagPart(pk, 'load'); grp.add(pk);
  }
  const shp = real && info.load_shape && info.load_shape !== 'box' ? loadShape(info.load_shape, L.l || 2, L.h || 1, L.w || 1.5, ld.material) : null;
  if (shp) {                    // the box stays (invisible) for tag lines, focus and clash colour; the shape shows instead
    ld.material.opacity = 1; ld.material.transparent = false; ld.visible = false; edges.visible = false;
    shp.position.copy(ld.position); tagPart(shp, 'load'); grp.add(shp);
  }
  return { rig: outer, turn, rope, ropes, load: ld, x0: x, lx0: lx, bottom0: L.bottom || 0, hook0: sc.hook_y, block: sc.block_h || 0, tipY: sc.tip ? sc.tip[1] : null,
    rigInner: grp, slings, spreader, hookObj, loadObjs: [ld, edges, shp].filter(Boolean), loadTop: top };
}

// plan-view point (drawing metres, y down) -> crane-local 3D (x towards the pick at the start, z = clockwise side)
function planTo3D(path, px, py) {
  const [ox, oy] = path.origin || [0, 0];
  const dx = px - ox; const dy = py - oy;
  const r = Math.hypot(dx, dy);
  const b = (Math.atan2(dx, -dy) * 180) / Math.PI;
  const o = ((b - (path.pick_bearing || 0)) * Math.PI) / 180;
  return [r * Math.cos(o), r * Math.sin(o)];
}

function tube(a, b, r, color, opacity) {
  const va = new THREE.Vector3(...a); const vb = new THREE.Vector3(...b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 24, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }));
  m.position.copy(va.clone().add(vb).multiplyScalar(0.5));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return m;
}

// site objects from the plan view, for the lift path
function buildSite(path, fixed, labels, ug) {
  (ug || []).forEach((u) => {
    if (u.x == null || u.w == null) return;
    const depth = u.depth_m || 1;
    const pts = [[u.x, u.y], [u.x + u.w, u.y], [u.x + u.w, u.y + u.h], [u.x, u.y + u.h]].map(([x, y]) => planTo3D(path, x, y));
    const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xb45309, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.x = Math.PI / 2; m.position.y = -0.02; fixed.add(m);     // extruded downwards from the ground
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xf59e0b }));
    e.rotation.copy(m.rotation); e.position.copy(m.position); fixed.add(e);
    const c = pts.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]);
    const lb = label(`${u.label || 'Underground'} · ${u.depth_m != null ? `${u.depth_m} m deep` : 'depth not set'}`, '#fef3c7', 'rgba(120,53,15,.85)', 0.7);
    lb.position.set(c[0], 0.8, c[1]); labels.add(lb);
  });
  (path.obstacles || []).forEach((ob) => {
    if (Array.isArray(ob.points) && ob.points.length >= 3) {       // map building / CAD outline / model footprint
      const o2 = addOutline(fixed, path, ob.points, ob.height, ob.height != null ? (ob.source === 'osm' ? 0xa78bfa : 0x8b5cf6) : 0x9ca3af);
      if (o2) {
        const lb2 = label(`${ob.label}${ob.height != null ? ` · ${ob.height} m${ob.estimated ? ' (estimated)' : ''}` : ' · height not set'}`, '#ede9fe', 'rgba(76,29,149,.85)', 0.75);
        lb2.position.set(o2.centre[0], o2.height + 0.9, o2.centre[1]); labels.add(lb2);
      }
      return;
    }
    const pts = [[ob.x, ob.y], [ob.x + ob.w, ob.y], [ob.x + ob.w, ob.y + ob.h], [ob.x, ob.y + ob.h]].map(([x, y]) => planTo3D(path, x, y));
    const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
    const h = ob.height != null ? ob.height : 0.3;
    const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    const m = new THREE.Mesh(geo, mat(ob.height != null ? 0x8b5cf6 : 0x9ca3af, { transparent: true, opacity: 0.55 }));
    m.rotation.x = Math.PI / 2; m.position.y = h; m.castShadow = true;
    fixed.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xc4b5fd }));
    e.rotation.copy(m.rotation); e.position.copy(m.position); fixed.add(e);
    const c = pts.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]);
    const lb = label(`${ob.label}${ob.height != null ? ` · ${ob.height} m` : ' · height not set'}`, '#ede9fe', 'rgba(76,29,149,.85)', 0.75);
    lb.position.set(c[0], h + 0.9, c[1]); labels.add(lb);
  });
  (path.powerlines || []).forEach((pl) => {
    const h = pl.height != null ? pl.height : 8;
    const [ax, az] = planTo3D(path, pl.a[0], pl.a[1]); const [bx, bz] = planTo3D(path, pl.b[0], pl.b[1]);
    fixed.add(line([[ax, h, az], [bx, h, bz]], COL.power));
    fixed.add(member([ax, 0, az], [ax, h, az], 0.25, 0x6b7280, true)); fixed.add(member([bx, 0, bz], [bx, h, bz], 0.25, 0x6b7280, true));
    if (path.mad_m) fixed.add(tube([ax, h, az], [bx, h, bz], path.mad_m, COL.power, 0.1));
    const lb = label(`${pl.label} · ${pl.height != null ? `${pl.height} m` : 'height not set'}${path.mad_m ? ` · keep ${path.mad_m} m` : ''}`, '#fecaca', 'rgba(127,29,29,.85)', 0.75);
    lb.position.set((ax + bx) / 2, h + (path.mad_m || 1) + 0.8, (az + bz) / 2); labels.add(lb);
  });
  (path.others || []).forEach((oc) => {
    const [x, z] = planTo3D(path, oc.x, oc.y);
    fixed.add(member([x, 0, z], [x, 12, z], 0.8, 0xf59e0b));
    if (oc.radius_m) {
      const rg = ring(oc.radius_m, 0xf59e0b, 0.06, true); rg.position.set(x, 0, z); fixed.add(rg);
    }
    const lb = label(`${oc.label} slew area`, '#fef3c7', 'rgba(120,53,15,.85)', 0.75);
    lb.position.set(x, 13, z); labels.add(lb);
  });
}

function buildOverhead(sc, grp) {
  const v = sc.values || {};
  const span = v.span_m || 16; const Hr = v.runway_height_m || 8; const len = Math.max(20, span);
  const gantry = sc.type === 'gantry_crane';
  [0, span].forEach((x) => {
    if (gantry) {
      [-2.5, 2.5].forEach((z) => grp.add(box(0.8, Hr, 0.8, COL.boom, x, Hr / 2, z)));
      grp.add(box(1.8, 0.6, 6, COL.dark, x, 0.3, 0));
    } else {
      [-len / 2, 0, len / 2].forEach((z) => grp.add(box(0.6, Hr, 0.6, COL.steel, x, Hr / 2, z)));
      grp.add(box(0.5, 0.6, len, COL.steel, x, Hr + 0.3, 0));
    }
  });
  grp.add(box(span + 0.8, 0.9, 1.6, COL.boom, span / 2, Hr + 0.45, 0));
  if (sc.tip) grp.add(box(1.6, 0.7, 1.6, COL.steel, sc.tip[0], sc.tip[1] + 0.35, 0));
}

function wheelAt(grp, x, z, r, w) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 20), mat(COL.dark));
  m.rotation.x = Math.PI / 2; m.position.set(x, r, z); m.castShadow = true; grp.add(m);
}

function buildSimple(sc, grp) {
  const L = sc.load || {};
  if (sc.family === 'forklift') {
    // counterbalance truck: body, counterweight, overhead guard, mast with carriage and two forks under the load
    grp.add(box(2.6, 1.0, 1.3, COL.body, -1.5, 0.9, 0));
    grp.add(box(0.7, 1.3, 1.3, COL.cwt, -3.1, 1.05, 0));
    grp.add(box(0.6, 0.5, 0.6, COL.dark, -1.9, 1.65, 0));                       // seat
    [[-2.6, 0.6], [-2.6, -0.6], [-1.0, 0.6], [-1.0, -0.6]].forEach(([x, z]) => grp.add(member([x, 1.4, z], [x, 2.5, z], 0.08, COL.steel)));
    grp.add(box(1.8, 0.08, 1.3, COL.steel, -1.8, 2.5, 0));                       // overhead guard
    [-2.4, -0.7].forEach((x) => [0.6, -0.6].forEach((z) => wheelAt(grp, x, z, 0.4, 0.3)));
    const top = Math.max((L.bottom || 0) + (L.h || 1) + 1.0, 3.0);
    [0.45, -0.45].forEach((z) => grp.add(box(0.12, top, 0.12, COL.steel, -0.05, top / 2, z)));
    const fy = Math.max(0.05, (L.bottom || 0) - 0.05);
    grp.add(box(0.1, 0.9, 1.1, COL.steel, 0.1, fy + 0.45, 0));                    // carriage
    const fl = Math.max(1.0, (L.l || 1.2) * 0.9);
    [0.35, -0.35].forEach((z) => grp.add(box(fl, 0.06, 0.12, COL.steel, 0.15 + fl / 2, fy, z)));
  } else if (sc.family === 'telehandler') {
    // telehandler: chassis, side cab, wheels, front stabilisers; the boom comes from buildUpper; carriage + forks at the head
    grp.add(box(5.0, 1.0, 2.2, COL.body, -0.7, 1.1, 0));
    grp.add(box(1.3, 1.6, 0.9, COL.cab, -0.6, 2.4, -0.75, { transparent: true, opacity: 0.85 }));
    [-2.4, 1.0].forEach((x) => [1.05, -1.05].forEach((z) => wheelAt(grp, x, z, 0.6, 0.5)));
    [1.1, -1.1].forEach((z) => { grp.add(member([1.6, 0.9, z * 0.9], [1.9, 0.12, z * 1.4], 0.14, COL.steel)); grp.add(box(0.5, 0.1, 0.5, COL.mat, 1.9, 0.05, z * 1.4)); });
    if (sc.tip && !(sc.slings && sc.slings.legs)) {
      const [tx, ty] = sc.tip;
      const fy = ty - 0.5;
      const x0 = (sc.radius_m ?? tx) - (L.l || 1.2) / 2;
      grp.add(box(0.12, 1.0, 1.2, COL.steel, x0 - 0.06, fy + 0.5, 0));
      [0.35, -0.35].forEach((z) => grp.add(box(L.l || 1.2, 0.06, 0.12, COL.steel, x0 + (L.l || 1.2) / 2, fy, z)));
    }
  } else if (sc.family === 'hoist' && sc.tip) {
    const H = sc.tip[1] + 0.9;
    [-4, 4].forEach((x) => grp.add(member([x, 0, 0], [x * 0.6, H, 0], 0.25, COL.steel)));
    grp.add(box(9, 0.5, 0.5, COL.boom, 0, H + 0.25, 0));
    grp.add(box(0.7, 0.9, 0.7, COL.steel, 0, H - 0.45, 0));
  }
}

function buildScene(sc, opts) {
  const root = new THREE.Group();
  const fixed = new THREE.Group(); const upper = new THREE.Group(); const zones = new THREE.Group(); const labels = new THREE.Group();
  root.add(fixed, upper, zones, labels);
  const water = sc.type === 'floating_crane' || sc.type === 'offshore_crane';
  const reach = Math.max(sc.radius_m || 10, (sc.values || {}).jib_m || 0, (sc.values || {}).span_m || 0);
  const size = Math.max(60, Math.ceil(reach * 3 / 10) * 10);
  const real = !!opts.real;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(real ? size * 3 : size, real ? size * 3 : size),
    real ? (water ? mat(0x0e5a73, { metalness: 0.3, roughness: 0.25, transparent: true, opacity: 0.88, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ map: groundTexture(opts.dark, size * 3), roughness: 0.95, metalness: 0, side: THREE.DoubleSide, transparent: true, opacity: 1 }))
      : mat(water ? COL.water : (opts.dark ? 0x1b2a3f : 0xe7ebf0), water ? { transparent: true, opacity: 0.75, side: THREE.DoubleSide }
        : { side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.userData.opacity = ground.material.opacity;
  if (sc.type === 'offshore_crane') ground.position.y = -6;
  fixed.add(ground);
  const grid = new THREE.GridHelper(size, size / 1, opts.dark ? 0x243650 : 0xcbd5e1, opts.dark ? 0x1d2d44 : 0xdbe2ea);
  grid.position.y = (sc.type === 'offshore_crane' ? -6 : 0) + 0.01; fixed.add(grid);
  if (real) { grid.material.transparent = true; grid.material.opacity = 0.22; }
  let anim;
  const parts = ropeParts((sc.load || {}).t, sc.family);
  if (real) anim = buildReal(sc, fixed, upper, craneMaterials(opts.dark), { ...(opts.info || {}), lite: opts.lite, parts });
  else {
    if (sc.family === 'tower' && sc.type !== 'self_erecting_tower_crane') fixed.add(box(6, 1.5, 6, COL.concrete, 0, -0.74, 0));
    buildBase(sc, fixed);
    if (sc.family === 'overhead') buildOverhead(sc, fixed);
    else if (['forklift', 'telehandler', 'hoist', 'jacking'].includes(sc.family)) buildSimple(sc, upper);
    anim = buildUpper(sc, upper) || {};
  }
  Object.assign(anim, buildRig(sc, upper, real, { ...(opts.info || {}), parts, lite: opts.lite }));
  if (opts.path) buildSite(opts.path, fixed, labels, opts.underground);

  // zones: slew/exclusion circle, tail swing and radius circle
  const L = sc.load || {};
  const slewing = ['boom', 'tower'].includes(sc.family) && sc.type !== 'pick_and_carry_crane';
  const zy = sc.type === 'offshore_crane' ? -5.95 : 0.04;
  if (slewing) {
    const rz = (sc.radius_m || 0) + (L.l || 2) / 2 + (sc.exclusion_m ?? 3);
    const disc = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.5, (sc.tail_m || 2) + 1), rz, 96),
      new THREE.MeshBasicMaterial({ color: COL.zone, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = zy; zones.add(disc);
    const edge = ring(rz, COL.zone, zy + 0.02); edge.position.y = 0; zones.add(edge);
    if (sc.tail_m) zones.add(ring(sc.tail_m + 1, 0xf97316, zy + 0.02, true));
    zones.add(ring(sc.radius_m || 1, COL.radius, zy + 0.03, true));
    const zl = label(`Exclusion zone ${rz.toFixed(1)} m radius`, '#fecaca', 'rgba(127,29,29,.85)');
    zl.position.set(rz * 0.7, zy + 0.8, rz * 0.7); labels.add(zl);
  } else {
    const m = sc.exclusion_m ?? 3;
    const w = (L.l || 2) + 2 * m; const d = (L.w || 1.5) + 2 * m;
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: COL.zone, transparent: true, opacity: 0.15, depthWrite: false }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(L.x ?? sc.radius_m ?? 0, zy, 0); zones.add(pad);
  }
  // capacity along the slew (library chart): coloured path on the ground, starting at the pick (+X)
  const sl = opts.slew;
  if (sl && sl.points && sl.points.length > 1) {
    const n = sl.points.length - 1;
    sl.points.slice(1).forEach((q, i) => {
      const p0 = sl.points[i];
      const o0 = ((sl.span_deg * i) / n) * Math.PI / 180; const o1 = ((sl.span_deg * (i + 1)) / n) * Math.PI / 180;
      const [st] = utilStatus(q.util_pct, q.capacity_t);
      const seg = member([(p0.plan_radius_m ?? p0.radius_m) * Math.cos(o0), zy + 0.12, (p0.plan_radius_m ?? p0.radius_m) * Math.sin(o0)], [(q.plan_radius_m ?? q.radius_m) * Math.cos(o1), zy + 0.12, (q.plan_radius_m ?? q.radius_m) * Math.sin(o1)], 0.45, new THREE.Color(UST[st]).getHex(), true);
      zones.add(seg);
    });
    const last = sl.points[n]; const oe = (sl.span_deg * Math.PI) / 180;
    const sd = label('Set-down', '#ffffff', 'rgba(15,23,42,.85)', 0.8);
    sd.position.set(last.radius_m * Math.cos(oe), zy + 1.2, last.radius_m * Math.sin(oe)); labels.add(sd);
    if (sl.worst && sl.worst.capacity_t != null) {
      const k = sl.points.indexOf(sl.points.find((x) => x.bearing === sl.worst.bearing));
      const ow = ((sl.span_deg * Math.max(0, k)) / n) * Math.PI / 180;
      const wl = label(`Lowest: ${sl.worst.capacity_t} t (${Math.round(sl.worst.util_pct)}%)`, '#ffffff', 'rgba(127,29,29,.85)', 0.8);
      wl.position.set(sl.worst.radius_m * Math.cos(ow), zy + 2.4, sl.worst.radius_m * Math.sin(ow)); labels.add(wl);
    }
  }
  // drop zone under the load
  {
    // drawn 1 m high and scaled to the load height, so it follows the load when the lift path plays
    const dz = new THREE.Mesh(new THREE.BoxGeometry(L.l || 2, 1, L.w || 1.5),
      new THREE.MeshBasicMaterial({ color: COL.zone, transparent: true, opacity: 0.12, depthWrite: false }));
    const b0 = L.bottom || 0;
    dz.scale.y = Math.max(0.001, b0); dz.position.set(L.x ?? sc.radius_m ?? 0, b0 / 2, 0); dz.visible = b0 > 0.05; upper.add(dz);
    anim.dz = dz;
  }
  // plan details on the model: pad loads, outrigger set-up, counterweight
  const TAGC = { ok: ['#dcfce7', 'rgba(20,83,45,.88)'], warn: ['#fef3c7', 'rgba(146,64,14,.9)'], stop: ['#fee2e2', 'rgba(153,27,27,.92)'], info: ['#e2e8f0', 'rgba(30,41,59,.85)'] };
  (anim.padTags || []).forEach((t) => {
    const [fg, bg] = TAGC[t.level] || TAGC.info; const lb = label(t.text, fg, bg, 0.7);
    lb.position.set(...t.pos); (t.upper ? upper : labels).add(lb);
  });
  // people, tag lines and the operator's blind side (real look, cranes with a hook, on land)
  const people = [];
  const land = !['offshore_crane', 'floating_crane'].includes(sc.type);
  if (real && land && sc.hook_y != null) {
    const info = opts.info || {}; const pp = info.people || {};
    const tags = [0, 1].map(() => {
      const pr = person(0xd9f99d); upper.add(pr);
      const rope = liveRod(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.8 }), 0.018); upper.add(rope);
      people.push(pr, rope); return { person: pr, rope };
    });
    anim.tags = tags;
    const tl = label(`Tag line${pp.riggers ? `: ${pp.riggers}` : ''}`, '#fef9c3', 'rgba(113,63,18,.85)', 0.6);
    tags[0].person.add(tl); tl.position.set(0, 2.3, 0); people.push(tl);
    if (slewing) {
      const rz = (sc.radius_m || 0) + (L.l || 2) / 2 + (sc.exclusion_m ?? 3);
      const place = (deg, r, vest, text, face) => {
        const o = (deg * Math.PI) / 180; const pr = person(vest); pr.position.set(r * Math.cos(o), zy, r * Math.sin(o));
        pr.rotation.y = face === 'in' ? Math.PI - o : -o; fixed.add(pr);
        const lb = label(text, '#ffffff', 'rgba(15,23,42,.85)', 0.65); lb.position.set(pr.position.x, zy + 2.5, pr.position.z); labels.add(lb);
        people.push(pr, lb);
      };
      place(48, Math.max(6, rz * 0.82), 0xf97316, `Signaller${pp.signaller ? `: ${pp.signaller}` : ''}`, 'in');
      place(-135, rz + 1.2, 0xd9f99d, 'Zone guard', 'out');
      if (cabSide(sc)) {
        const bs = blindSector((sc.tail_m || 2) + 1, rz); bs.userData.zone = true; upper.add(bs);
        const o = (-95 * Math.PI) / 180; const br = ((sc.tail_m || 2) + 1 + rz) / 2;
        const bl = label('Operator blind side (approx.): signaller needed', '#ede9fe', 'rgba(76,29,149,.88)', 0.65);
        bl.position.set(br * Math.cos(o), zy + 0.9, br * Math.sin(o)); bl.userData.zone = true; upper.add(bl);
      }
    }
  }
  // wind: steady sideways push on the load (side-on, the direction is not in the plan); gusts make it swing further
  const wi = (opts.info || {}).wind;
  if (real && wi && wi.forecast_ms && sc.hook_y != null && sc.tip && anim.rig) {
    const mass = (wi.mass_t || L.t || 1) * 1000; const A = wi.area_m2 || (L.l || 2) * (L.h || 1); const cd = wi.cd || 1.2;
    const push = (v) => { const F = 0.5 * 1.225 * v * v * cd * A; const pend = Math.max(1, sc.tip[1] - ((L.bottom || 0) + (L.h || 1) / 2)); return { F, d: pend * (F / (mass * 9.81)) }; };
    const now = push(wi.forecast_ms); const lim = wi.limit_ms ? push(wi.limit_ms) : null;
    const lx = L.x ?? sc.radius_m ?? 0; const ly = (L.bottom || 0) + (L.h || 1) / 2; const lw = (L.w || 1.5) / 2;
    const wg = new THREE.Group(); wg.userData.wind = true; anim.rig.add(wg);
    const am = new THREE.MeshBasicMaterial({ color: 0x0ea5e9, toneMapped: false });
    [-0.6, 0.6].forEach((dy) => {
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 10), am); sh.rotation.x = Math.PI / 2; sh.position.set(lx, ly + dy, -(lw + 2.6)); wg.add(sh);
      const hd = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 14), am); hd.rotation.x = Math.PI / 2; hd.position.set(lx, ly + dy, -(lw + 1.25)); wg.add(hd);
    });
    if (now.d >= 0.25) {
      const gh = new THREE.Mesh(new THREE.BoxGeometry(L.l || 2, L.h || 1, L.w || 1.5), new THREE.MeshBasicMaterial({ color: 0x0ea5e9, wireframe: true, transparent: true, opacity: 0.6, toneMapped: false }));
      gh.position.set(lx, ly, now.d); wg.add(gh);
    }
    const cm = (d) => (d < 0.02 ? 'under 2 cm' : d < 1 ? `about ${Math.round(d * 100)} cm` : `about ${d.toFixed(1)} m`);
    const wl = label(`Wind ${wi.forecast_ms} m/s: load pushed ${cm(now.d)}${lim ? ` · ${cm(lim.d)} at the ${wi.limit_ms} m/s limit` : ''}`, '#e0f2fe', 'rgba(7,89,133,.9)', 0.62);
    wl.position.set(lx, ly + (L.h || 1) / 2 + 2.3, -(lw + 1.8)); wg.add(wl);
    const wl2 = label('Estimate, side-on: gusts make it swing further', '#e0f2fe', 'rgba(7,89,133,.8)', 0.45);
    wl2.position.set(lx, ly + (L.h || 1) / 2 + 1.55, -(lw + 1.8)); wg.add(wl2);
    anim.windInfo = { now, lim };
  }
  // power line along Z with its minimum approach distance
  if (sc.power && sc.power.x != null && sc.power.h != null) {
    const { x, h, mad } = sc.power;
    const half = size / 2 - 2;
    [-half * 0.6, half * 0.6].forEach((z) => fixed.add(member([x, 0, z], [x, h, z], 0.3, 0x6b7280, true)));
    fixed.add(line([[x, h, -half], [x, h, half]], COL.power));
    if (mad) {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(mad, mad, half * 2, 32, 1, true),
        new THREE.MeshBasicMaterial({ color: COL.power, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }));
      cyl.rotation.x = Math.PI / 2; cyl.position.set(x, h, 0); zones.add(cyl);
    }
    const pl = label(`Power line ${h} m${mad ? ` · keep ${mad} m away` : ''}`, '#fecaca', 'rgba(127,29,29,.85)', 0.9);
    pl.position.set(x, h + (mad || 1) + 1, 0); labels.add(pl);
  }
  // labels
  const util = sc.util_pct != null ? Math.round(sc.util_pct * 10) / 10 : null;
  if (L.t != null) {
    const ll = label(`${L.t} t`, '#0b1626', 'rgba(219,234,254,.95)', 1.1);
    ll.position.set(L.x ?? sc.radius_m ?? 0, (L.bottom || 0) + (L.h || 1) + 0.9, (L.w || 1.5) / 2 + 0.3); anim.rig.add(ll);
  }
  if (sc.capacity_t) {
    const cl = label(`Capacity ${sc.capacity_t} t at ${sc.radius_m} m${util != null ? ` · ${util}% used` : ''}`, util > 100 ? '#fecaca' : '#bbf7d0',
      util > 100 ? 'rgba(127,29,29,.9)' : 'rgba(20,83,45,.88)', 1.05);
    const ty = sc.tip ? sc.tip[1] + 2.2 : (L.bottom || 0) + (L.h || 1) + 4;
    cl.position.set(sc.tip ? sc.tip[0] : (sc.radius_m || 0), ty, 0); upper.add(cl);
  }
  if (sc.radius_m && slewing) {
    const rl = label(`Radius ${sc.radius_m} m`, '#cffafe', 'rgba(8,51,68,.85)', 0.8);
    rl.position.set(sc.radius_m / 2, zy + 0.7, 0); upper.add(rl);
  }
  const model = { root, upper, zones, labels, size, slewing, ground, grid, anim, people };
  updateTags(model);
  return model;
}

// tag-line holders stand 4 m out from each end of the load and hold a line to its bottom corner; follows the load each frame
function updateTags(m) {
  const a = m.anim; if (!a || !a.tags || !a.load) return;
  m.root.updateMatrixWorld(true);
  const P = a.load.geometry.parameters || {}; const hw = (P.width || 2) / 2; const hh = (P.height || 1) / 2;
  [-1, 1].forEach((sgn, i) => {
    const end = a.load.localToWorld(new THREE.Vector3(sgn * hw, -hh, 0)); m.upper.worldToLocal(end);
    const ctr = a.load.localToWorld(new THREE.Vector3(0, -hh, 0)); m.upper.worldToLocal(ctr);
    const dir = end.clone().sub(ctr); dir.y = 0; if (dir.lengthSq() < 1e-6) dir.set(sgn, 0, 0); dir.normalize();
    const foot = end.clone().addScaledVector(dir, 4); foot.y = 0;
    const t = a.tags[i]; t.person.position.copy(foot); t.person.rotation.y = Math.atan2(dir.z, -dir.x);
    const hand = foot.clone().addScaledVector(dir, -0.35); hand.y = 1.0;
    setRod(t.rope, end, hand);
  });
}

// camera direction from the target for each preset (x = boom direction, y = up, z = side)
// Put the crane in the pose of one lift-path frame: slew, boom angle or trolley, hook and load height.
function applyFrame(m, f, path) {
  const a = m.anim; if (!a || !a.rig) return;
  if (a.turn && path) {
    const rel = path.load_angle_deg || 0;
    const deg = path.orientation === 'tagline' ? rel : path.orientation === 'fixed' ? rel - f.o : 0;
    a.turn.rotation.y = -(deg * Math.PI) / 180;
  }
  m.upper.rotation.y = -(f.o * Math.PI) / 180;
  const r = f.r; const dy = f.bottom - (a.bottom0 || 0);
  let tipX = r; let tipY = a.tipY;
  if (a.boom) {
    const { pivot, base, L, a0 } = a.boom;
    const th = Math.acos(Math.max(-1, Math.min(0.999, (r - base[0]) / L)));
    pivot.rotation.z = th - a0; tipX = base[0] + L * Math.cos(th); tipY = base[1] + L * Math.sin(th);
    if (a.onBoom) a.onBoom.forEach((fn) => fn(th));
  } else if (a.trolley) a.trolley.position.x = r;
  a.rig.position.set(r - a.x0, dy, 0);
  if (a.rope && tipY != null && a.hook0 != null) a.rope.geometry.setFromPoints([new THREE.Vector3(tipX, tipY, 0), new THREE.Vector3(r, a.hook0 + a.block + dy, 0)]);
  if (a.ropes && tipY != null && a.hook0 != null) a.ropes.forEach(([m, dz]) => setRod(m, [tipX, tipY, dz], [r, a.hook0 + a.block + dy, dz]));
  if (a.dz) { a.dz.visible = f.bottom > 0.05; a.dz.scale.y = Math.max(0.001, f.bottom); a.dz.position.set(a.lx0 + (r - a.x0), f.bottom / 2, 0); }
  updateTags(m);
  if (a.load) {
    a.load.material.emissive = new THREE.Color(f.clash === 'stop' ? 0xdc2626 : f.clash === 'warn' ? 0xd97706 : 0x000000);
    a.load.material.emissiveIntensity = f.clash ? 0.9 : 0;
  }
}
const PHASE = { hoist: 'Hoisting at the pick', slew: 'Slewing', lower: 'Lowering at the set-down' };

const VIEWS = {
  iso: [1, 0.75, 1], close: [0.9, 0.45, 1], side: [0, 0.2, 1], back: [0, 0.2, -1], front: [1, 0.25, 0], rear: [-1, 0.25, 0],
  top: [0.001, 1, 0.001], under: [0.001, -1, 0.001], hook: [0.9, 0.3, 1], head: [0.7, 0.35, 1],
};

const LOOK_KEY = 'lift3d:look';
const readLook = () => { try { return localStorage.getItem(LOOK_KEY) === 'diagram' ? 'diagram' : 'real'; } catch (e) { return 'real'; } };

export default function Lift3D({ scene: sc, height = 520, dark: darkProp = true, title = 'Lift', slewPath = null, liftPath = null, underground = null, typeLabel = null, info = null, live = null, planId = null, site = null }) {
  const host = useRef(null);
  const st = useRef({});
  const [view, setView] = useState('iso');
  const [slew, setSlew] = useState(0);
  const [showZones, setShowZones] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showPeople, setShowPeople] = useState(true);
  const [showWind, setShowWind] = useState(true);
  const [look, setLookState] = useState(readLook);
  const real = look === 'real';
  const setLook = (v) => { setLookState(v); try { localStorage.setItem(LOOK_KEY, v); } catch (e) { /* private mode */ } };
  const [dark, setDark] = useState(() => (readLook() === 'real' ? false : darkProp));
  const [spin, setSpin] = useState(false);
  const [fi, setFi] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [rec, setRec] = useState(false);
  const recRef = useRef(null);
  // free control: the user moves the crane and the load by hand (slew, radius, hoist, turn) and inspects the load
  const [free, setFree] = useState(false);
  const [mr, setMr] = useState(null);           // hook radius (m)
  const [mh, setMh] = useState(0);              // load raised above its start (m)
  const [mt, setMt] = useState(null);           // load turn on the hook (deg)
  const [parts, setParts] = useState({});       // operate mode: part key -> {status, note, removed}
  const [extras, setExtras] = useState([]);     // operate mode: loads added to the hook
  const [onHook, setOnHook] = useState(true);   // operate mode: main load on the hook or set down
  const [sel, setSel] = useState(null);         // operate mode: part selected for inspection
  const opRef = useRef({});
  const [rigMeta, setRigMeta] = useState({ accessories: [], can_take_out: false, canSave: false });
  const [sessions, setSessions] = useState([]);
  const [recOn, setRecOn] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [replaying, setReplaying] = useState(null);
  const [share, setShare] = useState(null);       // tandem: % of the load on crane 1
  const [stopAtLimit, setStopAtLimit] = useState(true);
  const pracRef = useRef({ frames: [], t0: 0, timer: null, last: null });
  const playRef = useRef([]);
  const poseRef = useRef({});
  const [fade, setFade] = useState(false);
  const frames = (liftPath && liftPath.frames) || [];
  const nF = frames.length;

  // renderer, camera, controls (once)
  useEffect(() => {
    const el = host.current; if (!el) return undefined;
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    // phones and small screens: lower resolution, smaller shadow map and lighter lattices so the view stays smooth
    const lite = (window.innerWidth || 1200) < 760 || (navigator.hardwareConcurrency || 8) <= 4;
    renderer.setPixelRatio(Math.min(lite ? 1.25 : 2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', `${title}: 3D model of the lift`);
    renderer.domElement.setAttribute('role', 'img');
    const scene3 = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000);
    const controls = new OrbitControls(camera, renderer.domElement);
    // full freedom: 360° around and any height, from straight above to underneath
    controls.enableDamping = true; controls.minPolarAngle = 0; controls.maxPolarAngle = Math.PI; controls.screenSpacePanning = true;
    controls.minDistance = 2; controls.maxDistance = 1500; controls.autoRotateSpeed = 1.2;
    scene3.add(new THREE.HemisphereLight(0xffffff, 0x334155, 1.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(40, 80, 30); sun.castShadow = true; sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); sun.shadow.bias = -0.0004;
    Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, far: 300 });
    scene3.add(sun);
    let envTex = null;
    try { const pm = new THREE.PMREMGenerator(renderer); envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); } catch (e) { envTex = null; }
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop); controls.update();
      // looking from underneath: make the ground see-through so the machine and load stay visible
      const m = st.current.model;
      if (m && m.ground) {
        const below = camera.position.y < (m.ground.position.y || 0);
        m.ground.material.opacity = below ? 0.18 : (m.ground.userData.opacity || 0.92);
        m.grid.visible = true;
      }
      renderer.render(scene3, camera);
    };
    loop();
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth || 600; const h = el.clientHeight || 400;
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    });
    ro.observe(el);
    st.current = { renderer, scene3, camera, controls, envTex, sun, lite };
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
      scene3.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { (o.material.map && o.material.map.dispose()); o.material.dispose(); } });
      if (envTex) envTex.dispose();
      renderer.dispose(); if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    };
  }, [title]);

  // model (rebuild when the plan changes)
  useEffect(() => {
    const s = st.current; if (!s.scene3 || !sc) return;
    if (s.model) {
      s.scene3.remove(s.model.root);
      s.model.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { (o.material.map && o.material.map.dispose()); o.material.dispose(); } });
    }
    if (s.scene3.background && s.scene3.background.isTexture) s.scene3.background.dispose();
    s.scene3.background = real ? skyTexture(dark) : new THREE.Color(dark ? 0x0b1626 : 0xf8fafc);
    s.scene3.environment = real ? s.envTex : null;
    s.scene3.environmentIntensity = 0.55;
    s.renderer.toneMapping = real ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    s.renderer.toneMappingExposure = real ? 1.05 : 1;
    if (s.sun) s.sun.intensity = real ? (dark ? 1.0 : 2.2) : 1.6;
    s.model = buildScene(sc, { dark, slew: slewPath, path: liftPath, underground, real, info, lite: s.lite });
    s.scene3.add(s.model.root);
    const first = !s.framed; s.framed = true;
    if (first) frame('iso');
  }, [sc, dark, slewPath, liftPath, underground, real, info]);

  // real site: ground image, CAD lines and imported models, added on top of the plan scene (2026-12-25)
  const [showSite, setShowSite] = useState(true);
  const [siteNote, setSiteNote] = useState('');
  const siteKey = site ? JSON.stringify([site.ground && site.ground.url, site.ground && site.ground.rect, (site.cad || []).length, site.models, site.photos]) : '';
  useEffect(() => {
    const s = st.current; const m = s.model; if (!m) return undefined;
    if (m.site) { m.root.remove(m.site); m.site.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); m.site = null; }
    if (!site || !showSite) { if (m.grid) m.grid.visible = true; return undefined; }
    let alive = true;
    const grp = new THREE.Group(); grp.name = 'site'; m.site = grp; m.root.add(grp);
    const path = liftPath || { origin: [0, 0], pick_bearing: 0 };
    if (site.ground && site.ground.url && site.ground.rect) {
      new THREE.TextureLoader().load(site.ground.url, (tex) => {
        if (!alive) { tex.dispose(); return; }
        addGround(grp, path, tex, site.ground.rect, site.ground.opacity ?? 1);
        if (m.grid) m.grid.visible = false;
      });
    }
    addCad(grp, path, site.cad);
    addPhotoPins(grp, path, site.photos, (t) => label(t, '#e0f2fe', 'rgba(3,105,161,.88)', 0.7));
    if (site.models && site.models.length && site.loadModel) {
      addModels(grp, path, site.models, site.loadModel).then((r) => {
        if (!alive) return;
        const bad = r.filter((x) => x.error);
        setSiteNote(bad.length ? `${bad.length} model(s) could not be shown: ${bad[0].error}` : '');
      });
    }
    return () => { alive = false; };
  }, [siteKey, showSite, sc, dark, slewPath, liftPath, underground, real, info]); // eslint-disable-line

  // live twin: the crane in 3D follows the pose sent by the crane's computer (slew, radius, hook height)
  const [twin, setTwin] = useState(false);
  const [twinPose, setPoseLive] = useState(null);
  useEffect(() => {
    if (!twin || !planId) return undefined;
    let alive = true;
    const tick = () => api.get(`/lifting/${planId}/pose`).then((r) => { if (alive) setPoseLive(r.data && r.data.data); }).catch(() => {});
    tick(); const t = setInterval(tick, 2000);
    return () => { alive = false; clearInterval(t); };
  }, [twin, planId]);
  useEffect(() => {
    const m = st.current.model; if (!twin || !twinPose || !m || !m.anim) return;
    const a = m.anim;
    const o = twinPose.slew_deg != null ? twinPose.slew_deg - ((liftPath && liftPath.pick_bearing) || 0) : 0;
    const r = twinPose.radius_m != null ? twinPose.radius_m : (sc.radius_m || 10);
    const bottom = twinPose.hook_m != null && a.hook0 != null ? (a.bottom0 || 0) + twinPose.hook_m - (a.hook0 + (a.block || 0)) : (a.bottom0 || 0);
    applyFrame(m, { o, r, bottom: Math.max(a.bottom0 || 0, bottom), clash: null }, liftPath);
  }, [twin, twinPose]); // eslint-disable-line

  // augmented reality: Android (WebXR immersive-ar, place on a surface) or iPhone / iPad (Quick Look with a USDZ export)
  const [arBusy, setArBusy] = useState(false);
  const [arLink, setArLink] = useState(null);   // iPhone / iPad: AR Quick Look opens only from a direct tap, so the file is made first
  const arSupport = useRef(null);
  useEffect(() => {
    if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-ar').then((ok) => { arSupport.current = ok ? 'webxr' : null; }).catch(() => {});
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const a = document.createElement('a');
    if (iOS && a.relList && a.relList.supports && a.relList.supports('ar')) arSupport.current = arSupport.current || 'quicklook';
  }, []);
  // move / turn imported models with the mouse (writes x, y, rot_deg back to the plan through site.onModelMove)
  const [moveModels, setMoveModels] = useState(false);
  useEffect(() => {
    const s = st.current; const m = s.model;
    if (!moveModels || !m || !m.site || !site || !site.onModelMove) return undefined;
    const holders = []; m.site.traverse((o) => { if (o.userData && o.userData.model) holders.push(o); });
    if (!holders.length) { message.info('Add a 3D model in the Real site tab first.'); setMoveModels(false); return undefined; }
    const tc = new TransformControls(s.camera, s.renderer.domElement);
    tc.setMode('translate'); tc.showY = false;
    const helper = tc.getHelper ? tc.getHelper() : tc; s.scene3.add(helper);
    let cur = holders[0]; tc.attach(cur);
    const path = liftPath || { origin: [0, 0], pick_bearing: 0 };
    tc.addEventListener('dragging-changed', (e) => {
      s.controls.enabled = !e.value;
      if (!e.value && cur) {
        const md = cur.userData.model; const [x, y] = from3DToPlan(path, cur.position.x, cur.position.z);
        const rot = Math.round((-(cur.rotation.y * 180) / Math.PI + ((path && path.pick_bearing) || 0)) * 10) / 10;
        site.onModelMove(md.file_id, { x, y, rot_deg: ((rot % 360) + 360) % 360 });
      }
    });
    const onKey = (e) => {
      if (e.key === 'r' || e.key === 'R') tc.setMode(tc.mode === 'rotate' ? 'translate' : 'rotate');
      if (tc.mode === 'rotate') { tc.showX = false; tc.showZ = false; tc.showY = true; } else { tc.showX = true; tc.showZ = true; tc.showY = false; }
      if (e.key === 'Tab') { e.preventDefault(); cur = holders[(holders.indexOf(cur) + 1) % holders.length]; tc.attach(cur); }
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); tc.detach(); s.scene3.remove(helper); tc.dispose(); s.controls.enabled = true; };
  }, [moveModels, siteKey]); // eslint-disable-line

  // measure: click two points on anything in the scene -> straight, horizontal and vertical distance
  const [measuring, setMeasuring] = useState(false);
  const [meas, setMeas] = useState(null);
  useEffect(() => {
    const s = st.current; if (!measuring || !s.renderer) return undefined;
    const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2(); const pts = [];
    let grp = new THREE.Group(); s.scene3.add(grp);
    const onClick = (ev) => {
      const r = s.renderer.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, s.camera);
      const hit = ray.intersectObjects(s.model ? [s.model.root] : [], true).find((h) => h.object.isMesh && h.object.visible);
      if (!hit) return;
      if (pts.length === 2) { pts.length = 0; s.scene3.remove(grp); grp = new THREE.Group(); s.scene3.add(grp); }
      pts.push(hit.point.clone());
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 12), new THREE.MeshBasicMaterial({ color: 0xf97316 })); dot.position.copy(hit.point); grp.add(dot);
      if (pts.length === 2) {
        grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xf97316 })));
        const d3 = pts[0].distanceTo(pts[1]); const dh = Math.hypot(pts[0].x - pts[1].x, pts[0].z - pts[1].z); const dv = Math.abs(pts[0].y - pts[1].y);
        const lb = label(`${d3.toFixed(2)} m (across ${dh.toFixed(2)}, up ${dv.toFixed(2)})`, '#fff7ed', 'rgba(154,52,18,.9)', 0.8);
        lb.position.copy(pts[0].clone().add(pts[1]).multiplyScalar(0.5)).add(new THREE.Vector3(0, 0.8, 0)); grp.add(lb);
        setMeas({ d3: +d3.toFixed(2), dh: +dh.toFixed(2), dv: +dv.toFixed(2) });
      } else setMeas(null);
    };
    s.renderer.domElement.addEventListener('click', onClick);
    return () => { s.renderer.domElement.removeEventListener('click', onClick); s.scene3.remove(grp); };
  }, [measuring]); // eslint-disable-line

  // sun at the site for a chosen date and time (needs the site location) -> real shadow direction
  const [sunAt, setSunAt] = useState('');
  useEffect(() => {
    const s = st.current; if (!s.sun) return;
    const geo = site && site.geo;
    if (!sunAt || !geo || geo.lat == null) { s.sun.position.set(40, 80, 30); return; }
    const sp = sunPosition(new Date(sunAt), geo.lat, geo.lon);
    if (sp.elevation <= 0) { s.sun.intensity = 0.15; return; }
    s.sun.intensity = real ? 2.2 : 1.6;
    // azimuth is a true bearing; the 3D +X axis is the plan bearing of the pick
    const b = sp.azimuth - (geo.north_deg || 0) - ((liftPath && liftPath.pick_bearing) || 0);
    const el = (sp.elevation * Math.PI) / 180; const az = (b * Math.PI) / 180; const R = 120;
    s.sun.position.set(R * Math.cos(el) * Math.cos(az), R * Math.sin(el), R * Math.cos(el) * Math.sin(az));
  }, [sunAt, site && site.geo, liftPath, real]); // eslint-disable-line

  // export the 3D scene as GLB (for clients, method statements, other 3D tools)
  const exportGlb = async () => {
    const m = st.current.model; if (!m) return;
    try {
      const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
      const root = m.root.clone(true); root.traverse((o) => { if (o.isSprite) o.visible = false; });
      const glb = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: true });
      const url = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
      const a = document.createElement('a'); a.href = url; a.download = `${(title || 'lift').replace(/[^A-Za-z0-9_-]+/g, '_')}.glb`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) { message.error('Could not export the 3D model.'); }
  };

  // replay the real lift: the poses recorded from the crane on the day, with the alarms
  const [replayDay, setReplayDay] = useState(null);     // {poses, alarms, i}
  const loadDay = async () => {
    try {
      const r = await api.get(`/lifting/${planId}/poses`);
      const d = r.data && r.data.data;
      if (!d || !d.poses.length) { message.info('No crane movement recorded for this lift yet.'); return; }
      setTwin(false); setFree(false); setReplayDay({ ...d, i: 0, play: false });
    } catch (e) { message.error('Could not load the recorded lift.'); }
  };
  useEffect(() => {
    if (!replayDay) return;
    const m = st.current.model; const p = replayDay.poses[replayDay.i]; if (!m || !m.anim || !p) return;
    const a = m.anim; const o = p.slew_deg != null ? p.slew_deg - ((liftPath && liftPath.pick_bearing) || 0) : 0;
    const bottom = p.hook_m != null && a.hook0 != null ? (a.bottom0 || 0) + p.hook_m - (a.hook0 + (a.block || 0)) : (a.bottom0 || 0);
    applyFrame(m, { o, r: p.radius_m != null ? p.radius_m : (sc.radius_m || 10), bottom: Math.max(a.bottom0 || 0, bottom), clash: null }, liftPath);
  }, [replayDay && replayDay.i, replayDay && replayDay.poses]); // eslint-disable-line
  useEffect(() => {
    if (!replayDay || !replayDay.play) return undefined;
    const t = setInterval(() => setReplayDay((r) => (r && r.i < r.poses.length - 1 ? { ...r, i: r.i + 1 } : { ...r, play: false })), 250);
    return () => clearInterval(t);
  }, [replayDay && replayDay.play]); // eslint-disable-line

  // virtual reality: stand on site at full size in a VR headset browser (immersive-vr)
  const startVR = async () => {
    const s = st.current; const m = s.model; if (!m) return;
    let ok = false;
    try { ok = !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-vr')); } catch (e) { ok = false; }
    if (!ok) { message.info('VR needs a VR headset browser (for example on a standalone headset), Chrome on an Android phone in a phone VR viewer, or a PC browser with a connected headset. iPhone Safari does not offer VR.'); return; }
    const r = s.renderer; r.xr.enabled = true;
    let session;
    try { session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] }); }
    catch (e) { r.xr.enabled = false; message.error('The VR session could not start.'); return; }
    // stand 25 m from the crane, looking at the lift
    const old = m.root.position.clone(); m.root.position.set(-(sc.radius_m || 10) * 0.5, 0, -25);
    r.xr.setReferenceSpaceType('local-floor');
    await r.xr.setSession(session);
    session.addEventListener('end', () => { r.setAnimationLoop(null); r.xr.enabled = false; m.root.position.copy(old); });
    r.setAnimationLoop(() => r.render(s.scene3, s.camera));
  };
  const startAR = async (scaleMode) => {
    const s = st.current; const m = s.model; if (!m) return;
    if (arSupport.current === 'quicklook') {
      setArBusy(true);
      try {
        const { USDZExporter } = await import('three/examples/jsm/exporters/USDZExporter.js');
        const root = m.root.clone(true);
        root.traverse((o) => { if (o.isSprite || o.isLine || o.isLineSegments || (o.userData && o.userData.siteGround)) o.visible = false; });
        if (scaleMode === 'table') root.scale.setScalar(0.02);
        const data = await new USDZExporter().parseAsync(root);
        const url = URL.createObjectURL(new Blob([data], { type: 'model/vnd.usdz+zip' }));
        setArLink((old) => { if (old) URL.revokeObjectURL(old.url); return { url, table: scaleMode === 'table' }; });
      } catch (e) { message.error('Could not prepare the AR view on this device.'); }
      setArBusy(false);
      return;
    }
    if (arSupport.current !== 'webxr') { message.info('AR needs Chrome on an Android phone with ARCore, or Safari on an iPhone / iPad.'); return; }
    const r = s.renderer; r.xr.enabled = true;
    let session;
    // own small overlay (the whole page as overlay would cover the camera): a hint and an exit button
    const ov = document.createElement('div');
    ov.setAttribute('style', 'position:fixed;inset:0;pointer-events:none;font:15px system-ui,sans-serif;color:#fff');
    const hint = document.createElement('div');
    hint.setAttribute('style', 'position:absolute;top:16px;left:12px;right:12px;text-align:center;background:rgba(0,0,0,.55);padding:10px 12px;border-radius:10px');
    hint.textContent = scaleMode === 'table' ? 'Move the phone slowly over a table. Tap the green ring to put the 1:50 model there.'
      : 'Move the phone slowly over the ground. Tap the green ring where the crane will stand (full size).';
    const exit = document.createElement('button');
    exit.type = 'button'; exit.textContent = 'Exit AR';
    exit.setAttribute('style', 'position:absolute;bottom:28px;left:50%;transform:translateX(-50%);pointer-events:auto;padding:12px 28px;font-size:16px;border:0;border-radius:24px;background:#fff;color:#111');
    exit.addEventListener('beforexrselect', (e) => e.preventDefault());
    ov.appendChild(hint); ov.appendChild(exit);
    document.body.appendChild(ov);
    try { session = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: ov } }); }
    catch (e) { ov.remove(); r.xr.enabled = false; message.error('The AR session could not start on this device.'); return; }
    exit.addEventListener('click', () => session.end());
    const arScene = new THREE.Scene(); arScene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.4));
    const placed = m.root.clone(true); placed.visible = false;
    placed.traverse((o) => { if (o.isSprite || (o.userData && o.userData.siteGround)) o.visible = false; });
    if (scaleMode === 'table') placed.scale.setScalar(0.02);
    arScene.add(placed);
    const reticle = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    reticle.matrixAutoUpdate = false; reticle.visible = false; arScene.add(reticle);
    const cam = new THREE.PerspectiveCamera();
    await r.xr.setSession(session);
    const ref = await session.requestReferenceSpace('viewer');
    const hitSrc = await session.requestHitTestSource({ space: ref });
    session.addEventListener('select', () => {
      if (!reticle.visible) return;
      placed.position.setFromMatrixPosition(reticle.matrix); placed.visible = true;
      hint.textContent = 'Placed. Walk around it; tap another spot to move it.';
    });
    session.addEventListener('end', () => { r.setAnimationLoop(null); r.xr.enabled = false; ov.remove(); });
    r.setAnimationLoop((t, frame) => {
      if (frame) {
        const hits = frame.getHitTestResults(hitSrc);
        if (hits.length) { const pz = hits[0].getPose(r.xr.getReferenceSpace()); reticle.visible = true; reticle.matrix.fromArray(pz.transform.matrix); } else reticle.visible = false;
      }
      r.render(arScene, cam);
    });
  };

  useEffect(() => {
    const m = st.current.model; if (!m || nF || free) return;
    m.upper.rotation.y = (slew * Math.PI) / 180;
    const L_ = sc.load || {}; const r_ = sc.radius_m ?? L_.x ?? 10;
    const sl_ = ['boom', 'tower'].includes(sc.family) && sc.type !== 'pick_and_carry_crane';
    if (m.anim && m.anim.turn) m.anim.turn.rotation.y = sl_ && (L_.l || 0) > Math.max(4, r_ * 0.8) ? -Math.PI / 2 : 0;   // long load across the boom (slewing cranes)
    updateTags(m);
  }, [slew, sc, dark, nF, free, real]);
  // lift path: pose for the current frame, and the player
  useEffect(() => { const m = st.current.model; if (m && nF && !free && !twin && !replayDay) applyFrame(m, frames[Math.min(fi, nF - 1)], liftPath); }, [fi, sc, dark, slewPath, liftPath, free, real, twin, replayDay]); // eslint-disable-line
  useEffect(() => {
    if (!playing || !nF) return undefined;
    const id = setInterval(() => setFi((i) => { if (i >= nF - 1) { setPlaying(false); return i; } return i + 1; }), 70 / speed);
    return () => clearInterval(id);
  }, [playing, speed, nF]);
  useEffect(() => { if (fi > nF - 1) setFi(Math.max(0, nF - 1)); }, [nF]); // eslint-disable-line
  // record the played lift as a video for the briefing (the canvas only: labels in the 3D scene are included)
  const startRec = () => {
    const c = st.current.renderer && st.current.renderer.domElement;
    if (!c || !c.captureStream || typeof MediaRecorder === 'undefined') { message.warning('This browser cannot record video. Try Chrome or Edge on a computer.'); return; }
    const mime = ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
    let mr;
    try { mr = new MediaRecorder(c.captureStream(30), mime ? { mimeType: mime, videoBitsPerSecond: 6000000 } : undefined); } catch (e) { message.error('Recording could not start.'); return; }
    const chunks = [];
    mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.onstop = () => {
      const type = mr.mimeType || 'video/webm'; const b = new Blob(chunks, { type });
      const url = URL.createObjectURL(b); const a = document.createElement('a');
      a.href = url; a.download = `${title.replace(/\W+/g, '_')}_lift.${type.includes('mp4') ? 'mp4' : 'webm'}`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000); setRec(false); recRef.current = null;
      message.success('Lift video saved to your downloads.');
    };
    recRef.current = mr; mr.start(250); setRec(true); setFree(false); setFi(0); setPlaying(true);
  };
  useEffect(() => {
    const mr = recRef.current;
    if (rec && !playing && mr && mr.state === 'recording') { const id = setTimeout(() => { if (mr.state === 'recording') mr.stop(); }, 700); return () => clearTimeout(id); }
    return undefined;
  }, [playing, rec]);
  useEffect(() => {
    const m = st.current.model; if (!m) return;
    m.zones.visible = showZones;
    m.upper.traverse((o) => { if (o.userData.zone) o.visible = showZones; });
  }, [showZones, sc, dark, real, info]);
  useEffect(() => { const m = st.current.model; if (m && m.people) m.people.forEach((o) => { o.visible = showPeople; }); }, [showPeople, sc, dark, real, info]);
  useEffect(() => { const m = st.current.model; if (m) m.root.traverse((o) => { if (o.userData.wind) o.visible = showWind; }); }, [showWind, sc, dark, real, info]);
  useEffect(() => { if (st.current.controls) st.current.controls.autoRotate = spin; }, [spin]);

  // rotate the camera around the target: dTheta left/right, dPhi up/down (degrees)
  const orbit = (dTheta, dPhi) => {
    const s = st.current; if (!s.camera) return;
    const off = s.camera.position.clone().sub(s.controls.target);
    const sp = new THREE.Spherical().setFromVector3(off);
    sp.theta += (dTheta * Math.PI) / 180;
    sp.phi = Math.min(Math.PI - 0.001, Math.max(0.001, sp.phi + (dPhi * Math.PI) / 180));
    off.setFromSpherical(sp);
    s.camera.position.copy(s.controls.target.clone().add(off)); s.controls.update();
  };
  const onKey = (e) => {
    if (opRef.current.free) { onOperateKey(e); return; }          // operating: the keys drive the crane
    const m = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
    if (m) { e.preventDefault(); orbit(...m); }
  };
  useEffect(() => {
    const m = st.current.model; if (!m) return;
    m.labels.visible = showLabels;
    m.upper.traverse((o) => { if (o.isSprite) o.visible = showLabels && !(o.userData.zone && !showZones); });
  }, [showLabels, showZones, sc, dark, real, info]);

  // ---- free control
  const L0 = (sc && sc.load) || {};
  const r0 = sc ? (sc.radius_m ?? L0.x ?? 10) : 10;
  const longLoad = !!sc && ['boom', 'tower'].includes(sc.family) && sc.type !== 'pick_and_carry_crane' && (L0.l || 0) > Math.max(4, r0 * 0.8);           // long loads hang across the boom, not through the crane
  const turnDef = longLoad ? 90 : 0;
  const anim = () => (st.current.model && st.current.model.anim) || {};
  const canRadius = () => !!(anim().boom || anim().trolley);
  const rMax = () => { const a = anim(); if (a.maxR) return Math.max(r0, a.maxR); if (a.boom) return Math.max(r0, a.boom.base[0] + a.boom.L * 0.97); return Math.max(r0 * 1.6, (sc && sc.tip ? sc.tip[0] : r0) * 1.05); };
  const hMax = () => { const a = anim(); return Math.max(1, (a.tipY != null && a.hook0 != null ? a.tipY - a.hook0 - (a.block || 0) - 1 : 15)); };
  const slingCount = (anim().slings || []).length;
  // clash checks for a pose: boom, hoist rope and load against power lines, obstacles and other cranes
  const clashAt = (p) => {
    if (!free || !liftPath) return { stops: [], warns: [] };
    const a = anim(); const rr = p.r;
    let tipX = rr; let tipY = a.tipY; let base = null;
    if (a.boom) {
      const { base: b, L } = a.boom;
      const th = Math.acos(Math.max(-1, Math.min(0.999, (rr - b[0]) / L)));
      tipX = b[0] + L * Math.cos(th); tipY = b[1] + L * Math.sin(th); base = b;
    }
    if (tipY == null) return { stops: [], warns: [] };
    const hookY = (a.hook0 != null ? a.hook0 : tipY - 3) + p.h;
    const carrying = p.onHook || p.extras;
    const lb = carrying ? (a.bottom0 || 0) + p.h : hookY - 0.6;
    const lt = carrying ? lb + (L0.h || 1) : hookY;
    const rad = carrying ? Math.hypot(L0.l || 1, L0.w || 1) / 2 : 0.3;
    return liveClash({ path: liftPath, slewDeg: p.slew, r: rr, tipX, tipY, boomBase: base, hookY, loadBottom: lb, loadTop: lt, loadRad: rad });
  };
  const pose = { slew, r: mr ?? r0, h: mh, onHook, extras: extras.length > 0 };
  const clash = clashAt(pose);
  const tl = live && live.tandem_live;
  const shareNow = share != null ? share : tl ? Math.round((tl.share1 || 0.5) * 100) : 50;
  const ts = free && tl ? tandemState(tl, shareNow, extras.reduce((t, x) => t + (x.t || 0), 0), onHook) : null;
  const ls = liveState({ live: live && live.live_chart, chart: live && live.chart, planCap: sc && sc.capacity_t, radius: mr ?? r0, slew,
    loadT: live ? live.load_t : (L0.weight_t || 0), hookT: live ? live.hook_t : 0, riggingT: live ? live.rigging_t : 0,
    onHook, extras, parts, slingCount, extraStops: ts ? ts.stops : [], clashStops: clash.stops, warns: clash.warns });
  // the rated capacity limiter: the load does not leave the ground when the lift is not allowed
  const blocked = free && (onHook || extras.length) && ls.capStops.length > 0;
  const mhEff = blocked ? 0 : mh;
  // anti-collision: with "Stop at limits" on, a move that makes a clash worse is refused (moving away is always allowed)
  const tryPose = (patch) => {
    const cur = poseRef.current.pose || pose; const nx = { ...cur, ...patch };
    if (poseRef.current.stopAtLimit && !poseRef.current.replaying) {
      const c1 = clashAt(nx).stops;
      if (c1.length > clashAt(cur).stops.length) { message.warning({ content: c1[0], key: 'l3d-stop' }); return; }
    }
    poseRef.current.pose = nx;
    if (patch.slew != null) setSlew(patch.slew);
    if (patch.r != null) setMr(patch.r);
    if (patch.h != null) setMh(patch.h);
  };
  poseRef.current = { pose, stopAtLimit, replaying, ls, mt: mt ?? turnDef, onHook, extras, mhEff };
  const gSlew = (v) => tryPose({ slew: v }); const gMr = (v) => tryPose({ r: v }); const gMh = (v) => tryPose({ h: v });
  opRef.current = { free, slew, mr: mr ?? r0, mh, setSlew: gSlew, setMr: gMr, setMh: gMh, setMt, mt: mt ?? turnDef, rMax, hMax, canRadius, setSel, tryPose, clashAt };
  useEffect(() => {
    if (!free) return;
    const m = st.current.model; if (!m || !m.anim) return;
    applyFrame(m, { o: -slew, r: mr ?? r0, bottom: (m.anim.bottom0 || 0) + mhEff, clash: ls.clash },
      { orientation: 'tagline', load_angle_deg: mt ?? turnDef });
  }, [free, slew, mr, mhEff, mt, sc, dark, slewPath, liftPath, real, ls.clash]); // eslint-disable-line

  // operate mode: rigging parts taken off / defective / selected, loads added, main load set down
  useEffect(() => {
    const m = st.current.model; const a = m && m.anim; if (!a || !a.rigInner) return;
    const tint = (o, hex) => o.traverse((x) => {
      const mats = x.material ? (Array.isArray(x.material) ? x.material : [x.material]) : [];
      mats.forEach((mm) => {
        if (mm.userData.c0 === undefined) mm.userData.c0 = mm.color ? mm.color.getHex() : null;
        if (mm.emissive) { mm.emissive.setHex(hex == null ? 0x000000 : hex); mm.emissiveIntensity = hex == null ? 0 : 0.8; }
        else if (mm.color && mm.userData.c0 != null) mm.color.setHex(hex == null ? mm.userData.c0 : hex);
      });
    });
    const look = (o, key) => {
      if (!o) return;
      const p = parts[key] || {};
      o.visible = !(free && p.removed);
      tint(o, !free ? null : sel && partKey(sel) === key ? 0x06b6d4 : p.status === 'defect' ? 0xdc2626 : p.status === 'fixed' ? 0x2563eb : null);
    };
    (a.slings || []).forEach((o, i) => look(o, `sling:${i}`));
    look(a.spreader, 'spreader');
    if (a.hookObj) tint(a.hookObj, free && sel && sel.kind === 'hook' ? 0x06b6d4 : (free && (parts.hook || {}).status === 'defect') ? 0xdc2626 : null);
    // extra loads hang beside the main load
    const s = st.current;
    (s.extraMeshes || []).forEach((o) => { if (o.parent) o.parent.remove(o); });
    s.extraMeshes = [];
    if (free) {
      let z = (L0.w || 1.5) / 2 + 0.3;
      extras.forEach((x, k) => {
        const w = Math.max(0.2, x.w || 1); z += w / 2;
        const o = tagPart(box(x.l || 1.5, x.h || 1, w, 0x93c5fd, a.lx0, (a.bottom0 || 0) + (x.h || 1) / 2, z), 'extra', k);
        a.rigInner.add(o); s.extraMeshes.push(o); z += w / 2 + 0.25;
      });
    }
    // main load set down: it stays where it was put, the hook rises without it
    if (s.setDown) { if (s.setDown.parent) s.setDown.parent.remove(s.setDown); s.setDown = null; }
    (a.loadObjs || []).forEach((o) => { if (o.userData.vis0 === undefined) o.userData.vis0 = o.visible; o.visible = free && !onHook ? false : o.userData.vis0; });
    if (free && !onHook && a.load) {
      const g = new THREE.Group();
      (a.loadObjs || []).filter((o) => o.userData.vis0).forEach((o) => {
        const c = o.clone(); c.visible = true; c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); g.add(c);
      });
      const wp = new THREE.Vector3(); a.load.getWorldPosition(wp);
      const q = new THREE.Quaternion(); a.load.getWorldQuaternion(q);
      g.position.set(wp.x, (L0.h || 1) / 2, wp.z); g.quaternion.copy(q);
      m.root.add(g); s.setDown = g;
    }
  }, [free, parts, sel, extras, onHook, sc, dark, slewPath, liftPath, real]); // eslint-disable-line

  // operate mode: drag the hook / load to slew and move the boom, scroll over it to hoist, click a part to inspect it
  useEffect(() => {
    const s = st.current; const el = s.renderer && s.renderer.domElement; if (!el) return undefined;
    const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
    const hitAt = (ev) => {
      const m = s.model; if (!m) return null;
      const r = el.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, s.camera);
      const hits = ray.intersectObjects(m.root.children, true);
      for (const h of hits) { let v = true; for (let p = h.object; p; p = p.parent) if (p.visible === false) { v = false; break; } if (v && h.object.userData.part) return h; }
      return null;
    };
    s.hitAt = hitAt;
    let down = null;
    const onDown = (ev) => {
      const o = opRef.current; if (!o.free) return;
      const h = hitAt(ev); if (!h) return;
      const part = h.object.userData.part;
      down = { x: ev.clientX, y: ev.clientY, part, drag: ['hook', 'load', 'extra', 'sling', 'spreader'].includes(part.kind), moved: false, planeY: h.point.y };
      if (down.drag) { s.controls.enabled = false; try { el.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ } }
    };
    const onMove = (ev) => {
      if (!down || !down.drag) return;
      if (Math.abs(ev.clientX - down.x) + Math.abs(ev.clientY - down.y) > 3) down.moved = true;
      if (!down.moved) return;
      const o = opRef.current; const m = s.model; if (!m) return;
      const r = el.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, s.camera);
      const pt = new THREE.Vector3();
      if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -down.planeY), pt)) return;
      const c = new THREE.Vector3(); m.upper.getWorldPosition(c);
      const dx = pt.x - c.x; const dz = pt.z - c.z;
      const ang = Math.round((Math.atan2(-dz, dx) * 180) / Math.PI);
      o.setSlew(Math.max(-180, Math.min(180, ang)));
      if (o.canRadius()) o.setMr(Math.max(2, Math.min(o.rMax(), Math.round(Math.hypot(dx, dz) * 10) / 10)));
    };
    const onUp = (ev) => {
      if (!down) return;
      if (!down.moved) opRef.current.setSel(down.part);
      s.controls.enabled = true;
      try { el.releasePointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      down = null;
    };
    const onWheel = (ev) => {
      const o = opRef.current; if (!o.free) return;
      const h = hitAt(ev); if (!h || !['hook', 'load', 'extra', 'sling', 'spreader'].includes(h.object.userData.part.kind)) return;
      ev.preventDefault(); ev.stopImmediatePropagation();
      o.setMh(Math.max(0, Math.min(o.hMax(), Math.round((o.mh - ev.deltaY * 0.01) * 4) / 4)));
    };
    el.addEventListener('pointerdown', onDown, true); el.addEventListener('pointermove', onMove); el.addEventListener('pointerup', onUp);
    el.addEventListener('wheel', onWheel, { passive: false, capture: true });
    return () => {
      el.removeEventListener('pointerdown', onDown, true); el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerup', onUp);
      el.removeEventListener('wheel', onWheel, { capture: true });
    };
  }, [sc, title]); // eslint-disable-line
  // ---- saved rigging checks and practice runs (company accounts, saved plans)
  const loadSessions = () => api.get(`/lifting/${planId}/sessions`).then((r) => setSessions((r.data && r.data.data) || [])).catch(() => {});
  useEffect(() => {
    if (!free || !planId) return;
    let gone = false;
    api.get(`/lifting/${planId}/rig-checks`).then((r) => {
      if (gone) return;
      const d = (r.data && r.data.data) || {};
      setRigMeta({ accessories: d.accessories || [], can_take_out: !!d.can_take_out, canSave: true });
      const seed = {};
      Object.entries(d.latest || {}).forEach(([k, c]) => {
        seed[k] = { status: c.status, note: c.note, equipment_id: c.equipment_id, out_of_service: c.out_of_service, at: c.at, by: c.by };
      });
      setParts((ps) => { const o = { ...seed }; Object.entries(ps).forEach(([k, v]) => { o[k] = { ...(o[k] || {}), removed: v.removed }; }); return o; });
      loadSessions();
    }).catch(() => { if (!gone) setRigMeta({ accessories: [], can_take_out: false, canSave: false }); });
    return () => { gone = true; };
  }, [free, planId]); // eslint-disable-line
  const setPart = (k, v) => {
    setParts((ps) => ({ ...ps, [k]: { ...(ps[k] || { status: 'ok' }), ...v } }));
    if (!v.status || !planId || !rigMeta.canSave) return;
    const [kind, i] = k.split(':');
    api.post(`/lifting/${planId}/rig-checks`, { part_key: k, part_label: partLabel({ kind, i: i != null ? Number(i) : null }), status: v.status,
      note: v.note || null, equipment_id: v.equipment_id || null, out_of_service: !!v.out_of_service })
      .then((r) => { const c = (r.data && r.data.data) || {}; setParts((ps) => ({ ...ps, [k]: { ...(ps[k] || {}), at: c.at, by: c.by } })); })
      .catch((e) => message.error((e.response && e.response.data && e.response.data.error) || 'Could not save the check.'));
  };
  const snapFrame = (t) => {
    const p = poseRef.current; const q = p.pose || {}; const l = p.ls || {};
    return { t: Math.round(t * 100) / 100, slew: q.slew, r: q.r, h: p.mhEff, turn: p.mt, hook: p.onHook ? 1 : 0,
      extras: (p.extras || []).map((x) => ({ name: x.name, t: x.t })), st: l.st || null, stops: (l.stops || []).slice(0, 5), warn: (l.warns || []).slice(0, 5),
      util: l.util != null ? Math.round(l.util * 10) / 10 : null };
  };
  const recStart = () => {
    const R = pracRef.current; R.frames = []; R.t0 = Date.now(); R.last = null;
    R.frames.push(snapFrame(0)); setRecOn(true); setRecSec(0);
    R.timer = setInterval(() => {
      const t = (Date.now() - R.t0) / 1000; const f = snapFrame(t);
      const key = JSON.stringify({ ...f, t: 0 });
      if (key !== R.last || t - R.frames[R.frames.length - 1].t >= 2) { R.frames.push(f); R.last = key; }
      setRecSec(Math.round(t));
      if (R.frames.length >= 2990) recStop(); // eslint-disable-line no-use-before-define
    }, 200);
  };
  const recCancel = () => { const R = pracRef.current; clearInterval(R.timer); R.timer = null; setRecOn(false); };
  const recStop = () => {
    const R = pracRef.current; clearInterval(R.timer); R.timer = null; setRecOn(false);
    const fr = R.frames.slice(); const t = (Date.now() - R.t0) / 1000;
    if (fr.length < 2 || t - fr[fr.length - 1].t > 0.1) fr.push(snapFrame(t));
    api.post(`/lifting/${planId}/sessions`, { frames: fr })
      .then(() => { message.success('Practice run saved. Open it from the list to replay it in a briefing.'); loadSessions(); })
      .catch((e) => message.error((e.response && e.response.data && e.response.data.error) || 'Could not save the practice run.'));
  };
  const stopReplay = () => { playRef.current.forEach(clearTimeout); playRef.current = []; setReplaying(null); };
  const replay = (x) => {
    stopReplay();
    api.get(`/lifting/${planId}/sessions/${x.id}`).then((r) => {
      const fr = ((r.data && r.data.data) || {}).frames || []; if (!fr.length) return;
      setReplaying(x.title); const t0 = fr[0].t;
      fr.forEach((f, k) => {
        playRef.current.push(setTimeout(() => {
          if (f.slew != null) setSlew(f.slew); if (f.r != null) setMr(f.r); if (f.h != null) setMh(f.h); if (f.turn != null) setMt(f.turn);
          setOnHook(!!f.hook); setExtras((f.extras || []).map((e, j) => ({ id: `r${j}`, name: e.name, t: e.t })));
          if (k === fr.length - 1) setTimeout(() => setReplaying(null), 600);
        }, (f.t - t0) * 1000));
      });
    }).catch(() => message.error('Could not open the practice run.'));
  };
  const removeSession = (x) => api.delete(`/lifting/${planId}/sessions/${x.id}`).then(loadSessions)
    .catch((e) => message.error((e.response && e.response.data && e.response.data.error) || 'Could not delete it.'));
  useEffect(() => () => { clearInterval(pracRef.current.timer); playRef.current.forEach(clearTimeout); }, []);
  useEffect(() => { if (!free) { recCancel(); stopReplay(); } }, [free]); // eslint-disable-line

  // test hook (only with localStorage l3d:test = 1): screen position of parts and the live state, for the browser checks
  useEffect(() => {
    let on = false; try { on = localStorage.getItem('l3d:test') === '1'; } catch (e) { /* ignore */ }
    if (!on) return undefined;
    window.__l3d = {
      set: (patch) => opRef.current.tryPose(patch),
      pick: (x, y) => { const h = st.current.hitAt && st.current.hitAt({ clientX: x, clientY: y }); return h ? h.object.userData.part : null; },
      clash: (patch) => opRef.current.clashAt({ ...(poseRef.current.pose || {}), ...patch }),
      at: (kind, i = null) => {
        const s2 = st.current; const m = s2.model; if (!m) return null;
        let obj = null;
        m.root.traverse((o) => { if (!obj && o.userData.part && o.userData.part.kind === kind && (i == null || o.userData.part.i === i) && o.visible) obj = o; });
        if (!obj) return null;
        let best = null; let vol = -1;                      // aim at the biggest solid piece, not the middle of the group
        obj.traverse((o) => { if (!o.isMesh || !o.visible) return; const b = new THREE.Box3().setFromObject(o); const v = b.getSize(new THREE.Vector3()); const q = v.x * v.y * v.z; if (q > vol) { vol = q; best = b; } });
        const c = (best || new THREE.Box3().setFromObject(obj)).getCenter(new THREE.Vector3()).project(s2.camera);
        const rc = s2.renderer.domElement.getBoundingClientRect();
        return { x: rc.left + ((c.x + 1) / 2) * rc.width, y: rc.top + ((1 - c.y) / 2) * rc.height };
      },
      state: () => { const p = poseRef.current; return { ...(p.pose || {}), mh: p.mhEff, sel: opRef.current.sel || null, ls: p.ls, parts: opRef.current.parts }; },
    };
    return () => { delete window.__l3d; };
  }, []);
  opRef.current.sel = sel; opRef.current.parts = parts;

  const onOperateKey = (ev) => {
    const o = opRef.current; if (!o.free) return;
    const k = ev.key; let used = true;
    if (k === 'ArrowLeft') o.setSlew(Math.max(-180, o.slew - 2));
    else if (k === 'ArrowRight') o.setSlew(Math.min(180, o.slew + 2));
    else if (k === 'ArrowUp' && o.canRadius()) o.setMr(Math.min(o.rMax(), Math.round((o.mr + 0.5) * 10) / 10));
    else if (k === 'ArrowDown' && o.canRadius()) o.setMr(Math.max(2, Math.round((o.mr - 0.5) * 10) / 10));
    else if (k === 'w' || k === 'W') o.setMh(Math.min(o.hMax(), o.mh + 0.25));
    else if (k === 's' || k === 'S') o.setMh(Math.max(0, o.mh - 0.25));
    else if (k === 'q' || k === 'Q') o.setMt(Math.max(-180, o.mt - 5));
    else if (k === 'e' || k === 'E') o.setMt(Math.min(180, o.mt + 5));
    else used = false;
    if (used) ev.preventDefault();
  };
  useEffect(() => {                                              // fade everything except the hook, rigging and load
    const m = st.current.model; if (!m) return;
    const rig = m.anim && m.anim.rig;
    const inRig = (o) => { for (let p = o; p; p = p.parent) if (p === rig) return true; return false; };
    m.root.traverse((o) => {
      if (!o.material || o.isSprite || inRig(o)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((mt_) => {
        if (mt_.userData.op0 === undefined) mt_.userData.op0 = { t: mt_.transparent, o: mt_.opacity };
        mt_.transparent = fade ? true : mt_.userData.op0.t; mt_.opacity = fade ? Math.min(0.15, mt_.userData.op0.o) : mt_.userData.op0.o; mt_.needsUpdate = true;
      });
    });
  }, [fade, sc, dark, slewPath, liftPath, real]);
  const focusLoad = () => {
    const s = st.current; const ld = anim().load; if (!s.camera || !ld) return;
    const p = new THREE.Vector3(); ld.getWorldPosition(p);
    const size = Math.max(L0.l || 2, L0.h || 1, L0.w || 1.5);
    const off = s.camera.position.clone().sub(s.controls.target).normalize().multiplyScalar(size * 2.4 + 4);
    s.controls.target.copy(p); s.camera.position.copy(p.clone().add(off)); s.controls.update(); setSpin(false);
  };
  const startFree = (on) => {
    setFree(on); setPlaying(false);
    if (on) { setMr(r0); setMh(0); setMt(turnDef); setSel(null); }
  };

  function frame(v) {
    const s = st.current; if (!s.camera || !sc) return;
    const hgt = Math.max((sc.tip || [0, 10])[1], 8);
    const reach = Math.max(sc.radius_m || 10, 10);
    let target = new THREE.Vector3(reach * 0.4, hgt * 0.4, 0);
    let dist = Math.max(reach, hgt) * 2.1 + 10;
    if (v === 'close') {                                       // close-up of the machine itself
      const cv = sc.values || {};
      if (sc.family === 'tower') { const H = cv.tower_height_m || 20; target = new THREE.Vector3(2, H, 0); dist = 22; } else if (sc.family === 'overhead') {
        const sp = cv.span_m || 16; target = new THREE.Vector3(sp / 2, (cv.runway_height_m || 8) * 0.6, 0); dist = sp * 1.3;
      } else if (['offshore_crane', 'port_crane'].includes(sc.type)) { target = new THREE.Vector3(0, (sc.boom_base || [0, 7])[1] * 0.7, 0); dist = 30; } else if (sc.type === 'floating_crane') { target = new THREE.Vector3(0, 4, 0); dist = 34; } else {
        const by = (sc.boom_base || [0, 2])[1]; target = new THREE.Vector3(0, Math.max(1.2, by * 0.7), 0); dist = ['spider_crane', 'forklift'].includes(sc.type) || sc.family === 'forklift' ? 9 : 18;
      }
    }
    const m3 = s.model && s.model.anim;
    if ((v === 'hook' || v === 'head') && m3) {               // close look at the hook, rigging and load, or at the boom head
      const a = new THREE.Vector3(); const b = new THREE.Vector3();
      if (m3.load) m3.load.getWorldPosition(a);
      if (m3.hookObj) { m3.hookObj.updateWorldMatrix(true, true); new THREE.Box3().setFromObject(m3.hookObj).getCenter(b); } else b.copy(a);
      if (v === 'hook') { target = a.clone().add(b).multiplyScalar(0.5); dist = Math.max(6, a.distanceTo(b) * 2.2 + 4); } else if (m3.boom) {
        const { pivot, base, L, a0 } = m3.boom; const ang = a0 + pivot.rotation.z;
        target = s.model.upper.localToWorld(new THREE.Vector3(base[0] + L * Math.cos(ang), base[1] + L * Math.sin(ang), 0)); dist = 9;
      } else { target = b.clone().setY((sc.tip || [0, b.y])[1]); dist = 9; }
      setShowLabels(false);
    } else if (v === 'iso' || v === 'side') {
      setShowLabels(true);
    }
    const d = new THREE.Vector3(...VIEWS[v]).normalize().multiplyScalar(dist);
    s.camera.position.copy(target.clone().add(d)); s.controls.target.copy(target); s.controls.update();
    setView(v);
  }

  const snapshot = () => {
    const s = st.current; if (!s.renderer) return;
    s.renderer.render(s.scene3, s.camera);
    s.renderer.domElement.toBlob((b) => {
      if (!b) return;
      const url = URL.createObjectURL(b); const a = document.createElement('a');
      a.href = url; a.download = `${title.replace(/\W+/g, '_')}_3D.png`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    });
  };

  if (!sc) return <p className="lp-muted">Enter the load, radius and rigging to build the 3D model.</p>;
  const slewable = ['boom', 'tower'].includes(sc.family) && sc.type !== 'pick_and_carry_crane';
  return (
    <div className="l3d">
      <div className="rd-bar">
        <Segmented size="small" value={view} onChange={frame}
          options={[{ value: 'iso', label: '3D' }, { value: 'close', label: 'Close-up' }, { value: 'hook', label: 'Hook & load' }, { value: 'head', label: 'Boom head' }, { value: 'side', label: 'Side' }, { value: 'back', label: 'Other side' }, { value: 'front', label: 'Front' },
            { value: 'rear', label: 'Rear' }, { value: 'top', label: 'Top' }, { value: 'under', label: 'Below' }]} />
        <span className="l3d-orbit" role="group" aria-label="Rotate the view">
          <Tooltip title="Rotate left (←)"><Button size="small" icon={<ArrowLeftOutlined />} aria-label="Rotate left" onClick={() => orbit(-15, 0)} /></Tooltip>
          <Tooltip title="Rotate right (→)"><Button size="small" icon={<ArrowRightOutlined />} aria-label="Rotate right" onClick={() => orbit(15, 0)} /></Tooltip>
          <Tooltip title="Look from higher (↑)"><Button size="small" icon={<ArrowUpOutlined />} aria-label="Look from higher" onClick={() => orbit(0, -10)} /></Tooltip>
          <Tooltip title="Look from lower (↓)"><Button size="small" icon={<ArrowDownOutlined />} aria-label="Look from lower" onClick={() => orbit(0, 10)} /></Tooltip>
          <Tooltip title="Turn slowly all the way round"><Button size="small" type={spin ? 'primary' : 'default'} icon={<SyncOutlined spin={spin} />} aria-label="Auto rotate" aria-pressed={spin} onClick={() => setSpin(!spin)} /></Tooltip>
        </span>
        {slewable && (!nF || free) && (
          <span className="l3d-slew"><span>Slew</span>
            <Slider min={-180} max={180} value={slew} onChange={setSlew} tooltip={{ formatter: (x) => `${x}°` }} aria-label="Slew angle" />
          </span>
        )}
        <Segmented size="small" value={look} onChange={setLook} aria-label="Model look"
          options={[{ value: 'real', label: 'Real look' }, { value: 'diagram', label: 'Diagram' }]} />
        <span className="rd-tog"><Switch size="small" checked={free} onChange={startFree} aria-label="Operate the crane and the load" /> Operate the crane</span>
        <span className="rd-tog"><Switch size="small" checked={showZones} onChange={setShowZones} /> Zones</span>
        <span className="rd-tog"><Switch size="small" checked={showLabels} onChange={setShowLabels} /> Labels</span>
        {real && <span className="rd-tog"><Switch size="small" checked={showPeople} onChange={setShowPeople} aria-label="Show people and tag lines" /> People</span>}
        {real && info && info.wind && info.wind.forecast_ms ? <span className="rd-tog"><Switch size="small" checked={showWind} onChange={setShowWind} aria-label="Show wind on the load" /> Wind</span> : null}
        <span className="rd-tog"><Switch size="small" checked={dark} onChange={setDark} /> Dark</span>
        {site && <span className="rd-tog"><Switch size="small" checked={showSite} onChange={setShowSite} aria-label="Show the real site" /> Site</span>}
        {planId && <span className="rd-tog"><Tooltip title="The 3D crane follows the slew, radius and hook height sent by the crane's computer on the lift day."><Switch size="small" checked={twin} onChange={(v) => { setTwin(v); if (v) setFree(false); }} aria-label="Live twin" /> Live twin</Tooltip></span>}
        <Button size="small" loading={arBusy} onClick={() => startAR('real')} aria-label="View on site in AR">AR on site</Button>
        <Button size="small" loading={arBusy} onClick={() => startAR('table')} aria-label="View on a table in AR">AR on a table</Button>
        <Button size="small" onClick={startVR} aria-label="View in VR">VR</Button>
        <Modal open={!!arLink} onCancel={() => setArLink(null)} footer={null} title="View in AR" width={360}>
          {arLink && (
            <div style={{ textAlign: 'center' }}>
              <p>{arLink.table ? 'The 1:50 model is ready. Tap below, then point the camera at a table.' : 'The full-size model is ready. Tap below, then point the camera at the ground where the crane will stand.'}</p>
              <a rel="ar" href={arLink.url} data-testid="ar-quicklook" style={{ display: 'inline-block', padding: '10px 22px', background: '#1677ff', color: '#fff', borderRadius: 20 }}>
                <img alt="" width="1" height="1" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />Open in AR
              </a>
            </div>
          )}
        </Modal>
        {site && site.models && site.models.length > 0 && site.onModelMove && <span className="rd-tog"><Tooltip title="Drag a model; R = turn, Tab = next model."><Switch size="small" checked={moveModels} onChange={setMoveModels} aria-label="Move models" /> Move models</Tooltip></span>}
        <span className="rd-tog"><Switch size="small" checked={measuring} onChange={(v) => { setMeasuring(v); setMeas(null); }} aria-label="Measure" /> Measure</span>
        {meas && <Tag color="orange" data-testid="l3d-meas">{meas.d3} m (across {meas.dh}, up {meas.dv})</Tag>}
        {site && site.geo && site.geo.lat != null && <span className="rd-tog"><Tooltip title="Sun and shadows at the site for this date and time (site local time from your device clock)."><input type="datetime-local" value={sunAt} onChange={(e) => setSunAt(e.target.value)} aria-label="Sun date and time" style={{ fontSize: 12, border: '1px solid #d0d7de', borderRadius: 4, padding: '1px 4px' }} /></Tooltip></span>}
        <Button size="small" onClick={exportGlb} aria-label="Export the 3D model as GLB">GLB</Button>
        {planId && <Button size="small" onClick={loadDay} aria-label="Replay the real lift">Replay the lift day</Button>}
        {replayDay && (
          <div className="l3d-player" role="group" aria-label="Real lift replay" data-testid="l3d-dayreplay" style={{ width: '100%' }}>
            <Button size="small" type="primary" onClick={() => setReplayDay({ ...replayDay, play: !replayDay.play, i: replayDay.i >= replayDay.poses.length - 1 ? 0 : replayDay.i })}>{replayDay.play ? 'Pause' : 'Play the real lift'}</Button>
            <Slider style={{ flex: 1, minWidth: 200, margin: '0 12px', display: 'inline-block', width: '50%' }} min={0} max={replayDay.poses.length - 1} value={replayDay.i} onChange={(i) => setReplayDay({ ...replayDay, i, play: false })} aria-label="Replay time" />
            <span style={{ fontSize: 12 }}>{new Date(replayDay.poses[replayDay.i].at).toLocaleTimeString()} · slew {Math.round(replayDay.poses[replayDay.i].slew_deg ?? 0)}° · radius {replayDay.poses[replayDay.i].radius_m ?? '-'} m · hook {replayDay.poses[replayDay.i].hook_m ?? '-'} m</span>
            {replayDay.alarms.length > 0 && <span style={{ color: '#b91c1c', fontSize: 12, marginLeft: 8 }}>{replayDay.alarms.length} alarm(s) on the day: {replayDay.alarms[0].text}</span>}
            <Button size="small" type="link" onClick={() => setReplayDay(null)}>Close</Button>
          </div>
        )}
        {twin && twinPose && twinPose.alarm && <Tag color="red" data-testid="l3d-twin-alarm">STOP: {twinPose.alarm}</Tag>}
        {twin && <Tag color={twinPose && twinPose.live ? 'green' : 'orange'} data-testid="l3d-twin">{twinPose ? (twinPose.live ? `Live: slew ${Math.round(twinPose.slew_deg ?? 0)}°, radius ${twinPose.radius_m ?? '-'} m, hook ${twinPose.hook_m ?? '-'} m` : `Last pose ${twinPose.age_seconds}s ago`) : 'Waiting for the crane'}</Tag>}
        {site && site.attribution && showSite && <span className="lp-muted" style={{ fontSize: 11 }}>{site.attribution}</span>}
        {siteNote && <span style={{ color: '#b45309', fontSize: 12 }}>{siteNote}</span>}
        <span className="ld-sp" />
        <Tooltip title="Reset view"><Button size="small" icon={<ReloadOutlined />} aria-label="Reset view" onClick={() => { setSlew(0); setSpin(false); frame('iso'); }} /></Tooltip>
        <Button size="small" icon={<CameraOutlined />} onClick={snapshot}>PNG</Button>
      </div>
      {free && (
        <div className="l3d-free" role="group" aria-label="Move the load">
          <b>Load {L0.weight_t ? `${L0.weight_t} t` : ''}{L0.l ? ` · ${L0.l} x ${L0.w || '?'} x ${L0.h || '?'} m` : ''}</b>
          {canRadius() && (
            <span className="l3d-ctl"><span>Radius</span>
              <Slider min={2} max={Math.round(rMax())} step={0.5} value={mr ?? r0} onChange={gMr} tooltip={{ formatter: (x) => `${x} m` }} aria-label="Hook radius" /></span>
          )}
          <span className="l3d-ctl"><span>Hoist</span>
            <Slider min={0} max={Math.round(hMax())} step={0.25} value={mh} onChange={gMh} tooltip={{ formatter: (x) => `+${x} m` }} aria-label="Raise or lower the load" /></span>
          <span className="l3d-ctl"><span>Turn load</span>
            <Slider min={-180} max={180} value={mt ?? turnDef} onChange={setMt} tooltip={{ formatter: (x) => `${x}°` }} aria-label="Turn the load on the hook" /></span>
          <Button size="small" type="primary" onClick={focusLoad}>Focus load</Button>
          <span className="rd-tog"><Switch size="small" checked={fade} onChange={setFade} /> Fade crane</span>
          {liftPath && <span className="rd-tog"><Switch size="small" checked={stopAtLimit} onChange={setStopAtLimit} aria-label="Stop at limits" /> Stop at limits</span>}
          <Button size="small" onClick={() => { setMr(r0); setMh(0); setMt(turnDef); setSlew(0); setParts({}); setExtras([]); setOnHook(true); setSel(null); }}>Back to the plan</Button>
          <OperatePanel ls={ls} radius={mr ?? r0} mh={mhEff} slew={slew} extras={extras} setExtras={setExtras} onHook={onHook} setOnHook={setOnHook}
            sel={sel} parts={parts} setPart={setPart} accessories={rigMeta.accessories} canTakeOut={rigMeta.can_take_out}
            live={live} unsupported={!(live && live.live_chart)} sessions={sessions}
            tandem={ts ? <TandemPanel ts={ts} share={shareNow} setShare={setShare} /> : null}
            rec={{ on: recOn, seconds: recSec, replaying, canSave: !!planId && rigMeta.canSave, canDelete: true,
              why: planId ? 'Practice runs and inspection results are saved for company accounts.' : 'Save the plan first to keep practice runs.',
              start: recStart, stop: recStop, cancel: recCancel, replay, stopReplay, remove: removeSession }} />
        </div>
      )}
      {nF > 0 && !free && (() => {
        const f = frames[Math.min(fi, nF - 1)];
        const clashes = liftPath.clashes || [];
        const here = clashes.filter((c) => fi >= c.first_frame && fi <= c.last_frame);
        return (
          <div className="l3d-player" role="group" aria-label="Lift path player">
            <div className="l3d-pbar">
              <Button size="small" type="primary" icon={playing ? <PauseOutlined /> : <CaretRightOutlined />}
                onClick={() => { if (!playing && fi >= nF - 1) setFi(0); setPlaying(!playing); }}>{playing ? 'Pause' : 'Play the lift'}</Button>
              <Tooltip title="Back to the start"><Button size="small" icon={<StepBackwardOutlined />} aria-label="Back to the start" onClick={() => { setPlaying(false); setFi(0); }} /></Tooltip>
              <Slider className="l3d-time" min={0} max={nF - 1} value={Math.min(fi, nF - 1)} onChange={(x) => { setPlaying(false); setFi(x); }}
                tooltip={{ formatter: (x) => PHASE[frames[x]?.phase] || '' }} aria-label="Lift path timeline" />
              <Segmented size="small" value={speed} onChange={setSpeed} options={[{ value: 0.5, label: '½×' }, { value: 1, label: '1×' }, { value: 2, label: '2×' }]} />
              <Tooltip title="Plays the lift from the start and saves it as a video for the briefing. Pause stops the recording.">
                <Button size="small" danger={rec} disabled={rec} onClick={startRec} data-testid="l3d-rec">{rec ? 'Recording…' : 'Record the lift'}</Button>
              </Tooltip>
            </div>
            <div className={`l3d-now l3d-now-${f.clash || 'ok'}`} aria-live="polite">
              {f.clash === 'stop' ? <CloseCircleFilled /> : f.clash === 'warn' ? <WarningFilled /> : <CheckCircleFilled />}
              <b>{PHASE[f.phase]}</b>
              <span>bearing {Math.round(f.bearing)}° · radius {f.r} m · load bottom {f.bottom} m</span>
              {here.length > 0 && <span className="l3d-now-txt">{here[0].text}</span>}
            </div>
            {clashes.length > 0 ? (
              <div className="l3d-clashes">
                <span>Clashes on the path:</span>
                {clashes.map((c) => (
                  <button type="button" key={`${c.kind}${c.what}${c.first_frame}`} className={`l3d-chip l3d-chip-${c.level}`}
                    onClick={() => { setPlaying(false); setFi(c.first_frame); }} title={c.text}>
                    {c.level === 'stop' ? 'STOP' : 'Check'}: {c.what}{c.clearance_m != null ? ` (${c.clearance_m} m)` : ''}
                  </button>
                ))}
              </div>
            ) : <div className="l3d-clashes l3d-clear"><CheckCircleFilled /> No clashes found on the path with what is drawn on the plan view.</div>}
          </div>
        );
      })()}
      <div className="l3d-stage">
        <div ref={host} className="l3d-canvas" style={{ height }} tabIndex={0} onKeyDown={onKey}
          aria-label="3D view. Arrow keys rotate; drag to rotate, right-drag to pan, scroll to zoom." />
        {(() => {
          const flatTop = sc.type === 'tower_crane' && info && info.tower_top === 'flat_top';
          const ti = flatTop ? ['Flat-top tower crane', 'Trolley jib with no top section or tie bars'] : TYPE_INFO[sc.type] || [sc.type ? String(sc.type).replace(/_/g, ' ') : 'Lifting equipment', ''];
          const v = sc.values || {};
          const dims = [v.boom_m && sc.family === 'boom' ? `boom ${v.boom_m} m` : null, v.jib_m ? `jib ${v.jib_m} m` : null,
            v.tower_height_m ? `tower ${v.tower_height_m} m` : null, v.span_m ? `span ${v.span_m} m` : null,
            v.boom_angle_deg != null && sc.family === 'boom' ? `boom angle ${v.boom_angle_deg}°` : null].filter(Boolean).join(' · ');
          return (
            <div className="l3d-plate" data-testid="l3d-plate" title={`${ti[1] || ''}${typeLabel ? `\nPlan type: ${typeLabel}` : ''}\nGeneric model, not a particular make. Sizes come from this plan.`}>
              <b>{ti[0]}</b>
              {dims && <span>{dims}</span>}
              {real && <small>Generic model · sizes from this plan</small>}
            </div>
          );
        })()}
      </div>
      <p className="lp-muted l3d-help">Rotate freely all the way round and from any height, even from below: drag (one finger), or use the arrows. Right-drag or two fingers to pan, scroll or pinch to zoom.{nF ? ' Press Play the lift to run hoist, slew and lower; click a clash to jump to it.' : slewable ? ' Move the slew slider to see the area the load and counterweight sweep.' : ''}</p>
    </div>
  );
}
