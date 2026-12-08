/* やまくずし 3D：うみべの すなば。砂の しくみ（よこ1れつの たかさ h[]）は そのままで、見た目だけ 3D に する。
   山は「まえから 見た かたち＝h」で、おくゆきの ほうこうへ なだらかに さがる おかに する。 */
import * as THREE from '../../common/vendor/three.module.min.js';

const S = 1 / 40;          // 砂の 1px → 3D の 1
const DZ = 4.6;            // 山の おくゆき（はんぶん）
const NZ = 40;
const ZR = 1.4;            // ゆびの わの おく
export const fz = z => { const u = Math.abs(z) / DZ; return u >= 1 ? 0 : Math.pow(Math.cos(u * Math.PI / 2), 0.85); };

function cTex(w, h, f, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4; return t;
}
const grainTex = (base, rep) => cTex(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let k = 0; k < 9000; k++) {
    const r = Math.random();
    g.fillStyle = r < .45 ? `rgba(255,250,235,${.25 + Math.random() * .5})` : r < .92 ? `rgba(140,90,40,${.12 + Math.random() * .3})` : 'rgba(255,255,255,.9)';
    const s = Math.random() < .8 ? 1.5 : 2.5; g.fillRect(Math.random() * w, Math.random() * h, s, s);
  }
}, rep);
const softTex = () => cTex(64, 64, (g, w) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });

export function create(canvas) {
  let R;
  try { R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false }); } catch (e) { return null; }
  if (!R.getContext()) return null;
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = cTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2f8fff'); gr.addColorStop(.55, '#7cc6ff'); gr.addColorStop(1, '#e4f5ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog('#cfe9ff', 90, 330);
  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 400);

  // ひかり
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
  const sunCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ffffff', fog: false, depthWrite: false, transparent: true }));
  sunCore.position.set(-32, 40, -149); sunCore.scale.set(12, 12, 1); scene.add(sunCore);

  // くも
  const cloudTex = cTex(256, 128, (g) => { g.fillStyle = '#fff'; [[70, 80, 40], [120, 60, 52], [175, 78, 38], [100, 92, 34], [150, 95, 34]].forEach(([x, y, r]) => { const gr = g.createRadialGradient(x, y, r * .4, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); });
  const clouds = [];
  for (let k = 0; k < 6; k++) {
    const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, fog: false, depthWrite: false, transparent: true, opacity: .95 }));
    const s = 18 + Math.random() * 16; c.scale.set(s, s / 2, 1);
    c.position.set(-90 + k * 36 + Math.random() * 10, 26 + Math.random() * 18, -120 - Math.random() * 30);
    c.userData.v = 0.6 + Math.random() * 0.8; clouds.push(c); scene.add(c);
  }

  // うみ（なみが うごく）
  const seaG = new THREE.PlaneGeometry(320, 150, 90, 36); seaG.rotateX(-Math.PI / 2); seaG.translate(0, -0.18, -11 - 75);
  const seaBase = seaG.attributes.position.array.slice();
  const sea = new THREE.Mesh(seaG, new THREE.MeshStandardMaterial({ color: '#1f8fd8', roughness: .18, metalness: .15 }));
  scene.add(sea);
  const foamTex = cTex(256, 32, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let k = 0; k < 60; k++) { g.clearRect(Math.random() * w, Math.random() * h, 6, 2); } }, true);
  foamTex.repeat.set(20, 1);
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(320, 1.6), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(0, -0.02, -11); scene.add(foam);
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(320, 3), new THREE.MeshStandardMaterial({ color: '#c9a56d', roughness: .4, transparent: true, opacity: .55, depthWrite: false }));
  wet.rotation.x = -Math.PI / 2; wet.position.set(0, 0.005, -9.6); scene.add(wet);
  // とおくの しま
  const isl = new THREE.MeshStandardMaterial({ color: '#4f8f7a', roughness: 1, flatShading: true });
  [[48, -120, 16, 7], [66, -128, 10, 4], [-70, -140, 12, 5]].forEach(([x, z, r, h]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7, 1), isl); m.position.set(x, h / 2 - 1, z); m.scale.z = .5; scene.add(m); });

  // すなはま
  const beachTex = grainTex('#f7ead0', true); beachTex.repeat.set(36, 14);
  const beach = new THREE.Mesh(new THREE.PlaneGeometry(320, 70), new THREE.MeshStandardMaterial({ map: beachTex, roughness: 1 }));
  beach.rotation.x = -Math.PI / 2; beach.position.set(0, 0, 24); beach.receiveShadow = true; scene.add(beach);

  // すなばの わく
  const woodTex = cTex(256, 64, (g, w, h) => { g.fillStyle = '#c2843f'; g.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(${90 + Math.random() * 40},50,15,${.15 + Math.random() * .25})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * .05 + k) * 2); g.stroke(); } }, true);
  const wood = new THREE.MeshStandardMaterial({ map: woodTex, roughness: .8 });
  const TW = 480 * S / 2 + .3, TD = DZ + .35, WH = .6, WT = .32;
  const tray = new THREE.Group();
  [[0, TD + WT / 2, TW * 2 + WT * 2, WT], [0, -TD - WT / 2, TW * 2 + WT * 2, WT], [TW + WT / 2, 0, WT, TD * 2], [-TW - WT / 2, 0, WT, TD * 2]].forEach(([x, z, w, d]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, WH, d), wood); m.position.set(x, WH / 2 - .1, z); m.castShadow = m.receiveShadow = true; tray.add(m);
  });
  const sandTex = grainTex('#f6e2b8', true); sandTex.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(TW * 2, TD * 2), new THREE.MeshStandardMaterial({ map: sandTex, color: '#e7c890', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = .015; floor.receiveShadow = true; tray.add(floor);
  scene.add(tray);

  // かざり：パラソル・バケツ・スコップ・ビーチボール
  const deco = new THREE.Group(); scene.add(deco);
  const stripe = (a, b, n) => cTex(256, 16, (g, w, h) => { for (let k = 0; k < n; k++) { g.fillStyle = k % 2 ? a : b; g.fillRect(k * w / n, 0, w / n + 1, h); } });
  { const p = new THREE.Group(); p.position.set(10.5, 0, -5);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 5, 8), new THREE.MeshStandardMaterial({ color: '#f4f4f4', roughness: .4 })); pole.position.y = 2.5; pole.castShadow = true; p.add(pole);
    const can = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.1, 16, 1, true), new THREE.MeshStandardMaterial({ map: stripe('#ff5a6e', '#ffffff', 16), side: THREE.DoubleSide, roughness: .7 }));
    can.position.y = 5; can.castShadow = true; p.add(can); p.rotation.z = .12; deco.add(p); }
  { const b = new THREE.Group(); b.position.set(-8.3, 0, 3.6);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(.55, .42, .95, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#ff9f1c', roughness: .45, side: THREE.DoubleSide })); body.position.y = .48; body.castShadow = true; b.add(body);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(.42, 20), body.material); bot.rotation.x = -Math.PI / 2; bot.position.y = .02; b.add(bot);
    const hd = new THREE.Mesh(new THREE.TorusGeometry(.5, .03, 6, 20, Math.PI), new THREE.MeshStandardMaterial({ color: '#555', roughness: .5 })); hd.position.y = .95; hd.rotation.y = .6; b.add(hd);
    deco.add(b);
    const sh = new THREE.Group(); sh.position.set(-7.2, .08, 4.9); sh.rotation.set(0, -.5, 0);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(.55, .06, .7), new THREE.MeshStandardMaterial({ color: '#2f8cff', roughness: .45 })); blade.castShadow = true; sh.add(blade);
    const hdl = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1.3, 8), blade.material); hdl.rotation.x = Math.PI / 2; hdl.position.z = .95; sh.add(hdl);
    deco.add(sh); }
  { const ball = new THREE.Mesh(new THREE.SphereGeometry(.6, 24, 16), new THREE.MeshStandardMaterial({ map: stripe('#ff4d6d', '#ffffff', 6), roughness: .35 }));
    ball.position.set(8.6, .6, 3.4); ball.rotation.set(.4, .3, .9); ball.castShadow = true; deco.add(ball); }

  // 山
  let mound = null, mPos = null, mCol = null, nCol = 0, xs = null;
  const zs = Array.from({ length: NZ + 1 }, (_, j) => { const u = j / NZ * 2 - 1; return Math.sign(u) * Math.pow(Math.abs(u), 1.15) * DZ; });
  const fzs = zs.map(fz);
  const moundTex = grainTex('#ffffff', true); moundTex.repeat.set(1, 1);
  const moundMat = new THREE.MeshStandardMaterial({ map: moundTex, vertexColors: true, roughness: .97, bumpMap: moundTex, bumpScale: 1.2 });
  const C_LO = new THREE.Color('#c58a45'), C_HI = new THREE.Color('#efc47c'), tmpC = new THREE.Color();
  function buildMound(n, CW, W) {
    if (mound) { scene.remove(mound); mound.geometry.dispose(); }
    nCol = n; xs = Array.from({ length: n }, (_, i) => (i * CW + CW / 2 - W / 2) * S);
    const g = new THREE.BufferGeometry();
    mPos = new Float32Array(n * (NZ + 1) * 3); mCol = new Float32Array(n * (NZ + 1) * 3);
    const uv = new Float32Array(n * (NZ + 1) * 2), idx = [];
    for (let j = 0; j <= NZ; j++) for (let i = 0; i < n; i++) {
      const v = j * n + i; mPos[v * 3] = xs[i]; mPos[v * 3 + 2] = zs[j]; uv[v * 2] = xs[i] / 3; uv[v * 2 + 1] = zs[j] / 3;
      if (i < n - 1 && j < NZ) { const a = v, b = v + 1, c = v + n, d = v + n + 1; idx.push(a, c, b, b, c, d); }
    }
    g.setAttribute('position', new THREE.BufferAttribute(mPos, 3)); g.setAttribute('color', new THREE.BufferAttribute(mCol, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3, 0), 12);
    mound = new THREE.Mesh(g, moundMat); mound.castShadow = mound.receiveShadow = true; scene.add(mound);
  }
  function updateMound(h) {
    for (let j = 0; j <= NZ; j++) { const f = fzs[j]; for (let i = 0; i < nCol; i++) {
      const v = j * nCol + i, y = .02 + h[i] * S * f;
      mPos[v * 3 + 1] = y;
      tmpC.copy(C_LO).lerp(C_HI, Math.min(1, y / 5)); mCol[v * 3] = tmpC.r; mCol[v * 3 + 1] = tmpC.g; mCol[v * 3 + 2] = tmpC.b;
    } }
    const g = mound.geometry; g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals();
  }

  // はた
  const flag = new THREE.Group(); scene.add(flag);
  const PH = 1.9;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, PH + .25, 10), new THREE.MeshStandardMaterial({ color: '#e8ecf4', metalness: .8, roughness: .25 }));
  pole.position.y = (PH + .25) / 2 - .25; pole.castShadow = true; flag.add(pole);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), new THREE.MeshStandardMaterial({ color: '#ffc531', metalness: .7, roughness: .25 }));
  knob.position.y = PH + .05; flag.add(knob);
  const FW = 1.0, FH = .62;
  const clothG = new THREE.PlaneGeometry(FW, FH, 14, 5); clothG.translate(FW / 2, PH - FH / 2 - .06, 0);
  const clothBase = clothG.attributes.position.array.slice();
  const clothTex = cTex(128, 80, (g, w, h) => { g.fillStyle = '#ff3b5c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff3a8'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('★', w * .45, h * .55); });
  const cloth = new THREE.Mesh(clothG, new THREE.MeshStandardMaterial({ map: clothTex, side: THREE.DoubleSide, roughness: .75 }));
  cloth.castShadow = true; flag.add(cloth);

  // つぶ と けむり
  const MAXG = 320;
  const grainMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.045, 0), new THREE.MeshStandardMaterial({ color: '#e6b46e', roughness: 1 }), MAXG);
  grainMesh.castShadow = false; grainMesh.count = 0; grainMesh.frustumCulled = false; scene.add(grainMesh);
  const GC = ['#f3cf8e', '#dfa65e', '#fbe3b4', '#c88a46'].map(c => new THREE.Color(c));
  for (let k = 0; k < MAXG; k++) grainMesh.setColorAt(k, GC[k % 4]);
  const puffSp = Array.from({ length: 40 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#f2d7a6', transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return s; });
  const M4 = new THREE.Matrix4();

  // ゆびの わ
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, depthTest: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(.5, .6, 48), ringMat); ring.renderOrder = 10;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(.5, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .18, depthTest: false })); disc.renderOrder = 9;
  const cursor = new THREE.Group(); cursor.add(ring, disc); cursor.visible = false; scene.add(cursor);

  // カメラあわせ
  let vw = 1, vh = 1, ty = 3;
  const pv = new THREE.Vector3();
  function fit(w, h) {
    vw = w; vh = h; const a = w / h;
    cam.fov = a < 1 ? 44 : 34; cam.aspect = a; cam.updateProjectionMatrix();
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    let dist = Math.max((a < 1 ? 6.5 : 7.4) / (t * a), 4.6 / t) + DZ * .5;
    const el = THREE.MathUtils.degToRad(a < 1 ? 11 : 16);
    const want = a < 1 ? -.62 : -.8;
    // まえの わくが 画面の したの ほうに、はたの さきが 画面に おさまるように あわせる
    for (let r = 0; r < 8; r++) {
      ty = 3;
      for (let k = 0; k < 4; k++) {
        cam.position.set(0, ty + Math.sin(el) * dist, Math.cos(el) * dist); cam.lookAt(0, ty, 0); cam.updateMatrixWorld();
        pv.set(0, 0, DZ + .7).project(cam);
        ty = Math.max(1.6, ty + (pv.y - want) * dist * t * .9);
      }
      cam.position.set(0, ty + Math.sin(el) * dist, Math.cos(el) * dist); cam.lookAt(0, ty, 0); cam.updateMatrixWorld();
      if (pv.set(0, 7.3, 0).project(cam).y < .9) break;
      dist *= 1.07;
    }
  }
  function resize() {
    const r = canvas.getBoundingClientRect(); if (!r.width) return;
    R.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); R.setSize(r.width, r.height, false); fit(r.width, r.height);
  }

  function render(st, time) {
    const t = time / 1000;
    if (!mound || nCol !== st.n) buildMound(st.n, st.CW, st.W);
    updateMound(st.h);
    // うみ
    const p = seaG.attributes.position.array;
    for (let k = 0; k < p.length; k += 3) { const x = seaBase[k], z = seaBase[k + 2]; p[k + 1] = seaBase[k + 1] + Math.sin(x * .22 + t * 1.1) * .16 + Math.sin(z * .35 + t * 1.6 + x * .05) * .12; }
    seaG.attributes.position.needsUpdate = true; seaG.computeVertexNormals();
    foam.position.z = -11 + Math.sin(t * .7) * .6; foamTex.offset.x = t * .02; foam.material.opacity = .75 + .25 * Math.sin(t * .7 + 1);
    wet.position.z = -9.8 + Math.sin(t * .7) * .3;
    clouds.forEach(c => { c.position.x += c.userData.v * .016; if (c.position.x > 120) c.position.x = -120; });
    // はた
    const ground = st.ground, fc = st.flagC;
    const base = Math.min(st.h[fc - 2], st.h[fc], st.h[fc + 2]);
    const danger = st.over ? 0 : Math.max(0, Math.min(1, (st.flagStart - base) / st.FALL));
    const shake = danger > .45 ? Math.sin(t * 28) * (danger - .45) * .1 : 0;
    const ang = (st.over ? st.flagTilt + Math.sign(st.flagTilt || 1) * st.flagFall * 1.3 : st.flagTilt) + shake;
    flag.position.set(xs[fc], .02 + base * S, 0); flag.rotation.z = -ang;
    const cp = clothG.attributes.position.array, wind = 1 + danger;
    for (let k = 0; k < cp.length; k += 3) { const x = clothBase[k]; cp[k + 2] = Math.sin(t * 6 * wind - x * 5.5) * .11 * (x / FW); cp[k + 1] = clothBase[k + 1] + Math.sin(t * 5 - x * 4) * .03 * (x / FW); }
    clothG.attributes.position.needsUpdate = true; clothG.computeVertexNormals();
    // つぶ
    const gs = st.grains; let c = 0;
    for (let k = 0; k < gs.length && c < MAXG; k++) { const q = gs[k], z = q.z || 0, y = (ground - q.y) * S * fz(z); M4.makeTranslation((q.x - st.W / 2) * S, Math.max(.03, y), z); grainMesh.setMatrixAt(c++, M4); }
    grainMesh.count = c; grainMesh.instanceMatrix.needsUpdate = true;
    puffSp.forEach((s, k) => { const q = st.puffs[k]; if (!q) { s.visible = false; return; } s.visible = true; const z = q.z || ZR; s.position.set((q.x - st.W / 2) * S, Math.max(.1, (ground - q.y) * S * fz(z)), z); const r = q.r * S * 2.4; s.scale.set(r, r, 1); s.material.opacity = Math.min(1, q.life) * .45; });
    // ゆび
    if (st.pos && !st.over) {
      cursor.visible = true; cursor.position.set((st.pos.x - st.W / 2) * S, Math.max(.1, (ground - st.pos.y) * S * fz(ZR)), ZR);
      cursor.quaternion.copy(cam.quaternion); const k = 1 + Math.sin(t * 8) * .05; cursor.scale.set(k, k, k);
    } else cursor.visible = false;
    R.render(scene, cam);
  }

  // ゆびの ばしょ → 砂の ざひょう
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -ZR), hit = new THREE.Vector3();
  function pick(cx, cy, st) {
    const r = canvas.getBoundingClientRect();
    v2.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(v2, cam);
    let x, y;
    const hs = mound ? ray.intersectObject(mound) : [];
    if (hs.length && fz(hs[0].point.z) > .15) {
      const p = hs[0].point; x = p.x; y = p.y / fz(p.z) - .12;
    } else if (ray.ray.intersectPlane(plane, hit)) { x = hit.x; y = hit.y / fz(ZR); }
    else return null;
    return { x: x / S + st.W / 2, y: st.ground - y / S };
  }

  // メニューの 見本
  function snapshot(st, dst) {
    const w = dst.width, h = dst.height;
    R.setPixelRatio(1); R.setSize(w, h, false); fit(w, h);
    render(st, 1200);
    dst.getContext('2d').drawImage(R.domElement, 0, 0, w, h);
  }
  return { render, resize, pick, snapshot };
}
