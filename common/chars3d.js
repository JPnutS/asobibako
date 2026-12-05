// 3D キャラクター・こうか・おとの きょうつう ぶひん
// キャラクター：KayKit Character Pack : Adventurers（CC0）→ common/models/LICENSE.txt
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

const BASE = new URL('./models/', import.meta.url).href;
export const MODEL_NAMES = ['rogue', 'barbarian', 'mage', 'knight', 'hooded'];
export const TEAM_MODELS = ['rogue', 'barbarian', 'mage', 'hooded'];   // チームの いろが よく 見える 4人
const CLIPS = {
  idle: 'Unarmed_Idle', ready: '2H_Melee_Idle', walk: 'Walking_A', back: 'Walking_Backwards', run: 'Running_A',
  sl: 'Running_Strafe_Left', sr: 'Running_Strafe_Right', fore: '1H_Melee_Attack_Slice_Horizontal', bh: '2H_Melee_Attack_Slice', chop: '1H_Melee_Attack_Chop',
  jump: 'Jump_Full_Short', jstart: 'Jump_Start', jair: 'Jump_Idle', jland: 'Jump_Land', cheer: 'Cheer', hit: 'Hit_A', hitb: 'Hit_B', down: 'Death_A',
  throw: 'Throw', block: 'Block', dodgel: 'Dodge_Left', dodger: 'Dodge_Right', sit: 'Sit_Floor_Idle', interact: 'Interact', pickup: 'PickUp',
};
const LOOP = new Set(['idle', 'ready', 'walk', 'back', 'run', 'sl', 'sr', 'jair', 'cheer', 'sit']);
export const CH = { ok: false, scenes: {}, clips: {}, tex: {} };
let loading = null;
// よみこみ（20びょうで あきらめて ふつうの キャラに）
export function loadChars(timeout = 20000) {
  if (loading) return loading;
  const L = new GLTFLoader();
  const job = Promise.all(MODEL_NAMES.map(n => L.loadAsync(BASE + n + '.glb'))).then(gl => {
    gl.forEach((g, i) => { CH.scenes[MODEL_NAMES[i]] = g.scene; });
    for (const c of gl[0].animations) CH.clips[c.name] = c;
    CH.ok = true; return true;
  });
  loading = Promise.race([job, new Promise(r => setTimeout(() => r(false), timeout))]).catch(e => { console.warn('chars3d', e); return false; });
  return loading;
}

// ---------- いろがえ（ふくの いろを チームの いろに） ----------
function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; if (mx === mn) return [0, 0, l]; const d = mx - mn, s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; }
function hsl2rgb(h, s, l) { const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return [f(0) * 255, f(8) * 255, f(4) * 255]; }
function tintTex(model, mat, hex) {
  const key = model + hex; if (CH.tex[key]) return CH.tex[key];
  const img = mat.map.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data, [th, ts, tl] = rgb2hsl(...new THREE.Color(hex).toArray().map(v => v * 255));
  const cache = new Map();
  for (let i = 0; i < a.length; i += 4) {
    const k = (a[i] << 16) | (a[i + 1] << 8) | a[i + 2]; let o = cache.get(k);
    if (o === undefined) {
      const [h, s, l] = rgb2hsl(a[i], a[i + 1], a[i + 2]);
      // はだ・かわ（オレンジ〜ちゃいろ）と はい色は そのまま
      o = s > .17 && !(h > 8 && h < 52) && l > .14 ? hsl2rgb(th, Math.max(.45, Math.min(1, ts * .6 + s * .5)), Math.max(.12, Math.min(.85, l * .7 + tl * .45))) : null;
      cache.set(k, o);
    }
    if (o) { a[i] = o[0]; a[i + 1] = o[1]; a[i + 2] = o[2]; }
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.flipY = mat.map.flipY; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = mat.map.magFilter; t.minFilter = mat.map.minFilter;
  return (CH.tex[key] = t);
}
// SkinnedMesh を ふくめた コピー
function cloneSkinned(src) {
  const map = new Map(), clone = src.clone(true);
  const walk = (a, b) => { map.set(a, b); for (let i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]); }; walk(src, clone);
  clone.traverse(o => { if (o.isSkinnedMesh) { let s0 = null; for (const [a, b] of map) if (b === o) { s0 = a; break; } o.skeleton = new THREE.Skeleton(s0.skeleton.bones.map(bn => map.get(bn)), s0.skeleton.boneInverses); o.bind(o.skeleton, s0.bindMatrix); } });
  return clone;
}

