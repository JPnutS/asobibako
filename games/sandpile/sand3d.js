/* やまくずし 3D：うみべの すなば。
   砂は たて×よこ の マスごとの たかさ（Sim3）で、どこからでも 穴を ほれる。くずれる しくみは 2D と おなじ「となりと の 差が 大きいと ながれる」。 */
import * as THREE from '../../common/vendor/three.module.min.js';

export const C = 0.15, NX = 84, NZ = 66;
const HX = NX * C / 2, HZ = NZ * C / 2;
const MAXD = C * 0.95;     // となりの マスとの 差が これより 大きいと くずれる

export class Sim3 {
  constructor() { this.h = new Float32Array(NX * NZ); this.fx = NX >> 1; this.fz = NZ >> 1; this.flow = 0; this.dirty = true; }
  reset(size) {
    const peak = [0, 3, 4, 4.7][size] || 4, sl = 0.78, h = this.h;
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
      const wx = (x + .5) * C - HX, wz = (z + .5) * C - HZ;
      h[z * NX + x] = Math.max(0.04, peak - sl * Math.sqrt(wx * wx + wz * wz + 0.05));
    }
    for (let k = 0; k < 400 && this.settle() > 1e-4; k++);
    this.flagStart = this.flagBase();
    this.FALL = Math.max(0.55, this.flagStart * 0.22);
    let v = 0; for (let i = 0; i < h.length; i++) v += h[i]; this.V0 = v * C * C;
    this.flow = 0; this.dirty = true;
  }
  settle() {
    const h = this.h; let moved = 0;
    for (let z = 0; z < NZ; z++) { const r = z * NX; for (let x = 0; x < NX - 1; x++) {
      const i = r + x, d = h[i] - h[i + 1];
      if (d > MAXD) { const m = (d - MAXD) * .25; h[i] -= m; h[i + 1] += m; moved += m; }
      else if (-d > MAXD) { const m = (-d - MAXD) * .25; h[i + 1] -= m; h[i] += m; moved += m; }
    } }
    for (let z = 0; z < NZ - 1; z++) { const r = z * NX; for (let x = 0; x < NX; x++) {
      const i = r + x, j = i + NX, d = h[i] - h[j];
      if (d > MAXD) { const m = (d - MAXD) * .25; h[i] -= m; h[j] += m; moved += m; }
      else if (-d > MAXD) { const m = (-d - MAXD) * .25; h[j] -= m; h[i] += m; moved += m; }
    } }
    this.flow += moved; if (moved > 1e-4) this.dirty = true;
    return moved;
  }
  cell(wx, wz) { return [Math.max(0, Math.min(NX - 1, Math.floor((wx + HX) / C))), Math.max(0, Math.min(NZ - 1, Math.floor((wz + HZ) / C)))]; }
  H(wx, wz) { const [x, z] = this.cell(wx, wz); return this.h[z * NX + x]; }
  /* (wx,wz) の 表面を まるく けずる。もどりちは けずった かさ */
  dig(wx, wz, dt) {
    const R = 0.6, rate = 3.4, h = this.h, y0 = this.H(wx, wz) + 0.08, k = Math.ceil(R / C);
    const [cx, cz] = this.cell(wx, wz); let vol = 0;
    for (let z = Math.max(0, cz - k); z <= Math.min(NZ - 1, cz + k); z++) for (let x = Math.max(0, cx - k); x <= Math.min(NX - 1, cx + k); x++) {
      const dx = (x + .5) * C - HX - wx, dz = (z + .5) * C - HZ - wz, d = Math.hypot(dx, dz);
      if (d > R) continue;
      const i = z * NX + x, t = y0 - Math.sqrt(R * R - d * d);
      if (h[i] > t) { const take = Math.min(h[i] - t, rate * dt * (1 - d / R * .5), h[i]); h[i] -= take; vol += take; }
    }
    if (vol > 0) this.dirty = true;
    return vol * C * C;
  }
  flagBase() { const h = this.h, x = this.fx, z = this.fz; return Math.min(h[z * NX + x], h[z * NX + x - 1], h[z * NX + x + 1], h[(z - 1) * NX + x], h[(z + 1) * NX + x]); }
  lean() { const h = this.h, x = this.fx, z = this.fz; return [h[z * NX + x + 3] - h[z * NX + x - 3], h[(z + 3) * NX + x] - h[(z - 3) * NX + x]]; }
  pack() { const a = new Array(this.h.length); for (let i = 0; i < a.length; i++) a[i] = 256 + Math.round(this.h[i] * 100); return String.fromCharCode.apply(null, a); }
  unpack(s) { for (let i = 0; i < this.h.length; i++) this.h[i] = (s.charCodeAt(i) - 256) / 100; this.dirty = true; }
  /* CPU の けずる ばしょ：つよいほど はたから とおい すそ */
  cpuTarget(level) {
    const cand = [], h = this.h, maxR = Math.hypot(HX, HZ);
    for (let z = 3; z < NZ - 3; z += 3) for (let x = 3; x < NX - 3; x += 3) {
      const v = h[z * NX + x]; if (v < .3) continue;
      const wx = (x + .5) * C - HX, wz = (z + .5) * C - HZ, far = Math.hypot(wx, wz) / maxR;
      if (far < .12) continue;
      const risk = level === 1 ? Math.random() : level === 2 ? far + Math.random() * .5 : far * 2 - (v / this.flagStart) * .3;
      cand.push([risk, wx, wz]);
    }
    cand.sort((a, b) => b[0] - a[0]);
    const c = cand.length ? cand[Math.min(cand.length - 1, level === 1 ? Math.floor(Math.random() * 5) : 0)] : [0, 3, 2];
    return { x: c[1], z: c[2] };
  }
}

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
  const WH = .95, WT = .32;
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

  // 砂山（マスごとの たかさ を そのまま 形に）
  const mg = new THREE.PlaneGeometry(NX * C, NZ * C, NX - 1, NZ - 1); mg.rotateX(-Math.PI / 2);
  { const p = mg.attributes.position.array; for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) { const v = (z * NX + x) * 3; p[v] = (x + .5) * C - HX; p[v + 2] = (z + .5) * C - HZ; } }
  mg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NX * NZ * 3), 3));
  mg.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 10);
  const mound = new THREE.Mesh(mg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }));
  mound.castShadow = mound.receiveShadow = true; scene.add(mound);
  const C_LO = new THREE.Color('#c58a45'), C_HI = new THREE.Color('#efc47c'), tc = new THREE.Color();
  function updateMound(sim) {
    if (!sim.dirty) return; sim.dirty = false;
    const p = mg.attributes.position.array, col = mg.attributes.color.array, h = sim.h;
    for (let i = 0; i < h.length; i++) { const y = .02 + h[i]; p[i * 3 + 1] = y; tc.copy(C_LO).lerp(C_HI, Math.min(1, y / 4.5)); col[i * 3] = tc.r; col[i * 3 + 1] = tc.g; col[i * 3 + 2] = tc.b; }
    mg.attributes.position.needsUpdate = true; mg.attributes.color.needsUpdate = true; mg.computeVertexNormals();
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
    view.pitch = Math.max(-.15, Math.min(1.0, view.pitch + dpitch));
    view.zoom = Math.max(.45, Math.min(1.5, view.zoom * (zf || 1)));
    place();
  }
  function resetView() { view.yaw = 0; view.pitch = 0; view.zoom = 1; place(); }
  const moved = () => Math.abs(view.yaw) + Math.abs(view.pitch) + Math.abs(view.zoom - 1) > .02;

  const axis = new THREE.Vector3(), q = new THREE.Quaternion();
  function render(st, time) {
    const t = time / 1000, sim = st.sim;
    updateMound(sim);
    sea.position.y = -0.18 + Math.sin(t * .8) * .04;
    foam.position.z = -11 + Math.sin(t * .7) * .5; foam.material.opacity = .55 + .3 * Math.sin(t * .7 + 1);
    // はた：ひくい ほうへ かたむく
    const baseY = sim.flagBase();
    flag.position.set((sim.fx + .5) * C - HX, .02 + baseY, (sim.fz + .5) * C - HZ);
    const danger = st.over ? 0 : Math.max(0, Math.min(1, (sim.flagStart - baseY) / sim.FALL));
    const shake = danger > .45 ? Math.sin(t * 28) * (danger - .45) * .1 : 0;
    const ang = st.tilt.ang + (st.over ? st.flagFall * 1.3 : 0) + shake;
    axis.set(st.tilt.dz, 0, -st.tilt.dx); if (axis.lengthSq() < 1e-6) axis.set(0, 0, -1); axis.normalize();
    flag.quaternion.copy(q.setFromAxisAngle(axis, ang));
    const cp = clothG.attributes.position.array, wind = 1 + danger;
    for (let k = 0; k < cp.length; k += 3) { const x = clothBase[k]; cp[k + 2] = Math.sin(t * 6 * wind - x * 5.5) * .11 * (x / FW); }
    clothG.attributes.position.needsUpdate = true; clothG.computeVertexNormals();
    puffSp.forEach((s, k) => { const p = st.puffs[k]; if (!p) { s.visible = false; return; } s.visible = true; s.position.set(p.x, p.y, p.z); s.scale.set(p.r, p.r, 1); s.material.opacity = Math.min(1, p.life) * .45; });
    if (st.pos && !st.over) { ring.visible = true; ring.position.set(st.pos.x, sim.H(st.pos.x, st.pos.z) + .06, st.pos.z); const k = 1 + Math.sin(t * 8) * .06; ring.scale.set(k, k, k); }
    else ring.visible = false;
    R.render(scene, cam);
  }

  // ゆびの ばしょ → 砂の 上の ざひょう
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function pick(cx, cy) {
    const r = canvas.getBoundingClientRect();
    v2.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v2, cam);
    const hs = ray.intersectObject(mound);
    const p = hs.length ? hs[0].point : (ray.ray.intersectPlane(floor, hit) ? hit : null);
    if (!p || Math.abs(p.x) > HX || Math.abs(p.z) > HZ) return null;
    return { x: p.x, z: p.z };
  }

  function snapshot(st, dst) {
    const w = dst.width, h = dst.height, keep = { ...view };
    view.yaw = 0; view.pitch = 0; view.zoom = 1;
    R.setPixelRatio(1); R.setSize(w, h, false); fit(w, h);
    render(st, 1200);
    dst.getContext('2d').drawImage(R.domElement, 0, 0, w, h);
    Object.assign(view, keep);
  }
  return { render, resize, pick, snapshot, orbit, resetView, moved };
}
