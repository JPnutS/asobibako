/* やまくずし 3D（トンネル版）：砂は 小さな ブロック（V×V×V）の あつまり。
   ・下が あいている ブロックは おちる。ただし 左右（または まえうしろ）に ささえが あれば 橋に なって のこる＝トンネルの てんじょう
   ・いちばん 上の ブロックは ななめ下が あいていると すべりおちる（45°の 山に なる） */
import * as THREE from '../../common/vendor/three.module.min.js';

export const V = 0.2, NX = 64, NZ = 50, NY = 36;
const HX = NX * V / 2, HZ = NZ * V / 2, BR = 6;   // BR：てんじょうが もつ はば（かたがわ）
const CS = 16, CX = Math.ceil(NX / CS), CZ = Math.ceil(NZ / CS);

export class Sim3 {
  constructor() {
    this.g = new Uint8Array(NX * NY * NZ);
    this.act = new Uint8Array(NX * NZ); this.actList = [];
    this.chunkDirty = new Uint8Array(CX * CZ).fill(1);
    this.fx = NX >> 1; this.fz = NZ >> 1; this.flow = 0; this.budget = 0; this.parity = 0;
  }
  idx(x, y, z) { return (y * NZ + z) * NX + x; }
  at(x, y, z) { if (y < 0) return 1; if (x < 0 || z < 0 || x >= NX || z >= NZ || y >= NY) return 0; return this.g[(y * NZ + z) * NX + x]; }
  reset(size) {
    const peak = [0, 3, 4, 4.7][size] || 4, sl = 0.85, g = this.g;
    g.fill(0); let cnt = 0;
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
      const wx = (x + .5) * V - HX, wz = (z + .5) * V - HZ, top = Math.max(V, peak - sl * Math.sqrt(wx * wx + wz * wz + .04));
      for (let y = 0; y < NY && (y + .5) * V < top; y++) { g[this.idx(x, y, z)] = 1; cnt++; }
    }
    this.act.fill(0); this.actList = []; this.chunkDirty.fill(1);
    this.flagStart = this.flagBase();
    this.FALL = Math.max(0.55, this.flagStart * 0.22);
    this.V0 = cnt * V * V * V; this.flow = 0; this.budget = 0;
  }
  wake(x, z) {
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= NX || Z >= NZ) continue;
      const c = Z * NX + X; if (!this.act[c]) { this.act[c] = 1; this.actList.push(c); }
    }
  }
  /* (x,z) の ブロックが かわった：その まわりの チャンクを つくりなおす */
  touch(x, z) {
    for (let dz = -2; dz <= 2; dz += 4) for (let dx = -2; dx <= 2; dx += 4) {
      const X = Math.max(0, Math.min(NX - 1, x + dx)), Z = Math.max(0, Math.min(NZ - 1, z + dz));
      this.chunkDirty[Math.floor(Z / CS) * CX + Math.floor(X / CS)] = 1;
    }
  }
  wakeWide(x, z) { for (let dz = -BR; dz <= BR; dz += 3) for (let dx = -BR; dx <= BR; dx += 3) this.wake(x + dx, z + dz); }
  /* 下が あいている (x,y,z) が 橋で ささえられているか */
  bridged(x, y, z) {
    const side = (dx, dz) => { for (let i = 1; i <= BR; i++) { const X = x + dx * i, Z = z + dz * i; if (!this.at(X, y, Z)) return false; if (this.at(X, y - 1, Z)) return true; } return false; };
    return (side(1, 0) && side(-1, 0)) || (side(0, 1) && side(0, -1)) || (side(1, 1) && side(-1, -1)) || (side(1, -1) && side(-1, 1));
  }
  settle() {
    const list = this.actList; this.actList = []; let moved = 0;
    const g = this.g, P = (this.parity = (this.parity + 1) & 3);
    const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    for (const c of list) this.act[c] = 0;
    for (const c of list) {
      const x = c % NX, z = (c / NX) | 0; let ch = false;
      for (let y = 1; y < NY; y++) {
        const i = (y * NZ + z) * NX + x; if (!g[i]) continue;
        const b = i - NX * NZ;
        if (!g[b]) { if (!this.bridged(x, y, z)) { g[i] = 0; g[b] = 1; ch = true; moved++; this.touch(x, z); } continue; }
        if (y + 1 < NY && g[i + NX * NZ]) continue;            // 上に 砂が ある ブロックは すべらない
        for (let k = 0; k < 4; k++) {
          const [dx, dz] = DIRS[(k + P) & 3], X = x + dx, Z = z + dz;
          if (X < 0 || Z < 0 || X >= NX || Z >= NZ) continue;
          if (!this.at(X, y, Z) && !this.at(X, y - 1, Z)) { g[i] = 0; g[this.idx(X, y - 1, Z)] = 1; ch = true; moved++; this.wake(X, Z); this.touch(x, z); break; }
        }
      }
      if (ch) this.wakeWide(x, z);
    }
    this.flow += moved * .02;
    return moved;
  }
  top(x, z) { x = Math.max(0, Math.min(NX - 1, x)); z = Math.max(0, Math.min(NZ - 1, z)); for (let y = NY - 1; y >= 0; y--) if (this.g[this.idx(x, y, z)]) return (y + 1) * V; return 0; }
  cell(wx, wz) { return [Math.max(0, Math.min(NX - 1, Math.floor((wx + HX) / V))), Math.max(0, Math.min(NZ - 1, Math.floor((wz + HZ) / V)))]; }
  H(wx, wz) { const [x, z] = this.cell(wx, wz); return this.top(x, z); }
  /* w：{x,y,z} を 中心に まるく ほる */
  dig(w, dt) {
    this.budget = Math.min(this.budget + 3.2 * dt, .5);
    if (this.budget <= 0) return 0;
    const R = .55, cx = w.x, cy = w.y, cz = w.z, k = Math.ceil(R / V) + 1, g = this.g;
    const ix = Math.floor((cx + HX) / V), iy = Math.floor(cy / V), iz = Math.floor((cz + HZ) / V);
    let n = 0;
    for (let y = Math.max(0, iy - k); y <= Math.min(NY - 1, iy + k); y++) for (let z = Math.max(0, iz - k); z <= Math.min(NZ - 1, iz + k); z++) for (let x = Math.max(0, ix - k); x <= Math.min(NX - 1, ix + k); x++) {
      const px = (x + .5) * V - HX - cx, py = (y + .5) * V - cy, pz = (z + .5) * V - HZ - cz;
      if (px * px + py * py + pz * pz > R * R) continue;
      const i = this.idx(x, y, z); if (!g[i]) continue;
      g[i] = 0; n++; this.wake(x, z); this.touch(x, z);
    }
    const vol = n * V * V * V; this.budget -= vol;
    for (let dz = -BR; dz <= BR; dz += 2) for (let dx = -BR; dx <= BR; dx += 2) this.wake(ix + dx, iz + dz);
    return vol;
  }
  flagBase() { const x = this.fx, z = this.fz; return Math.min(this.top(x, z), this.top(x - 1, z), this.top(x + 1, z), this.top(x, z - 1), this.top(x, z + 1)); }
  lean() { const x = this.fx, z = this.fz; return [this.top(x + 3, z) - this.top(x - 3, z), this.top(x, z + 3) - this.top(x, z - 3)]; }
  /* オンライン用：はしらごとに「つまっている 区間」を 文字に する */
  pack() {
    const out = [], g = this.g;
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
      const runs = []; let y = 0;
      while (y < NY) { while (y < NY && !g[this.idx(x, y, z)]) y++; if (y >= NY) break; const s = y; while (y < NY && g[this.idx(x, y, z)]) y++; runs.push(s, y - s); }
      out.push(48 + runs.length / 2); for (const r of runs) out.push(48 + r);
    }
    let s = ''; for (let i = 0; i < out.length; i += 8000) s += String.fromCharCode.apply(null, out.slice(i, i + 8000)); return s;
  }
  unpack(s) {
    const g = this.g; g.fill(0); let p = 0;
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
      const n = s.charCodeAt(p++) - 48;
      for (let r = 0; r < n; r++) { const st = s.charCodeAt(p++) - 48, len = s.charCodeAt(p++) - 48; for (let y = st; y < st + len; y++) g[this.idx(x, y, z)] = 1; }
    }
    this.chunkDirty.fill(1); for (let c = 0; c < NX * NZ; c++) if (!this.act[c]) { this.act[c] = 1; this.actList.push(c); }
  }
  /* CPU：はたから とおい すそを 上から ほる */
  cpuTarget(level) {
    const cand = [], maxR = Math.hypot(HX, HZ);
    for (let z = 2; z < NZ - 2; z += 3) for (let x = 2; x < NX - 2; x += 3) {
      const v = this.top(x, z); if (v < .4) continue;
      const wx = (x + .5) * V - HX, wz = (z + .5) * V - HZ, far = Math.hypot(wx, wz) / maxR;
      if (far < .12) continue;
      const risk = level === 1 ? Math.random() : level === 2 ? far + Math.random() * .5 : far * 2 - (v / this.flagStart) * .3;
      cand.push([risk, wx, wz]);
    }
    cand.sort((a, b) => b[0] - a[0]);
    const c = cand.length ? cand[Math.min(cand.length - 1, level === 1 ? Math.floor(Math.random() * 5) : 0)] : [0, 3, 2];
    return { x: c[1], z: c[2] };
  }
}