// ---------- キャラクター ----------
// height：あたまの てっぺんの たかさ（m）。tint：ふくの いろ
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _mq = new THREE.Quaternion();
export class Char {
  constructor(model, o = {}) {
    const src = CH.scenes[model] || CH.scenes.rogue;
    const m = this.model = cloneSkinned(src);
    m.traverse(x => {
      if (!x.isMesh) return; x.castShadow = o.shadow !== false; x.frustumCulled = false;
      if (o.tint && x.material && x.material.map) { x.material = x.material.clone(); x.material.map = tintTex(model, x.material, o.tint); }
    });
    const sc = (o.height || 1.45) / 1.24;
    this.inner = new THREE.Group(); this.inner.add(m); this.inner.scale.set(o.lefty ? -sc : sc, sc, sc);
    this.root = new THREE.Group(); this.root.add(this.inner);
    this.mixer = new THREE.AnimationMixer(m); this.A = {}; this.W = {}; this.T = {};
    for (const [k, n] of Object.entries(CLIPS)) { const c = CH.clips[n]; if (!c) continue; const a = this.A[k] = this.mixer.clipAction(c); if (LOOP.has(k)) { a.play(); a.setEffectiveWeight(0); } else { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; } this.W[k] = 0; this.T[k] = 0; }
    this.T.idle = this.W.idle = 1; this.A.idle.setEffectiveWeight(1);
    this.fade = .2; this.one = null; this.bones = {};
    for (const n of ['upperarm.l', 'lowerarm.l', 'hand.l', 'upperarm.r', 'lowerarm.r', 'hand.r', 'head', 'chest', 'spine', 'hips', 'handslot.l', 'handslot.r', 'upperleg.l', 'upperleg.r', 'lowerleg.l', 'lowerleg.r']) this.bones[n] = m.getObjectByName(n.replace('.', ''));
    this.lefty = !!o.lefty; this.arms = null;   // { l: Vector3, r: Vector3, w }：うでの むき（キャラの なかの むき）
    this.phase = Math.random();
  }
  // くりかえす うごき（ふわっと きりかえ）
  set(name, fade = .2, ts = 1) { if (!this.A[name]) name = 'idle'; for (const k in this.T) this.T[k] = 0; this.T[name] = 1; this.fade = fade; this.A[name].timeScale = ts; this.cur = name; }
  // あるく・はしる（sp：0 とまる、.5 あるく、1 はしる）
  loco(sp, rate = 1) {
    for (const k in this.T) this.T[k] = 0; this.fade = .18; this.cur = 'loco';
    const s = Math.max(0, sp);
    if (s < .08) this.T.idle = 1;
    else if (s < .55) { const k = Math.min(1, s / .3); this.T.idle = 1 - k; this.T.walk = k; this.A.walk.timeScale = (.7 + s) * rate; }
    else { const k = Math.min(1, (s - .55) / .25); this.T.walk = 1 - k; this.T.run = k; this.A.run.timeScale = this.A.walk.timeScale = Math.min(1.6, .55 + s * .6) * rate; }
  }
  // むきを かえずに よこ・うしろへも うごく（vx,vz：せかいの はやさ、face：からだの むき、run：はしる はやさ）
  loco8(vx, vz, face, run) {
    for (const k in this.T) this.T[k] = 0; this.fade = .15; this.cur = 'loco8';
    const v = Math.hypot(vx, vz), f = vx * Math.sin(face) + vz * Math.cos(face), r = -vx * Math.cos(face) + vz * Math.sin(face);
    const s = Math.min(1, v / (run * .55)), af = Math.abs(f), ar = Math.abs(r), sum = af + ar || 1;
    const right = this.lefty ? 'sl' : 'sr', left = this.lefty ? 'sr' : 'sl';
    this.T.idle = 1 - s; this.T.run = f > 0 ? s * af / sum : 0; this.T.back = f < 0 ? s * af / sum : 0; this.T[right] = r > 0 ? s * ar / sum : 0; this.T[left] = r < 0 ? s * ar / sum : 0;
    const rate = Math.max(.6, Math.min(1.6, v / (run * .7)));
    for (const k of ['run', 'back', 'sl', 'sr']) this.A[k].timeScale = rate;
  }
  // 1かいだけの うごき
  once(name, o = {}) {
    const a = this.A[name]; if (!a) return 0;
    if (this.one && this.one.a !== a) this.one.a.stop();
    a.reset(); a.timeScale = o.ts || 1; a.time = o.t0 || 0; a.setEffectiveWeight(1); a.play();
    this.one = { a, name, w: this.one ? this.one.w : 0, fin: false, hold: !!o.hold, fi: o.fadeIn || .08, fo: o.fadeOut || .15, end: o.end || a.getClip().duration - .02 };
    return (a.getClip().duration - (o.t0 || 0)) / (o.ts || 1);
  }
  stopOnce() { if (this.one) this.one.fin = true; }
  busy() { return !!this.one && !this.one.fin; }
  update(dt) {
    const r = Math.min(1, dt / Math.max(.01, this.fade));
    let ow = 0;
    if (this.one) {
      const o = this.one;
      if (!o.hold && o.a.time >= o.end) o.fin = true;
      o.w = Math.max(0, Math.min(1, o.w + (o.fin ? -dt / o.fo : dt / o.fi)));
      if (o.fin && o.w <= 0) { o.a.stop(); this.one = null; } else { o.a.setEffectiveWeight(o.w); ow = o.w; }
    }
    for (const k in this.W) { if (!LOOP.has(k)) continue; this.W[k] += (this.T[k] - this.W[k]) * r; if (Math.abs(this.W[k] - this.T[k]) < .002) this.W[k] = this.T[k]; this.A[k].setEffectiveWeight(this.W[k] * (1 - ow)); }
    this.mixer.update(dt);
    if (this.arms && this.arms.w > 0) { this.model.updateMatrixWorld(true); for (const s of ['l', 'r']) if (this.arms[s]) { this.aim('upperarm.' + s, 'lowerarm.' + s, this.arms[s], this.arms.w); this.aim('lowerarm.' + s, 'hand.' + s, this.arms[s], this.arms.w); } }
  }
  // ほねを ある むきに むける（dir：キャラの なかの むき。+y うえ、+z まえ、+x キャラの ひだり）
  aim(bn, cn, dir, w) {
    const b = this.bones[bn], c = this.bones[cn]; if (!b || !c) return;
    b.getWorldPosition(_a); c.getWorldPosition(_b); _d.subVectors(_b, _a).normalize();
    this.model.getWorldQuaternion(_mq); const want = _b.copy(dir).normalize().applyQuaternion(_mq);
    _q.setFromUnitVectors(_d, want); _q.slerp(_q2.identity(), 1 - w);   // w だけ むける
    b.getWorldQuaternion(_q2); _q2.premultiply(_q);
    b.parent.getWorldQuaternion(_mq); b.quaternion.copy(_mq.invert().multiply(_q2)); b.updateMatrixWorld(true);
  }
  // てに もつ（handslot.r / handslot.l）
  hold(obj, side = 'r') { const h = this.bones['handslot.' + side]; if (h) h.add(obj); return h; }
}
export const makeChar = (model, o) => new Char(model, o);

// ---------- こうか（ひかり・ひばな・けむり・わ） ----------
function cTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export function makeFx(parent) {
  const glow = cTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const star = cTex(128, 128, (g) => { g.translate(64, 64); const r = g.createRadialGradient(0, 0, 0, 0, 0, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,220,.9)'); r.addColorStop(1, 'rgba(255,255,200,0)'); g.fillStyle = r; g.fillRect(-64, -64, 128, 128); g.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -4); g.lineTo(60, 0); g.lineTo(0, 4); g.fill(); } });
  const ringT = cTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 10, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.7, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const spr = (map, add = true) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); s.visible = false; parent.add(s); return s; };
  const FL = Array.from({ length: 4 }, () => ({ s: spr(star), t: 9, big: 1 }));
  const SP = Array.from({ length: 50 }, () => ({ s: spr(glow), life: 0, v: new THREE.Vector3(), g: 9 }));
  const pm = new THREE.MeshBasicMaterial({ color: '#e8e2d6', transparent: true, opacity: .7, depthWrite: false }), pg = new THREE.SphereGeometry(1, 8, 6);
  const PU = Array.from({ length: 36 }, () => { const m = new THREE.Mesh(pg, pm.clone()); m.visible = false; parent.add(m); return { m, life: 0, v: new THREE.Vector3(), k: 1 }; });
  const RG = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringT, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; parent.add(m); return { m, t: 9, big: 1 }; });
  let si = 0, pi = 0, ri = 0;
  const R = (a, b) => a + Math.random() * (b - a);
  return {
    // ピカッ＋ひばな
    impact(x, y, z, col = '#fff', big = 1) {
      const f = FL.find(q => q.t > .25) || FL[0]; f.t = 0; f.big = big; f.s.position.set(x, y, z); f.s.material.color.set(col); f.s.visible = true;
      this.sparks(x, y, z, col, Math.round(5 + big * 6), big);
    },
    sparks(x, y, z, col = '#fff', n = 8, big = 1, grav = 9) {
      for (let i = 0; i < n; i++) { const p = SP[si++ % SP.length]; p.life = R(.2, .4); p.g = grav; p.s.visible = true; p.s.material.color.set(col); p.s.position.set(x, y, z); p.v.set(R(-1, 1), R(-.2, 1), R(-1, 1)).normalize().multiplyScalar(R(2.5, 6) * (.6 + big * .4)); p.s.scale.setScalar(.07 + big * .03); }
    },
    // つちけむり
    puff(x, y, z, k = 1, col) {
      for (let i = 0; i < 3; i++) { const d = PU[pi++ % PU.length]; d.life = .5; d.m.visible = true; if (col) d.m.material.color.set(col); d.m.position.set(x + R(-.15, .15), y + .06, z + R(-.15, .15)); d.v.set(R(-.7, .7), R(.25, .7), R(-.7, .7)); d.k = k; d.m.scale.setScalar(.08 * k); }
    },
    // ちめんの わ
    ring(x, y, z, big = 1, col = '#fff') { const k = RG[ri++ % RG.length]; k.t = 0; k.big = big; k.m.visible = true; k.m.material.color.set(col); k.m.position.set(x, y + .02, z); },
    update(dt) {
      for (const f of FL) { if (f.t > .25) continue; f.t += dt; const k = f.t / .25; f.s.scale.setScalar((.5 + k * 1.6) * f.big); f.s.material.opacity = 1 - k; f.s.material.rotation = k; if (f.t > .25) f.s.visible = false; }
      for (const p of SP) { if (p.life <= 0) continue; p.life -= dt; p.v.y -= p.g * dt; p.s.position.addScaledVector(p.v, dt); p.s.material.opacity = Math.min(1, p.life * 5); if (p.life <= 0) p.s.visible = false; }
      for (const d of PU) { if (d.life <= 0) continue; d.life -= dt; d.m.position.addScaledVector(d.v, dt); d.m.scale.setScalar((.08 + (.5 - d.life) * .5) * d.k); d.m.material.opacity = .7 * d.life / .5; if (d.life <= 0) d.m.visible = false; }
      for (const k of RG) { if (k.t > .6) continue; k.t += dt; const e = k.t / .6; k.m.scale.setScalar((.3 + e * 1.4) * k.big); k.m.material.opacity = 1 - e; if (k.t > .6) k.m.visible = false; }
    },
  };
}