/* なめらかな 表面（Surface Nets）を チャンクごとに つくる */
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
const CORN = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
export function buildChunk(sim, ci, cj, C_LO, C_HI) {
  const x0 = ci * CS, x1 = Math.min(NX, x0 + CS), z0 = cj * CS, z1 = Math.min(NZ, z0 + CS);
  // ぼかした こさ（3×3×3 の へいきん）で なめらかに する。こうし点 x: x0-1..x1, y: -2..NY, z: z0-1..z1
  const DW = x1 - x0 + 2, DH = NY + 3, DD = z1 - z0 + 2;
  // そのまわり 1マス ぶん ひろく とった 0/1 → x・z・y の じゅんに 3つずつ たす（ぶんけつ ぼかし）
  const RW = DW + 2, RH = DH + 2, RD = DD + 2, raw = new Float32Array(RW * RH * RD);
  for (let y = 0; y < RH; y++) for (let z = 0; z < RD; z++) for (let x = 0; x < RW; x++) raw[(y * RD + z) * RW + x] = sim.at(x0 - 2 + x, y - 3, z0 - 2 + z);
  const t1 = new Float32Array(RW * RH * RD), t2 = new Float32Array(RW * RH * RD);
  for (let i = 1; i < raw.length - 1; i++) t1[i] = raw[i - 1] + raw[i] + raw[i + 1];
  for (let i = RW; i < raw.length - RW; i++) t2[i] = t1[i - RW] + t1[i] + t1[i + RW];
  const L = RW * RD, den = new Float32Array(DW * DH * DD);
  for (let y = 0; y < DH; y++) for (let z = 0; z < DD; z++) for (let x = 0; x < DW; x++) {
    const i = ((y + 1) * RD + (z + 1)) * RW + (x + 1);
    den[(y * DD + z) * DW + x] = (t2[i - L] + t2[i] + t2[i + L]) / 27;
  }
  const dn = (x, y, z) => den[((y + 2) * DD + (z - z0 + 1)) * DW + (x - x0 + 1)];
  const W = x1 - x0 + 1, D = z1 - z0 + 1, Hh = NY + 2;          // キューブ x: x0-1..x1-1, y: -2..NY-1, z: z0-1..z1-1
  const vid = new Int32Array(W * Hh * D).fill(-1), pos = [], col = [], ind = [], dd = new Float32Array(8);
  const cube = (x, y, z) => {
    const k = ((y + 2) * D + (z - z0 + 1)) * W + (x - x0 + 1);
    if (vid[k] !== -1) return vid[k];
    for (let q = 0; q < 8; q++) dd[q] = dn(x + CORN[q][0], y + CORN[q][1], z + CORN[q][2]);
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let e = 0; e < 12; e++) {
      const a = EDGES[e][0], b = EDGES[e][1], da = dd[a], db = dd[b];
      if ((da > .5) === (db > .5)) continue;
      const t = (.5 - da) / (db - da), A = CORN[a], B = CORN[b];
      sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t; n++;
    }
    const px = (x + .5 + sx / n) * V - HX, py = (y + .5 + sy / n) * V, pz = (z + .5 + sz / n) * V - HZ;
    pos.push(px, Math.max(.02, py), pz);
    const t = Math.min(1, py / 4.5); col.push(C_LO.r + (C_HI.r - C_LO.r) * t, C_LO.g + (C_HI.g - C_LO.g) * t, C_LO.b + (C_HI.b - C_LO.b) * t);
    return (vid[k] = pos.length / 3 - 1);
  };
  const quad = (a, b, c, d, nx, ny, nz) => {
    // むきが あうように 三角形の じゅんばんを きめる
    const A = a * 3, B = b * 3, Cc = c * 3;
    const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[Cc] - pos[A], vy = pos[Cc + 1] - pos[A + 1], vz = pos[Cc + 2] - pos[A + 2];
    const dot = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz;
    if (dot >= 0) ind.push(a, b, c, a, c, d); else ind.push(a, c, b, a, d, c);
  };
  const S = (x, y, z) => dn(x, y, z) > .5;
  for (let y = -1; y < NY; y++) for (let z = z0 - (z0 === 0 ? 1 : 0); z < z1; z++) for (let x = x0 - (x0 === 0 ? 1 : 0); x < x1; x++) {
    const s = S(x, y, z);
    if (y >= 0 && z >= 0 && s !== S(x + 1, y, z)) quad(cube(x, y - 1, z - 1), cube(x, y, z - 1), cube(x, y, z), cube(x, y - 1, z), s ? 1 : -1, 0, 0);
    if (x >= 0 && z >= 0 && s !== S(x, y + 1, z)) quad(cube(x - 1, y, z - 1), cube(x, y, z - 1), cube(x, y, z), cube(x - 1, y, z), 0, s ? 1 : -1, 0);
    if (x >= 0 && y >= 0 && s !== S(x, y, z + 1)) quad(cube(x - 1, y - 1, z), cube(x, y - 1, z), cube(x, y, z), cube(x - 1, y, z), 0, 0, s ? 1 : -1);
  }
  return { pos: new Float32Array(pos), col: new Float32Array(col), ind };
}
export const CHUNKS = { CS, CX, CZ };