// ---------- カメラの ゆれ・ズーム（ふだんは つかわず、だいじな ときだけ） ----------
export function makeShake() {
  const S = { a: 0, z: 0, t: 0 };
  return {
    kick(a, z = 0) { S.a = Math.max(S.a, a); S.z = Math.max(S.z, z); },
    // cam の いちに ゆれを たす（よぶ まえに カメラを もとの いちに おくこと）。かえりちは ズーム りつ
    apply(cam, dt) {
      S.t += dt; S.a = Math.max(0, S.a - dt * 2.2); S.z = Math.max(0, S.z - dt * 1.5);
      if (S.a > 0) { const k = S.a * S.a; cam.position.x += Math.sin(S.t * 71) * k * .25; cam.position.y += Math.sin(S.t * 59 + 1) * k * .2; cam.position.z += Math.sin(S.t * 67 + 2) * k * .2; }
      return S.z;
    },
  };
}

// ---------- おと（ぜんぶ Web Audio で つくる） ----------
export function makeSnd() {
  const S = { ctx: null };
  const on = () => window.Kit && Kit.settings.sound;
  const R = (a, b) => a + Math.random() * (b - a);
  function init() {
    if (S.ctx) return S.ctx; const a = window.Kit && Kit.audio(); if (!a) return null; S.ctx = a;
    const comp = a.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(a.destination);
    S.out = a.createGain(); S.out.gain.value = .9; S.out.connect(comp);
    const len = Math.floor(a.sampleRate * 1.1), ir = a.createBuffer(2, len, a.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    S.rev = a.createConvolver(); S.rev.buffer = ir; S.revIn = a.createGain(); S.revIn.gain.value = .22; S.revIn.connect(S.rev); S.rev.connect(S.out);
    const nb = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; S.noise = nb;
    const pb = a.createBuffer(2, a.sampleRate * 4, a.sampleRate);
    for (let c = 0; c < 2; c++) { const d = pb.getChannelData(c); let b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b0 = .99765 * b0 + w * .099; b1 = .963 * b1 + w * .2965; b2 = .57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * .1848) * .18; } }
    S.pink = pb; S.claps = claps(a); return a;
  }
  function claps(a) {
    const sr = a.sampleRate, len = Math.floor(sr * 3.2), buf = a.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let n = 0; n < 900; n++) { const tt = Math.pow(Math.random(), 1.6) * 3, env = tt < .25 ? tt / .25 : Math.pow(1 - (tt - .25) / 2.75, 1.4); if (Math.random() > env) continue; const st = Math.floor(tt * sr), L = Math.floor(sr * R(.004, .012)), f = R(.15, .55), amp = R(.25, .7); let y = 0; for (let i = 0; i < L && st + i < len; i++) { const w = Math.random() * 2 - 1; y += (w - y) * f; d[st + i] += (w - y) * amp * Math.exp(-i / (L * .3)); } } }
    return buf;
  }
  function bus(vol, pan = 0, rev = .35) {
    const a = S.ctx, g = a.createGain(); g.gain.value = vol;
    if (a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); g.connect(p); p.connect(S.out); } else g.connect(S.out);
    const s = a.createGain(); s.gain.value = rev; g.connect(s); s.connect(S.revIn); return g;
  }
  function nsrc(t, dur, type, f, Q, out, env) { const a = S.ctx, s = a.createBufferSource(); s.buffer = S.noise; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = Q; const g = a.createGain(); env(g.gain, t); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 1.5, dur + .05); return fl; }
  function osc(t, dur, type, f0, f1, vol, out, att = .002) { const a = S.ctx, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02); }
  const ENV = (v, a, d) => (gp, t) => { gp.setValueAtTime(.0001, t); gp.exponentialRampToValueAtTime(v, t + a); gp.exponentialRampToValueAtTime(.0001, t + a + d); };
  const ok = () => on() && init();
  const now = () => S.ctx.currentTime;
  const api = {
    init, ok,
    // くつの キュッ
    squeak(vol = 1, pan = 0) { if (!ok()) return; const a = S.ctx, t = now(), out = bus(.16 * vol, pan); const o = a.createOscillator(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain(); o.type = 'sawtooth'; const f = R(1700, 2400); o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.25, t + .09); lfo.frequency.value = R(55, 80); lg.gain.value = 140; lfo.connect(lg); lg.connect(o.frequency); const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 3; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.5, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .11); o.connect(bp); bp.connect(g); g.connect(out); o.start(t); lfo.start(t); o.stop(t + .13); lfo.stop(t + .13); },
    // あしおと（kind：'grass' 'wood' 'stone'）
    step(kind = 'grass', vol = 1, pan = 0) { if (!ok()) return; const t = now(), out = bus(.3 * vol, pan, .15);
      if (kind === 'wood') { osc(t, .07, 'sine', R(180, 220), 110, .5, out); nsrc(t, .04, 'bandpass', 900, 2, out, ENV(.35, .002, .035)); }
      else if (kind === 'stone') { nsrc(t, .05, 'bandpass', R(1800, 2400), 1.2, out, ENV(.4, .001, .04)); osc(t, .04, 'sine', 320, 200, .25, out); }
      else nsrc(t, .09, 'highpass', R(2500, 3500), .7, out, ENV(.35, .01, .07)); },
    // ちゃくち の ドスッ
    land(vol = 1, kind = 'grass', pan = 0) { if (!ok()) return; const t = now(), out = bus(.6 * vol, pan, .25); osc(t, .16, 'sine', 120, 50, .8, out); nsrc(t, .12, 'lowpass', kind === 'wood' ? 1400 : 900, .8, out, ENV(.5, .003, .1)); if (kind === 'wood') osc(t, .09, 'triangle', 240, 160, .3, out); },
    // ジャンプの ふみきり
    hop(vol = 1, pan = 0) { if (!ok()) return; const t = now(), out = bus(.35 * vol, pan, .15); nsrc(t, .06, 'bandpass', 700, 1.5, out, ENV(.45, .002, .05)); },
    // ヒュッ
    whoosh(vol = 1, pan = 0, dur = .22) { if (!ok()) return; const t = now(), out = bus(.4 * vol, pan); const fl = nsrc(t, dur, 'bandpass', 400, 2.5, out, ENV(.7, dur * .3, dur * .65)); fl.frequency.exponentialRampToValueAtTime(2200, t + dur * .8); },
    // ボールを なげる・あてる
    thump(vol = 1, pan = 0) { if (!ok()) return; const t = now(), out = bus(.7 * vol, pan); osc(t, .12, 'sine', 160, 70, .7, out); nsrc(t, .07, 'bandpass', 1300, 1, out, ENV(.6, .001, .06)); },
    smack(vol = 1, pan = 0) { if (!ok()) return; const t = now(), out = bus(.8 * vol, pan); nsrc(t, .09, 'bandpass', 1700, .9, out, ENV(.9, .001, .08)); osc(t, .18, 'sine', 140, 55, .8, out); osc(t, .05, 'square', 600, 300, .12, out); },
    catchSnd(vol = 1, pan = 0) { if (!ok()) return; const t = now(), out = bus(.6 * vol, pan); osc(t, .1, 'sine', 230, 120, .6, out); nsrc(t, .05, 'lowpass', 1200, 1, out, ENV(.5, .002, .05)); },
    // ザブン
    splash(vol = 1, pan = 0) { if (!ok()) return; const t = now(), out = bus(.7 * vol, pan, .4); osc(t, .25, 'sine', 90, 40, .8, out, .005); const fl = nsrc(t, .9, 'lowpass', 3500, .6, out, ENV(.7, .01, .85)); fl.frequency.exponentialRampToValueAtTime(500, t + .8); for (let i = 0; i < 6; i++) osc(t + .1 + Math.random() * .5, .06, 'sine', R(700, 1500), R(1600, 2600), .12, out); },
    // はくしゅ
    applause(vol = 1) { if (!ok()) return; const a = S.ctx, s = a.createBufferSource(), g = a.createGain(), hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700; s.buffer = S.claps; s.playbackRate.value = R(.92, 1.08); g.gain.value = .55 * vol; s.connect(hp); hp.connect(g); g.connect(S.out); const sg = a.createGain(); sg.gain.value = .5; g.connect(sg); sg.connect(S.revIn); s.start(); },
    // みんなの「わー」「おおー」
    crowd(kind = 'wa', vol = 1) {
      if (!ok()) return; const a = S.ctx, t = now(), out = a.createGain(); out.gain.value = vol * .5; out.connect(S.out); const sg = a.createGain(); sg.gain.value = .8; out.connect(sg); sg.connect(S.revIn);
      const F = kind === 'oh' ? [[520, 6], [900, 7]] : [[750, 5], [1250, 6]], dur = kind === 'oh' ? 1.3 : 1.6;
      const fs = F.map(([f, q]) => { const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; bp.connect(out); return bp; });
      for (let i = 0; i < 14; i++) { const o = a.createOscillator(), g = a.createGain(), base = R(220, 380) * (kind === 'oh' ? .85 : 1); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * (kind === 'oh' ? 1.1 : .95), t); o.frequency.linearRampToValueAtTime(base * (kind === 'oh' ? .82 : 1.12), t + dur); const st = t + R(0, .18); g.gain.setValueAtTime(.0001, t); g.gain.setValueAtTime(.0001, st); g.gain.exponentialRampToValueAtTime(.05, st + .2); g.gain.exponentialRampToValueAtTime(.0001, st + dur * R(.7, 1)); o.connect(g); fs.forEach(f => g.connect(f)); o.start(t); o.stop(t + dur + .25); }
      nsrc(t, dur, 'bandpass', 1000, .8, out, ENV(.15, .25, dur - .3));
    },
    // ずっと ながれる おと（'crowd' ざわざわ・'river' 川・'jungle' 川＋とり・'park' かぜと とり）
    amb(kind) {
      if (!init()) return; const a = S.ctx;
      if (S.amb) { const m = S.amb; m.g.gain.linearRampToValueAtTime(0, a.currentTime + .6); setTimeout(() => { m.nodes.forEach(n => { try { n.stop(); } catch (e) { } }); clearInterval(m.iv); }, 700); S.amb = null; }
      if (!kind || !on()) return;
      const g = a.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(1, a.currentTime + 1.5); g.connect(S.out); const nodes = [];
      const bed = (f, Q, v) => { const s = a.createBufferSource(), bp = a.createBiquadFilter(), gg = a.createGain(); s.buffer = S.pink; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = Q; gg.gain.value = v; s.connect(bp); bp.connect(gg); gg.connect(g); s.start(0, Math.random() * 3); nodes.push(s); return gg; };
      if (kind === 'crowd') bed(650, .6, .09);
      if (kind === 'river' || kind === 'jungle') { bed(500, .5, .07); bed(2500, .7, .035); }
      if (kind === 'park') bed(350, .4, .04);
      let iv = 0;
      if (kind !== 'crowd') iv = setInterval(() => { if (!on() || Math.random() < .5) return; const t = now(), out = a.createGain(); out.gain.value = kind === 'jungle' ? .06 : .04; out.connect(g); const sg = a.createGain(); sg.gain.value = .6; out.connect(sg); sg.connect(S.revIn);
        const base = R(2200, 4200), n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) osc(t + i * R(.08, .14), R(.05, .1), 'sine', base * R(.9, 1.1), base * R(1.1, 1.4), .5, out, .01); }, 1400);
      S.amb = { g, nodes, iv };
    },
    hush(on) { if (S.amb) S.amb.g.gain.setTargetAtTime(on ? .4 : 1, S.ctx.currentTime, .4); },
    // ファンファーレ（かんたんな ゴールの おと）
    fanfare(vol = 1) { if (!ok()) return; const t = now(), out = bus(.25 * vol, 0, .4); [523, 659, 784, 1047].forEach((f, i) => { osc(t + i * .11, .3, 'triangle', f, 0, .5, out, .01); osc(t + i * .11, .3, 'square', f * 2, 0, .06, out, .01); }); },
  };
  return api;
}