function cTex(w, h, f, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const softTex = () => cTex(64, 64, (g, w) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });

export function create(canvas) {
  let R;
  try { R = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch (e) { return null; }
  if (!R.getContext()) return null;
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = cTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2f8fff'); gr.addColorStop(.55, '#7cc6ff'); gr.addColorStop(1, '#e4f5ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog('#cfe9ff', 90, 330);
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 400);

  scene.add(new THREE.HemisphereLight('#d6ecff', '#e0c08c', 1.15));
  const sun = new THREE.DirectionalLight('#fff1d6', 2.6);
  sun.position.set(-9, 15, 10); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -8, near: 1, far: 50 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun);
  const soft = softTex();
  const sunSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#fff6c8', fog: false, depthWrite: false, transparent: true }));
  sunSp.position.set(-32, 40, -150); sunSp.scale.set(46, 46, 1); scene.add(sunSp);

  // くも（うごかない）
  const cloudTex = cTex(256, 128, (g) => { [[70, 80, 40], [120, 60, 52], [175, 78, 38], [100, 92, 34], [150, 95, 34]].forEach(([x, y, r]) => { const gr = g.createRadialGradient(x, y, r * .4, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); });
  for (let k = 0; k < 5; k++) {
    const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, fog: false, depthWrite: false, transparent: true, opacity: .95 }));
    const s = 18 + (k * 7) % 16; c.scale.set(s, s / 2, 1);
    c.position.set(-90 + k * 42, 26 + (k * 11) % 18, -125 - (k * 13) % 30); scene.add(c);
  }

  // うみ（なみは ゆっくり 上下するだけ）
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(320, 150), new THREE.MeshStandardMaterial({ color: '#1f8fd8', roughness: .2, metalness: .15 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.18, -86); scene.add(sea);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(320, 1.2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(0, -0.02, -11); scene.add(foam);
  const isl = new THREE.MeshStandardMaterial({ color: '#4f8f7a', roughness: 1, flatShading: true });
  [[48, -120, 16, 7], [66, -128, 10, 4], [-70, -140, 12, 5]].forEach(([x, z, r, h]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7, 1), isl); m.position.set(x, h / 2 - 1, z); m.scale.z = .5; scene.add(m); });

  // すなはま（もようなし）
  const beach = new THREE.Mesh(new THREE.PlaneGeometry(320, 70), new THREE.MeshStandardMaterial({ color: '#f2d9a8', roughness: 1 }));
  beach.rotation.x = -Math.PI / 2; beach.position.set(0, 0, 24); beach.receiveShadow = true; scene.add(beach);

  // すなばの わく
  const wood = new THREE.MeshStandardMaterial({ color: '#b97a3c', roughness: .8 });
  const WH = .45, WT = .32;
  [[0, HZ + WT / 2, HX * 2 + WT * 2, WT], [0, -HZ - WT / 2, HX * 2 + WT * 2, WT], [HX + WT / 2, 0, WT, HZ * 2], [-HX - WT / 2, 0, WT, HZ * 2]].forEach(([x, z, w, d]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, WH, d), wood); m.position.set(x, WH / 2 - .1, z); m.castShadow = m.receiveShadow = true; scene.add(m);
  });

  // かざり
  const stripe = (a, b, n) => cTex(128, 8, (g, w, h) => { for (let k = 0; k < n; k++) { g.fillStyle = k % 2 ? a : b; g.fillRect(k * w / n, 0, w / n + 1, h); } });
  { const p = new THREE.Group(); p.position.set(10.5, 0, -5);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 5, 8), new THREE.MeshStandardMaterial({ color: '#f4f4f4', roughness: .4 })); pole.position.y = 2.5; pole.castShadow = true; p.add(pole);
    const can = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.1, 16, 1, true), new THREE.MeshStandardMaterial({ map: stripe('#ff5a6e', '#ffffff', 16), side: THREE.DoubleSide, roughness: .7 }));
    can.position.y = 5; can.castShadow = true; p.add(can); p.rotation.z = .12; scene.add(p); }
  { const body = new THREE.Mesh(new THREE.CylinderGeometry(.55, .42, .95, 16), new THREE.MeshStandardMaterial({ color: '#ff9f1c', roughness: .45 })); body.position.set(-8.3, .48, 3.6); body.castShadow = true; scene.add(body);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(.55, .06, .7), new THREE.MeshStandardMaterial({ color: '#2f8cff', roughness: .45 })); blade.position.set(-7.2, .08, 4.9); blade.rotation.y = -.5; scene.add(blade);
    const hdl = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1.3, 6), blade.material); hdl.rotation.set(Math.PI / 2, 0, .5); hdl.position.set(-6.75, .08, 5.7); scene.add(hdl);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.6, 20, 14), new THREE.MeshStandardMaterial({ map: stripe('#ff4d6d', '#ffffff', 6), roughness: .35 }));
    ball.position.set(8.6, .6, 3.4); ball.rotation.set(.4, .3, .9); ball.castShadow = true; scene.add(ball); }

  // 砂山（チャンクごとの なめらかな メッシュ）
  const C_LO = new THREE.Color('#c58a45'), C_HI = new THREE.Color('#efc47c');
  const sandMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
  const chunks = [];
  for (let j = 0; j < CHUNKS.CZ; j++) for (let i = 0; i < CHUNKS.CX; i++) { const m = new THREE.Mesh(new THREE.BufferGeometry(), sandMat); m.castShadow = m.receiveShadow = true; m.userData.ij = [i, j]; scene.add(m); chunks.push(m); }
  let lastSim = null, rr = 0;
  function updateMound(sim, all) {
    if (lastSim !== sim) { lastSim = sim; sim.chunkDirty.fill(1); all = true; }
    let n = 0;
    for (let k = 0; k < chunks.length; k++) {
      const c = (k + rr) % chunks.length;
      if (!sim.chunkDirty[c]) continue;
      if (!all && n >= 2) { rr = c; break; }
      sim.chunkDirty[c] = 0; n++;
      const m = chunks[c], [i, j] = m.userData.ij, r = buildChunk(sim, i, j, C_LO, C_HI);
      m.geometry.dispose(); const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(r.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(r.col, 3)); g.setIndex(r.ind);
      g.computeVertexNormals(); g.computeBoundingSphere(); m.geometry = g;
    }
  }

  // はた
  const flag = new THREE.Group(); scene.add(flag);
  const PH = 1.9;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, PH + .25, 8), new THREE.MeshStandardMaterial({ color: '#e8ecf4', metalness: .8, roughness: .25 }));
  pole.position.y = (PH + .25) / 2 - .25; pole.castShadow = true; flag.add(pole);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 8), new THREE.MeshStandardMaterial({ color: '#ffc531', metalness: .7, roughness: .25 }));
  knob.position.y = PH + .05; flag.add(knob);
  const FW = 1.0, FH = .62;
  const clothG = new THREE.PlaneGeometry(FW, FH, 8, 1); clothG.translate(FW / 2, PH - FH / 2 - .06, 0);
  const clothBase = clothG.attributes.position.array.slice();
  const clothTex = cTex(128, 80, (g, w, h) => { g.fillStyle = '#ff3b5c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff3a8'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', w * .45, h * .55); });
  const cloth = new THREE.Mesh(clothG, new THREE.MeshStandardMaterial({ map: clothTex, side: THREE.DoubleSide, roughness: .75 }));
  cloth.castShadow = true; flag.add(cloth);

  // けむり
  const puffSp = Array.from({ length: 24 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#f2d7a6', transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return s; });

  // ゆびの わ（地面に そって ねかせる）
  const ring = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, depthTest: false }));
  ring.rotation.x = -Math.PI / 2; ring.renderOrder = 10; ring.visible = false; scene.add(ring);

  // カメラ：ふつうの いち ＋ 二本ゆびで まわした ぶん
  const view = { yaw: 0, pitch: 0, zoom: 1 };
  let base = { dist: 20, el: .28, ty: 3 };
  const pv = new THREE.Vector3();
  function place() {
    const el = Math.max(.08, Math.min(1.35, base.el + view.pitch)), d = base.dist * view.zoom;
    cam.position.set(Math.sin(view.yaw) * Math.cos(el) * d, base.ty + Math.sin(el) * d, Math.cos(view.yaw) * Math.cos(el) * d);
    cam.lookAt(0, base.ty * (1 - (1 - view.zoom) * .3), 0); cam.updateMatrixWorld();
  }
  function fit(w, h) {
    const a = w / h;
    cam.fov = a < 1 ? 44 : 34; cam.aspect = a; cam.updateProjectionMatrix();
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    let dist = Math.max((a < 1 ? 5.8 : 7.2) / (t * a), 4.6 / t) + HZ * .5;
    const el = THREE.MathUtils.degToRad(a < 1 ? 24 : 24), want = a < 1 ? -.6 : -.82;
    const keep = { ...view }; view.yaw = 0; view.pitch = 0; view.zoom = 1;
    for (let r = 0; r < 8; r++) {
      base = { dist, el, ty: 3 };
      for (let k = 0; k < 4; k++) { place(); pv.set(0, 0, HZ + .4).project(cam); base.ty = Math.max(1.6, base.ty + (pv.y - want) * dist * t * .9); }
      place(); if (pv.set(0, 6.9, 0).project(cam).y < .9) break;
      dist *= 1.07;
    }
    Object.assign(view, keep); place();
  }
  function resize() {
    const r = canvas.getBoundingClientRect(); if (!r.width) return;
    R.setPixelRatio(Math.min(1.25, devicePixelRatio || 1)); R.setSize(r.width, r.height, false); fit(r.width, r.height);
  }
  function orbit(dyaw, dpitch, zf) {
    view.yaw += dyaw;
    view.pitch = Math.max(-.36, Math.min(1.0, view.pitch + dpitch));
    view.zoom = Math.max(.45, Math.min(1.5, view.zoom * (zf || 1)));
    place();
  }
  function resetView() { view.yaw = 0; view.pitch = 0; view.zoom = 1; place(); }
  const moved = () => Math.abs(view.yaw) + Math.abs(view.pitch) + Math.abs(view.zoom - 1) > .02;

  const axis = new THREE.Vector3(), q = new THREE.Quaternion();
  function render(st, time) {
    const t = time / 1000, sim = st.sim;
    updateMound(sim, st.all);
    sea.position.y = -0.18 + Math.sin(t * .8) * .04;
    foam.position.z = -11 + Math.sin(t * .7) * .5; foam.material.opacity = .55 + .3 * Math.sin(t * .7 + 1);
    // はた：ひくい ほうへ かたむく
    const baseY = sim.flagBase();
    flag.position.set((sim.fx + .5) * V - HX, .02 + baseY, (sim.fz + .5) * V - HZ);
    const danger = st.over ? 0 : Math.max(0, Math.min(1, (sim.flagStart - baseY) / sim.FALL));
    const shake = danger > .45 ? Math.sin(t * 28) * (danger - .45) * .1 : 0;
    const ang = st.tilt.ang + (st.over ? st.flagFall * 1.3 : 0) + shake;
    axis.set(st.tilt.dz, 0, -st.tilt.dx); if (axis.lengthSq() < 1e-6) axis.set(0, 0, -1); axis.normalize();
    flag.quaternion.copy(q.setFromAxisAngle(axis, ang));
    const cp = clothG.attributes.position.array, wind = 1 + danger;
    for (let k = 0; k < cp.length; k += 3) { const x = clothBase[k]; cp[k + 2] = Math.sin(t * 6 * wind - x * 5.5) * .11 * (x / FW); }
    clothG.attributes.position.needsUpdate = true; clothG.computeVertexNormals();
    puffSp.forEach((s, k) => { const p = st.puffs[k]; if (!p) { s.visible = false; return; } s.visible = true; s.position.set(p.x, p.y, p.z); s.scale.set(p.r, p.r, 1); s.material.opacity = Math.min(1, p.life) * .45; });
    if (st.pos && !st.over) { ring.visible = true; ring.position.set(st.pos.x, (st.pos.y ?? sim.H(st.pos.x, st.pos.z)) + .06, st.pos.z); ring.quaternion.copy(cam.quaternion); const k = 1 + Math.sin(t * 8) * .06; ring.scale.set(k, k, k); }
    else ring.visible = false;
    R.render(scene, cam);
  }

  // ゆびの ばしょ → 砂の 上の ざひょう
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function pick(cx, cy) {
    const r = canvas.getBoundingClientRect();
    v2.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v2, cam);
    const hs = ray.intersectObjects(chunks, false);
    const p = hs.length ? hs[0].point : (ray.ray.intersectPlane(floor, hit) ? hit : null);
    if (!p || Math.abs(p.x) > HX || Math.abs(p.z) > HZ) return null;
    const d = ray.ray.direction;
    return { x: p.x, y: p.y, z: p.z, dx: d.x, dy: d.y, dz: d.z };
  }

  function snapshot(st, dst) {
    const w = dst.width, h = dst.height, keep = { ...view };
    view.yaw = 0; view.pitch = 0; view.zoom = 1;
    R.setPixelRatio(1); R.setSize(w, h, false); fit(w, h);
    render({ ...st, all: true }, 1200);
    dst.getContext('2d').drawImage(R.domElement, 0, 0, w, h);
    Object.assign(view, keep);
  }
  return { render, resize, pick, snapshot, orbit, resetView, moved };
}
