// Episode 4 "Dompet" (77.4 s): fully 3D. Models + PBR maps come from Blender (bpy), lighting from an HDRI, characters are rigged 3D figures with IK arms.
// No canvas drawing: captions are burned afterwards from an ASS file.
import * as THREE from 'three';
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makeLook} from '/cartoon/look.js';

const DUR = 77.36;
const L = makeLook({bg: '#bcd8f0', fog: '#e6e4d2', fogDensity: 0.0065, exposure: 1.0, focus: 3.0, blur: 3.2, bloom: [0.3, 0.55, 0.9], seed: 77, lineWidth: 0.0});
const {scene, camera, smooth, at, paint} = L;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ramp = (t, a, b) => smooth(at(t, a, b));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const GONE = [0, -50, 0];

// ===================== assets: baked PBR maps, GLB models, HDRI =====================
const TLd = new THREE.TextureLoader();
const loadT = (url, srgb, rep, wrap = THREE.MirroredRepeatWrapping) => new Promise((res, rej) => TLd.load(url, t => { t.wrapS = t.wrapT = wrap; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(rep[0], rep[1]); res(t); }, undefined, e => rej(new Error('tex ' + url))));
async function pbr(name, rep = [1, 1], o = {}) {
  const [map, roughnessMap, normalMap] = await Promise.all([loadT(`/scene/tex/${name}_color.png`, true, rep), loadT(`/scene/tex/${name}_rough.png`, false, rep), loadT(`/scene/tex/${name}_normal.png`, false, rep)]);
  return new THREE.MeshStandardMaterial({map, roughnessMap, normalMap, normalScale: new THREE.Vector2(o.n ?? 1, o.n ?? 1), roughness: 1, metalness: o.metal ?? 0, color: o.tint ?? '#ffffff'});
}
const gltf = new GLTFLoader();
const loadGLB = url => new Promise((res, rej) => gltf.load(url, g => res(g.scene), undefined, e => rej(new Error('glb ' + url + ' ' + e))));
const imgMat = async (url, o = {}) => new THREE.MeshStandardMaterial({map: await loadT(url, true, [1, 1], THREE.ClampToEdgeWrapping), roughness: o.r ?? 0.6, ...o.extra});

const MAT = {
  plaster: await pbr('plaster', [1, 1], {n: 0.8, tint: '#fff2dc'}), plaster_trim: await pbr('plaster', [1, 1], {n: 0.6, tint: '#ffffff'}), plinth: await pbr('plaster', [1, 1], {n: 0.8, tint: '#9a8c78'}),
  roof_tile: await pbr('roof_tile', [1, 1], {n: 1.2}), tile: await pbr('ceramic_tile', [1, 1], {n: 0.8, tint: '#ead2a0'}), wood: await pbr('wood_planks', [1, 1], {n: 1.0, tint: '#ffe3c8'}),
  bark: await pbr('bark', [1, 1], {n: 1.2}), bamboo: await pbr('bamboo', [1, 1], {n: 0.8}), leather: await pbr('leather', [1, 1], {n: 0.8}),
  metal_dark: new THREE.MeshStandardMaterial({color: '#202024', metalness: 0.7, roughness: 0.4}), chrome: new THREE.MeshStandardMaterial({color: '#d6d8dc', metalness: 1, roughness: 0.12}),
  paint: new THREE.MeshPhysicalMaterial({color: '#b3120f', metalness: 0.2, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08}), rubber: new THREE.MeshStandardMaterial({color: '#0c0c0d', roughness: 0.92}),
  seat: new THREE.MeshStandardMaterial({color: '#0b0b0c', roughness: 0.65}), light: new THREE.MeshStandardMaterial({color: '#fff3c8', emissive: '#ffd890', emissiveIntensity: 1.2, roughness: 0.2}),
  tail: new THREE.MeshStandardMaterial({color: '#d01010', emissive: '#ff1010', emissiveIntensity: 1.0, roughness: 0.3}), plate: new THREE.MeshStandardMaterial({color: '#ebebe4', roughness: 0.5}),
  glass: new THREE.MeshPhysicalMaterial({color: '#bfe0f2', roughness: 0.04, metalness: 0, transmission: 0, transparent: true, opacity: 0.3, envMapIntensity: 1.5}),
  vent: new THREE.MeshStandardMaterial({color: '#333', roughness: 0.6}), thread: new THREE.MeshStandardMaterial({color: '#e6d3a0', roughness: 0.8}),
  coconut: new THREE.MeshStandardMaterial({color: '#5b4018', roughness: 0.8}), pot: await pbr('dirt', [1, 1], {tint: '#d28a5a'}), leaf: new THREE.MeshStandardMaterial({color: '#3f8f3a', roughness: 0.7, side: THREE.DoubleSide}),
  frond: new THREE.MeshStandardMaterial({map: await loadT('/scene/tex/frond.png', true, [1, 1], THREE.ClampToEdgeWrapping), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.75, color: '#bfe8a0'}),
  cash: await imgMat('/scene/tex/cash_color.png'), cash_edge: await imgMat('/scene/tex/cash_edge_color.png'), ktp: await imgMat('/scene/tex/ktp_color.png', {r: 0.4}),
};
function dress(obj, tint) {
  obj.traverse(m => { if (!m.isMesh) return; const n = m.name.replace(/\.\d+$/, ''); let mm = MAT[n] || m.material; if (tint && n === 'plaster') { mm = mm.clone(); mm.color.set(tint); } m.material = mm; m.castShadow = n !== 'glass' && n !== 'frond' ? true : n === 'frond'; m.receiveShadow = true; });
  return obj;
}
const M = {};
for (const n of ['motor', 'wheel', 'house', 'wallet_closed', 'wallet_open', 'fence', 'bench', 'pot', 'palm_a', 'palm_b', 'palm_c']) M[n] = await loadGLB(`/scene/models/${n}.glb`);
const inst = (name, x, y, z, ry = 0, s = 1, tint) => { const o = dress(M[name].clone(true), tint); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); scene.add(o); return o; };

const pm = new THREE.PMREMGenerator(L.renderer);
const exr = u => new Promise((res, rej) => new EXRLoader().load(u, t => { t.mapping = THREE.EquirectangularReflectionMapping; res(t); }, undefined, e => rej(new Error('exr ' + u))));
const hdriDay = await exr('/scene/env/sky.exr'), hdriGold = await exr('/scene/env/dawn.exr');
const envDay = pm.fromEquirectangular(hdriDay).texture, envGold = pm.fromEquirectangular(hdriGold).texture;
scene.background = hdriDay; scene.environment = envDay; scene.backgroundRotation.y = 2.2; scene.environmentRotation.y = 2.2;

// ===================== the village =====================
const groundM = await pbr('grass', [70, 50], {n: 0.8}), laneM = await pbr('dirt', [30, 2.2], {n: 1.1, tint: '#d9b79a'}), fieldM = await pbr('grass', [20, 10], {tint: '#c9ea8a', n: 0.6});
const plane = (w, h, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
plane(300, 200, groundM, 0, -0.02, -60); plane(140, 5.4, laneM, 5, 0.0, 0); plane(140, 1.6, laneM, 5, 0.001, -3.9);
plane(120, 40, fieldM, 0, 0.002, 28); plane(80, 30, fieldM, -40, 0.002, -42);
const houseX = [-39, -31, -23, -15, -7, 1, 9, 17, 25, 33, 41, 49], tints = ['#fff2dc', '#e0f0de', '#fbe3c4', '#efe9d6', '#dde9ef', '#f4dccb'];
houseX.forEach((x, i) => { if (x === 33) return; inst('house', x, 0, -9.5, 0, 1, tints[i % 6]); });
const OLD = inst('house', 33, 0, -9.5, 0, 1, '#f6ecd0');
for (let x = -46; x <= 58; x += 2) { if (x >= 30 && x <= 36) continue; inst('fence', x, 0, -3.4); }
for (const [x, z, n, s] of [[-26, -6, 'palm_a', 1], [-12, -6.4, 'palm_b', 1.1], [4, -6.2, 'palm_c', 1], [13, -6, 'palm_a', 1.1], [22, -6.4, 'palm_b', 1], [29.5, -6.2, 'palm_c', 0.95], [38, -6.3, 'palm_a', 1.05], [46, -6.3, 'palm_b', 1], [-18, 6, 'palm_c', 1.1], [0, 8, 'palm_a', 1], [18, 7, 'palm_b', 1.1], [36, 6.5, 'palm_c', 1], [-34, 7, 'palm_b', 1], [50, 8, 'palm_a', 1]]) { const o = inst(n, x, 0, z, Math.random() * 6, s); o.userData.sway = Math.random() * 6; (window.__palms ??= []).push(o); }
for (const [x, z] of [[-35, -4.6], [-20.4, -4.9], [-1, -4.7], [12, -4.6], [27, -4.8], [41, -4.7]]) inst('pot', x, 0, z, 0, 1.2);
inst('bench', 35.2, 0.12, -5.3, 0, 1.0);
// power poles + sagging wires
const poleM = new THREE.MeshStandardMaterial({color: '#8d8a85', roughness: 0.9}), wireM = new THREE.MeshBasicMaterial({color: '#18181b'});
for (let i = 0; i < 9; i++) { const x = -38 + i * 12; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.4, 10), poleM); p.position.set(x, 3.7, -2.4); p.castShadow = true; scene.add(p); const a = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.0), poleM); a.position.set(x, 7.0, -2.4); scene.add(a); }
for (const dz of [-0.8, 0, 0.8]) for (let i = 0; i < 8; i++) { const x0 = -38 + i * 12, pts = []; for (let k = 0; k <= 14; k++) { const u = k / 14; pts.push(V(x0 + u * 12, 7.0 - Math.sin(u * Math.PI) * 0.9, -2.4 + dz)); } scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.012, 4), wireM)); }
// distant hills
for (const [x, w, c] of [[-60, 90, '#7ea878'], [10, 110, '#8ab588'], [80, 80, '#77a373']]) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.MeshStandardMaterial({color: c, roughness: 1})); h.scale.set(w, 16, 14); h.position.set(x, -3, -95); scene.add(h); }
// the old man's door (hinged, built here so it can swing) and the dark hall behind it
const DOORX = 33 - 1.2, DOORZ = -9.5 + 2.3 + 0.02;
const hall = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.25), new THREE.MeshStandardMaterial({color: '#1b1612', roughness: 1})); hall.position.set(DOORX, 1.12, DOORZ - 0.05); scene.add(hall);
const doorPivot = new THREE.Group(); doorPivot.position.set(DOORX - 0.6, 0, DOORZ + 0.03); scene.add(doorPivot);
{ const dm = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.2, 0.06), await pbr('wood_planks', [0.6, 1], {n: 1.0, tint: '#d9a77a'})); dm.position.set(0.59, 1.1, 0); dm.castShadow = true; doorPivot.add(dm); const kb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshStandardMaterial({color: '#c9a24a', metalness: 1, roughness: 0.3})); kb.position.set(1.05, 1.0, 0.06); doorPivot.add(kb); }

// ===================== props that move =====================
const bike = new THREE.Group(); scene.add(bike); bike.add(dress(M.motor.clone(true)));
const wheels = [0.58, -0.58].map(x => { const w = dress(M.wheel.clone(true)); w.position.set(x, 0.27, 0); bike.add(w); return w; });
const wallet = {closed: dress(M.wallet_closed.clone(true)), open: dress(M.wallet_open.clone(true))}; scene.add(wallet.closed, wallet.open);
const lunasM = new THREE.MeshStandardMaterial({map: await loadT('/scene/tex/lunas.png', true, [1, 1], THREE.ClampToEdgeWrapping), roughness: 0.6, side: THREE.DoubleSide});
const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), lunasM); banner.castShadow = true; scene.add(banner);
// dust puffs behind the bike
const puffs = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({color: '#c9b393', roughness: 1, transparent: true, opacity: 0})); m.userData = {t0: -99}; scene.add(m); puffs.push(m); }
let puffI = 0, lastPuff = 0;
// life: hens, a cat on the fence, birds
function makeHen(x, z, ry) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); const mt = new THREE.MeshStandardMaterial({color: '#e8e0cf', roughness: 0.9}), rd = new THREE.MeshStandardMaterial({color: '#c4331f', roughness: 0.7}), by = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), mt); by.scale.set(1.1, 0.9, 1.4); by.position.y = 0.22; g.add(by); const hd = new THREE.Group(); hd.position.set(0, 0.34, 0.16); g.add(hd); const h = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), mt); hd.add(h); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 8), new THREE.MeshStandardMaterial({color: '#e0a020'})); bk.rotation.x = Math.PI / 2; bk.position.z = 0.07; hd.add(bk); const cm = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), rd); cm.position.y = 0.06; hd.add(cm); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 8), mt); tl.rotation.x = -2.2; tl.position.set(0, 0.28, -0.18); g.add(tl); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), new THREE.MeshStandardMaterial({color: '#d29a2a'})); l.position.set(s * 0.05, 0.07, 0); g.add(l); } g.traverse(o => { o.castShadow = true; }); g.userData = {hd, x0: x, z0: z, ry}; return g; }
const hens = [makeHen(-10, 1.9, 0.4), makeHen(-9, 2.3, 2.2), makeHen(21, 2.0, 1.2), makeHen(37, -2.2, 3.5), makeHen(-27, 1.6, 0.8)];
const cat = new THREE.Group(); { const c = new THREE.MeshStandardMaterial({color: '#e39a4b', roughness: 1}); const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), c); b.scale.set(1.3, 1, 1); b.position.y = 0.13; cat.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), c); h.position.set(0.17, 0.25, 0); cat.add(h); for (const z of [-0.04, 0.04]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 8), c); e.position.set(0.19, 0.34, z); cat.add(e); } const tg = new THREE.Group(); tg.position.set(-0.17, 0.1, 0); cat.add(tg); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.3, 8), c); t.position.set(-0.12, 0.05, 0); t.rotation.z = 1.1; tg.add(t); cat.userData.tail = tg; cat.traverse(o => { o.castShadow = true; }); cat.position.set(-4.0, 0.9, -3.4); cat.rotation.y = 0.5; scene.add(cat); }
const birds = []; for (let i = 0; i < 7; i++) { const g = new THREE.Group(), mt = new THREE.MeshBasicMaterial({color: '#1a1a1c'}); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.015, 0.12), mt); w.position.x = s * 0.25; const pv = new THREE.Group(); pv.add(w); g.add(pv); g.userData['w' + s] = pv; } g.userData.o = i; scene.add(g); birds.push(g); }
const leaves = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.1), new THREE.MeshStandardMaterial({color: i % 3 ? '#8fb23c' : '#c9a23a', side: THREE.DoubleSide, roughness: 0.8})); m.userData = {x: -40 + Math.random() * 110, z: -5 + Math.random() * 10, y0: 1 + Math.random() * 4, s: Math.random() * 6}; scene.add(m); leaves.push(m); }

// ===================== characters (3D figures with IK arms and walk cycles) =====================
function makeChar(o) {
  o = Object.assign({skin: '#c8946a', top: '#4a6fa5', pants: '#3a3a44', shoe: '#1e1e22', hair: '#1a1410', hairStyle: 'short', scale: 1, head: 1.0, glasses: false, stache: false, hijab: null, sarong: null, jacket: null, brow: '#1a1410'}, o);
  const g = new THREE.Group(); scene.add(g);
  const MS = (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: m});
  const skin = MS(o.skin, 0.5), top = MS(o.top, 0.85), pants = MS(o.pants, 0.9), shoe = MS(o.shoe, 0.55), hairM = MS(o.hair, 0.55), dark = MS('#15110f', 0.4);
  const mesh = (geo, mat, p, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const body = new THREE.Group(); body.position.y = 0.78; g.add(body);
  const torso = mesh(new THREE.CapsuleGeometry(0.16, 0.34, 6, 18), top, [0, 0.3, 0], body); torso.scale.set(1.05, 1, 0.8);
  if (o.jacket) { mesh(new THREE.BoxGeometry(0.33, 0.035, 0.27), MS(o.jacket, 0.4), [0, 0.2, 0], body).scale.set(1, 1, 1); mesh(new THREE.BoxGeometry(0.33, 0.035, 0.27), MS(o.jacket, 0.4), [0, 0.42, 0], body); }
  if (o.sarong) mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.62, 24, 1, true), new THREE.MeshStandardMaterial({color: o.sarong, roughness: 0.9, side: THREE.DoubleSide}), [0, -0.22, 0], body).scale.set(1, 1, 0.85);
  const chest = new THREE.Group(); chest.position.set(0, 0.5, 0); body.add(chest);
  mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 12), skin, [0, 0.15, 0], chest);
  const head = new THREE.Group(); head.position.set(0, 0.4, 0); chest.add(head);
  const hs = o.head, skull = mesh(new THREE.SphereGeometry(0.22 * hs, 36, 28), skin, [0, 0, 0], head); skull.scale.set(1, 1.06, 0.98);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.045 * hs, 12, 10), skin, [s * 0.215 * hs, 0, 0], head).scale.set(0.5, 1, 0.8);
  mesh(new THREE.SphereGeometry(0.03 * hs, 12, 10), skin, [0, -0.015, 0.215 * hs], head);
  const eyes = [], lids = [], brows = [];
  for (const s of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(s * 0.083 * hs, 0.035, 0.185 * hs); head.add(eg); const sc = mesh(new THREE.SphereGeometry(0.043 * hs, 18, 14), MS('#f6f3ec', 0.25), [0, 0, 0], eg); sc.scale.set(1, 1, 0.6);
    const pu = mesh(new THREE.SphereGeometry(0.023 * hs, 14, 10), dark, [0, 0, 0.022 * hs], eg); eyes.push(pu);
    const lid = mesh(new THREE.SphereGeometry(0.047 * hs, 16, 12), skin, [0, 0, 0.004], eg); lid.scale.set(1, 0.05, 0.7); lids.push(lid);
    const br = mesh(new THREE.BoxGeometry(0.075 * hs, 0.016 * hs, 0.014), MS(o.brow, 0.6), [s * 0.083 * hs, 0.105 * hs, 0.195 * hs], head); brows.push(br);
    if (o.glasses) { const ring = mesh(new THREE.TorusGeometry(0.056 * hs, 0.005, 8, 28), MS('#2a2220', 0.3, 0.6), [0, 0, 0.03 * hs], eg); }
  }
  if (o.glasses) mesh(new THREE.BoxGeometry(0.05 * hs, 0.006, 0.006), MS('#2a2220', 0.3, 0.6), [0, 0.04, 0.215 * hs], head);
  const mouth = new THREE.Group(); mouth.position.set(0, -0.082 * hs, 0.195 * hs); head.add(mouth);
  const arc = mesh(new THREE.TorusGeometry(0.05 * hs, 0.0075, 8, 24, Math.PI), MS('#5a2b24', 0.5), [0, 0.0, 0], mouth); arc.rotation.z = Math.PI;
  const gape = mesh(new THREE.SphereGeometry(0.045 * hs, 14, 10), MS('#3a1512', 0.6), [0, -0.01, -0.01], mouth); gape.scale.set(1, 0.01, 0.5);
  if (o.stache) { const st = mesh(new THREE.CapsuleGeometry(0.014 * hs, 0.07 * hs, 4, 10), hairM, [0, -0.055 * hs, 0.208 * hs], head); st.rotation.z = Math.PI / 2; }
  if (o.beard) { const bd = mesh(new THREE.SphereGeometry(0.1 * hs, 18, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), hairM, [0, -0.1 * hs, 0.1 * hs], head); bd.scale.set(1, 0.7, 0.9); }
  const tears = [mesh(new THREE.SphereGeometry(0.012 * hs, 8, 6), MS('#cfe9ff', 0.05), [-0.09 * hs, -0.03, 0.2 * hs], head), mesh(new THREE.SphereGeometry(0.012 * hs, 8, 6), MS('#cfe9ff', 0.05), [0.09 * hs, -0.03, 0.2 * hs], head)]; tears.forEach(t => { t.visible = false; });
  const hairMake = {
    short: () => { const h = mesh(new THREE.SphereGeometry(0.232 * hs, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), hairM, [0, 0.01, -0.01], head); h.rotation.x = -0.25; },
    gray: () => { const h = mesh(new THREE.SphereGeometry(0.232 * hs, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.46), MS('#d6d6d2', 0.6), [0, 0.01, -0.02], head); h.rotation.x = -0.35; },
    peci: () => { const c = mesh(new THREE.CylinderGeometry(0.17 * hs, 0.19 * hs, 0.13 * hs, 28), MS('#161412', 0.9), [0, 0.185 * hs, -0.01], head); c.rotation.x = -0.12; mesh(new THREE.SphereGeometry(0.2 * hs, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.35), MS('#d6d6d2', 0.7), [0, 0.02, -0.04], head).rotation.x = -0.5; },
    bald: () => { const h = mesh(new THREE.SphereGeometry(0.228 * hs, 24, 14, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.2), MS('#cfcfca', 0.7), [0, 0, -0.04], head); },
    hijab: () => { const hj = MS(o.hijab, 0.8); const back = mesh(new THREE.SphereGeometry(0.265 * hs, 32, 24), hj, [0, 0.0, -0.045], head); back.scale.set(1, 1.08, 1); const rim = mesh(new THREE.TorusGeometry(0.188 * hs, 0.034 * hs, 14, 40), hj, [0, 0.005, 0.12 * hs], head); rim.scale.set(0.95, 1.12, 1); const drape = mesh(new THREE.SphereGeometry(0.29 * hs, 24, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), hj, [0, -0.08, -0.02], chest); drape.scale.set(1, 0.9, 0.9); drape.position.y = 0.2; },
    ponytail: () => { gm(); function gm() { const h = mesh(new THREE.SphereGeometry(0.232 * hs, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), hairM, [0, 0.01, -0.01], head); h.rotation.x = -0.25; mesh(new THREE.SphereGeometry(0.07 * hs, 14, 10), hairM, [0, 0.0, -0.24 * hs], head); } },
  };
  hairMake[o.hairStyle]();
  // arms: shoulder -> elbow -> hand; legs: hip -> knee -> foot
  const arms = [-1, 1].map(s => {
    const sh = new THREE.Group(); sh.position.set(s * 0.2, 0.06, 0); chest.add(sh); mesh(new THREE.SphereGeometry(0.055, 14, 10), top, [0, 0, 0], sh);
    mesh(new THREE.CapsuleGeometry(0.043, 0.22, 5, 12), top, [0, -0.15, 0], sh);
    const el = new THREE.Group(); el.position.set(0, -0.3, 0); sh.add(el); mesh(new THREE.SphereGeometry(0.042, 12, 8), skin, [0, 0, 0], el); mesh(new THREE.CapsuleGeometry(0.037, 0.2, 5, 12), skin, [0, -0.14, 0], el);
    const hand = mesh(new THREE.SphereGeometry(0.05, 14, 10), skin, [0, -0.3, 0], el); hand.scale.set(0.85, 1.1, 0.7);
    return {sh, el, hand, a: 0.3, b: 0.3, side: s};
  });
  const legs = [-1, 1].map(s => {
    const hp = new THREE.Group(); hp.position.set(s * 0.09, 0.0, 0); body.add(hp); mesh(new THREE.CapsuleGeometry(0.062, 0.26, 5, 12), pants, [0, -0.19, 0], hp);
    const kn = new THREE.Group(); kn.position.set(0, -0.38, 0); hp.add(kn); mesh(new THREE.CapsuleGeometry(0.052, 0.27, 5, 12), pants, [0, -0.19, 0], kn);
    const ft = mesh(new THREE.BoxGeometry(0.1, 0.07, 0.22), shoe, [0, -0.4, 0.05], kn); ft.geometry.translate(0, 0, 0);
    return {hp, kn};
  });
  g.scale.setScalar(o.scale);
  const C = {g, body, chest, head, arms, legs, eyes, lids, brows, mouth, arc, gape, tears, hs, o};
  C.hand = s => { g.updateMatrixWorld(true); return arms[s > 0 ? 1 : 0].hand.getWorldPosition(new THREE.Vector3()); };
  return C;
}
function ik(g, arm, target) {
  g.updateMatrixWorld(true);
  const S = arm.sh.getWorldPosition(new THREE.Vector3()), sc = g.scale.x, a = arm.a * sc, b = arm.b * sc;
  const d = target.clone().sub(S); let dist = d.length(); const mx = a + b - 0.004; const T = target.clone(); if (dist > mx) { d.setLength(mx); T.copy(S).add(d); dist = mx; } dist = Math.max(dist, 0.1 * sc);
  const dir = d.clone().normalize(), al = Math.acos(clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1));
  const gq = g.getWorldQuaternion(new THREE.Quaternion()); let pole = V(arm.side * 0.7, -1, -0.5).applyQuaternion(gq); pole.sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const E = S.clone().add(dir.clone().multiplyScalar(a * Math.cos(al))).add(pole.multiplyScalar(a * Math.sin(al)));
  const pq = arm.sh.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  arm.sh.quaternion.setFromUnitVectors(V(0, -1, 0), E.clone().sub(S).normalize().applyQuaternion(pq)); arm.sh.updateMatrixWorld(true);
  const sq = arm.sh.getWorldQuaternion(new THREE.Quaternion()).invert();
  arm.el.quaternion.setFromUnitVectors(V(0, -1, 0), T.clone().sub(E).normalize().applyQuaternion(sq));
}
// pose: pos [x,y,z] (ground), heading, walk phase + amp, ride/crouch 0..1, lean, head {yaw,pitch,roll}, arms {r:[x,y,z]|null, l:...}, face {brow,lid,smile,open,eye:[x,y],tears}, hold (override swings)
function pose(C, p) {
  const o = Object.assign({pos: [0, 0, 0], heading: 0, walk: 0, amp: 0, ride: 0, crouch: 0, lean: 0, sway: 0, headYaw: 0, headPitch: 0, headRoll: 0, armR: null, armL: null, brow: 0, lid: 1, smile: 0.2, open: 0, eye: [0, 0], tears: false, shake: 0, armSwing: 1}, p);
  const {g, body, chest, head, arms, legs} = C;
  g.position.set(...o.pos); g.rotation.y = o.heading;
  const ph = o.walk, bob = o.amp * Math.abs(Math.sin(ph)) * 0.03;
  body.position.y = 0.78 - bob - o.crouch * 0.4 + (o.ride ? -0.0 : 0); body.position.x = 0; body.rotation.set(o.lean + o.crouch * 0.35 + o.amp * 0.05, o.amp * Math.sin(ph) * 0.1, o.sway + o.amp * Math.sin(ph) * 0.03);
  chest.rotation.set(o.crouch * 0.25, -o.amp * Math.sin(ph) * 0.12, 0); head.rotation.set(o.headPitch - o.lean * 0.6 - o.crouch * 0.4, o.headYaw, o.headRoll);
  legs.forEach((lg, i) => {
    const s = i ? 1 : -1, sp = Math.sin(ph + (i ? Math.PI : 0)), kn = Math.max(0, Math.sin(ph + (i ? Math.PI : 0) + 0.9));
    const wk = o.amp * 0.62, k = o.amp * 0.95;
    lg.hp.rotation.set(-sp * wk - o.ride * 1.4 - o.crouch * 1.45, 0, s * (0.03 + o.ride * 0.12)); lg.kn.rotation.set(kn * k + o.ride * 1.45 + o.crouch * 1.9, 0, 0);
  });
  const ap = [o.armL, o.armR];
  arms.forEach((a, i) => {
    const tgt = ap[i];
    if (tgt) ik(g, a, V(...tgt));
    else { const sw = Math.sin(ph + (i ? 0 : Math.PI)) * o.amp * 0.55 * o.armSwing; a.sh.quaternion.setFromEuler(new THREE.Euler(sw + 0.04, 0, a.side * 0.1)); a.el.quaternion.setFromEuler(new THREE.Euler(-0.18 - Math.max(0, -sw) * 0.8 - o.amp * 0.15, 0, 0)); }
  });
  // face
  C.lids.forEach(l => { l.scale.set(1, lerp(1.0, 0.05, clamp(o.lid)), 0.7); l.visible = o.lid < 0.97; });
  C.eyes.forEach(e => { e.position.x = o.eye[0] * 0.02; e.position.y = o.eye[1] * 0.015; });
  C.brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = s * o.brow * 0.45 * -1 + 0; b.position.y = (0.105 + o.brow * 0.012 + (o.lid < 0.5 ? -0.015 : 0)) * C.hs; });
  C.arc.scale.y = Math.abs(o.smile) < 0.03 ? 0.03 : o.smile; C.gape.scale.set(1, 0.01 + o.open * 0.9, 0.5); C.gape.position.y = -0.01 - o.open * 0.02;
  C.tears.forEach((t, i) => { t.visible = o.tears; if (o.tears) t.position.y = -0.03 - ((performance.now ? 0 : 0) + (C.tearT || 0) * 0.1 + i * 0.4) % 0.12; });
  g.updateMatrixWorld(true);
}
const harto = makeChar({skin: '#b9825a', top: '#2e7d4f', pants: '#2b2f3a', hairStyle: 'peci', stache: true, jacket: '#e0e6e0', scale: 1.0}), tua = makeChar({skin: '#c49a76', top: '#8a6a4a', pants: '#3b3226', hairStyle: 'gray', glasses: true, sarong: '#5a3d2b', scale: 0.96, stache: false, beard: true, hair: '#d6d6d2', brow: '#9a9a96'});
const r1 = makeChar({skin: '#cf9b74', top: '#c0507a', pants: '#3a3a44', hairStyle: 'hijab', hijab: '#e7c1d3', scale: 0.93}), r2 = makeChar({skin: '#b88660', top: '#cdbf9a', pants: '#2f3a52', hairStyle: 'short', scale: 1.0}), r3 = makeChar({skin: '#c8946a', top: '#d0792b', pants: '#2b3446', hairStyle: 'short', scale: 0.98});
const w4 = makeChar({skin: '#c18d63', top: '#3a6aa8', pants: '#262a33', hairStyle: 'short', scale: 1.02, glasses: true}), w5 = makeChar({skin: '#cb9b76', top: '#7b4f9e', pants: '#35323d', hairStyle: 'hijab', hijab: '#4f8a68', scale: 0.92}), w6 = makeChar({skin: '#c99870', top: '#d8c25a', pants: '#44403a', hairStyle: 'short', scale: 0.7, head: 1.15}), w7 = makeChar({skin: '#b98560', top: '#9c3a35', pants: '#2b2b30', hairStyle: 'peci', scale: 1.04, stache: true});
const ALLC = [harto, tua, r1, r2, r3, w4, w5, w6, w7];

// ===================== timeline =====================
const blink = (t, off = 0, every = 3.3) => ((t + off) % every) < 0.11 ? 0.0 : 1;
const breathe = (t, a = 0.012) => Math.sin(t * 1.9) * a;
const WP = [-19.6, 0, 1.25];                       // where the wallet lies
function bikeX(T) {
  const e = (u) => u * u * (3 - 2 * u), seg = (a, b, x0, x1) => lerp(x0, x1, e(clamp((T - a) / (b - a))));
  if (T < 5.6) return -38 + 17 * (1 - Math.pow(1 - T / 5.6, 2));
  if (T < 29.6) return -21; if (T < 31.4) return seg(29.6, 31.4, -21, -14); if (T < 32.5) return -14; if (T < 33.4) return seg(32.5, 33.4, -14, -6);
  if (T < 34.4) return -6; if (T < 36.4) return seg(34.4, 36.4, -6, 2.4); if (T < 37.7) return lerp(2.4, 4.4, 1 - Math.pow(1 - clamp((T - 36.4) / 1.3), 2)); if (T < 38.4) return 4.4;
  if (T < 41.6) return seg(38.4, 41.6, 4.4, 29); return 29;
}
const bikeZ = T => T < 29.6 ? 0.0 : T < 34.4 ? -1.0 + (T > 31 && T < 32.5 ? 0 : 0) : T < 41.6 ? -0.8 : -0.8;
const moving = T => (T < 5.6) || (T > 29.7 && T < 31.4) || (T > 32.5 && T < 33.4) || (T > 34.4 && T < 37.5) || (T > 38.4 && T < 41.6);
function harA(T) {   // Pak Harto
  const bx = bikeX(T), bz = bikeZ(T);
  const mounted = T < 5.7 || (T > 29.2 && T < 41.8);
  if (mounted) {
    const mt = T > 29.2 && T < 29.8 ? ramp(T, 29.2, 29.8) : 1, dm = T > 41.5 ? 1 - ramp(T, 41.7, 42.3) : 1;
    const wipe = T > 34.5 && T < 36 ? [bx + 0.15, 1.5 + 0.04 * Math.sin(T * 8), bz + 0.2 + 0.05 * Math.sin(T * 8)] : null;
    const tankLook = T > 36.4 && T < 38.2;
    const hb = [bx + 0.42, 0.95, bz];
    const rest = T > 31.4 && T < 32.5 || T > 33.4 && T < 34.4;
    const talk = rest ? Math.abs(Math.sin(T * 7)) * 0.5 : 0;
    return {pos: [bx - 0.14, -0.06 - (1 - mt) * 0.9 + (moving(T) ? Math.sin(T * 9) * 0.008 : 0), bz], heading: Math.PI / 2 * (rest ? 0.2 : 1) + (rest ? 0.8 : 0), ride: mt * (rest ? 0.8 : 1), lean: 0.08 + (T > 38.4 && T < 41.6 ? 0.1 : 0), armR: wipe ?? [bx + 0.43, 0.94, bz + 0.17], armL: [bx + 0.43, 0.94, bz - 0.17], headYaw: tankLook ? 0.0 : (rest ? -0.9 : 0), headPitch: tankLook ? 0.7 : (T < 5.0 ? 0 : 0.0), smile: T > 38.5 ? -0.1 : 0.3, lid: blink(T), brow: T > 34.4 && T < 38 ? 0.6 : 0, tears: false, open: talk, eye: [0, tankLook ? -1 : 0]};
  }
  if (T < 6.4) return {pos: [bx + 0.1 - 0.2 * ramp(T, 5.7, 6.2), -0.06 * (1 - ramp(T, 5.7, 6.0)), 0.3 * ramp(T, 5.7, 6.4)], heading: lerp(Math.PI / 2, 0.15, ramp(T, 5.7, 6.4)), lean: 0.05, brow: 0.8, smile: 0, lid: blink(T), headYaw: 0.4, eye: [-1, -1]};
  if (T < 8.4) { const w = ramp(T, 6.4, 8.2); const x = lerp(bx - 0.3, WP[0] - 0.1, w), z = lerp(0.3, 0.7, w); const wl = moving(T) ? 1 : 0; return {pos: [x, 0, z], heading: lerp(0.4, 0.1, w), walk: T * 8.5, amp: w < 0.98 ? 1 : 0, lean: 0.1, headPitch: 0.35, brow: 0.5, smile: 0.05, lid: blink(T), eye: [0, -1]}; }
  if (T < 9.8) { const c = ramp(T, 8.4, 9.1) * (1 - ramp(T, 9.3, 9.8)); return {pos: [WP[0] - 0.1, 0, 0.75], heading: 0.1, crouch: c, lean: 0.1, headPitch: 0.4, armR: T < 9.5 ? [WP[0] + 0.05, 0.12 + 0.35 * ramp(T, 9.1, 9.7), WP[2]] : null, armL: T < 9.5 ? [WP[0] - 0.05, 0.12 + 0.3 * ramp(T, 9.2, 9.7), WP[2] - 0.05] : null, smile: 0.0, brow: 0.5, lid: blink(T), eye: [0, -1]}; }
  // standing with the wallet in both hands, facing the camera
  const hold = [WP[0] - 0.1, 1.06, 1.28], sh = T > 20.8 && T < 24.3 ? Math.sin(T * 38) * 0.012 : 0;
  const base = {pos: [WP[0] - 0.1, 0, 0.75], heading: 0.12 + 0.05 * Math.sin(T * 0.8), lean: 0.03, headPitch: 0.2, armR: [hold[0] + 0.07 + sh, hold[1] + sh, hold[2]], armL: [hold[0] - 0.07 - sh, hold[1] - sh * 0.5, hold[2]], lid: blink(T), smile: 0.1, brow: 0, eye: [0, -1], sway: breathe(T)};
  if (T < 11.1) return {...base, headPitch: 0.45, brow: 0.9, smile: 0.05};
  if (T < 15.8) return {...base, headPitch: 0.35, brow: 1.0, lid: 1, smile: 0.35 * (T > 13.7 ? 0 : 1), open: T > 12.0 && T < 12.5 ? 0.5 : 0, eye: [Math.sin(T * 2) * 0.5, -1]};
  if (T < 20.8) { const lk = ramp(T, 16.0, 16.8) * (1 - ramp(T, 19.0, 19.8)); return {...base, headYaw: -0.95 * lk, headPitch: 0.05, armR: [hold[0] + 0.07, hold[1] + 0.02, hold[2]], brow: 0.4, smile: -0.35, eye: [-1 * lk, 0], heading: 0.12 - 0.4 * lk}; }
  if (T < 25.2) return {...base, headPitch: 0.5 + 0.05 * Math.sin(T * 3), brow: 1.0, smile: -0.5, lid: T > 23.4 && T < 23.6 ? 0.2 : 1, eye: [0, -1], tears: false, open: 0.0};
  if (T < 27.4) { const cl = ramp(T, 25.2, 26.2); return {...base, headPitch: 0.3, brow: 0.2, smile: -0.1, armR: [hold[0] + 0.07, hold[1] - 0.12 * cl, hold[2] + 0.02], armL: [hold[0] - 0.07, hold[1] - 0.12 * cl, hold[2] + 0.02], eye: [0, -1]}; }
  if (T < 29.3) { const nod = Math.sin((T - 28.3) * 9) * 0.18 * (T > 28.3 ? 1 : 0); return {...base, headPitch: 0.1 + nod, brow: -0.8, smile: -0.3, open: T > 28.4 && T < 29.2 ? 0.35 + 0.3 * Math.abs(Math.sin(T * 12)) : 0, armR: [hold[0] + 0.07, hold[1] + 0.12, hold[2] - 0.1], armL: [hold[0] - 0.07, hold[1] + 0.12, hold[2] - 0.1], lean: 0.06, eye: [0, 0]}; }
  return {...base, pos: [WP[0] - 0.1 + 0.5 * ramp(T, 29.2, 29.6), 0, 0.75 - 0.6 * ramp(T, 29.2, 29.6)], heading: lerp(0.1, Math.PI / 2, ramp(T, 29.2, 29.6)), armR: null, armL: null, walk: T * 9, amp: 1};
}
function harC(T) {   // from the moment he leaves the bike at the old house
  const bx = 29, bz = -0.8;
  const w1 = ramp(T, 41.7, 44.0), P0 = [28.5, 0, -1.4];
  const stand = [32.9, 0, -5.5];
  const path = [[28.4, -1.4], [30.5, -2.6], [32.0, -4.3], [32.9, -5.5]];
  const tt = clamp((T - 41.8) / (44.5 - 41.8)), seg = Math.min(2, Math.floor(tt * 3)), u = tt * 3 - seg, A = path[seg], B = path[seg + 1];
  const pos = T < 44.6 ? [lerp(A[0], B[0], u), 0, lerp(A[1], B[1], u)] : stand;
  const walking = T > 41.8 && T < 44.5;
  const near = T >= 44.6;
  const talkO = (T > 53.2 && T < 56) ? Math.abs(Math.sin(T * 6)) * 0.4 : 0;
  const base = {pos, heading: walking ? 0.5 : -0.5, walk: T * 8.5, amp: walking ? 1 : 0, lean: walking ? 0.1 : 0.02, lid: blink(T, 0.4), smile: 0.25, brow: 0.3, sway: breathe(T), headYaw: near ? 0.3 : 0, eye: [near ? -1 : 0, 0], open: talkO};
  const give = ramp(T, 53.3, 54.4) * (1 - ramp(T, 55.0, 55.6)), held = [lerp(32.4, 32.4, 1), 1.12, -5.2];
  if (T < 53.2) return {...base, armR: null, armL: null, brow: T > 47 && T < 52 ? 0.9 : 0.3, smile: T > 47 && T < 52 ? -0.1 : 0.2};
  if (T < 56.2) return {...base, heading: -0.7, smile: 0.4, armR: [lerp(32.95, 32.2, give) , 1.1 + 0.05 * give, lerp(-5.15, -5.75, give)], armL: [lerp(32.8, 32.15, give) , 1.1 + 0.05 * give, lerp(-5.15, -5.75, give)], headYaw: 0.2};
  if (T < 59.0) { const h = ramp(T, 56.4, 57.4); return {...base, pos: [lerp(32.9, 32.55, h), 0, lerp(-5.5, -5.55, h)], heading: lerp(-0.7, -0.3, h), smile: 0.6, brow: 0.5, tears: false, armR: [32.1 - 0.0, 1.25, -5.95], armL: [32.0, 1.3, -5.65], headRoll: 0.15, eye: [0, 0], lid: T > 58 ? 0.3 : 1}; }
  // later: cheering with the neighbours
  return {...base, pos: [lerp(32.55, 35.5, ramp(T, 60.6, 62.0)), 0, lerp(-5.55, -3.0, ramp(T, 60.6, 62.0))], heading: lerp(-0.3, 0.3, ramp(T, 60.6, 62.0)), walk: T * 8, amp: T < 62.0 ? 1 : 0, smile: 0.9, brow: 0.6, open: 0.3, armR: T > 62.4 ? [35.7, 1.9 + 0.2 * Math.abs(Math.sin(T * 3.4)), -3.0] : null, armL: T > 63.0 ? [35.3, 1.1 + 0.1 * Math.sin(T * 5), -2.5] : null, lid: 1};
}
const harto_pose = T => T < 41.8 ? harA(T) : harC(T);
function tuaPose(T) {
  const open = ramp(T, 42.9, 43.8), dx = DOORX;
  if (T < 43.2) return {pos: [dx - 0.1, 0, -8.1], heading: 0, lid: 1, smile: 0, brow: 0.2, _hide: true};
  const step = ramp(T, 43.4, 45.0), pos = [lerp(dx, dx + 0.15, step), 0, lerp(-8.4, -6.3, step)];
  const walk = T > 43.3 && T < 45.1 ? 1 : 0;
  const base = {pos, heading: lerp(0, 0.2, step) + (T > 56.5 ? 0.3 : 0), walk: T * 7.5, amp: walk * 0.7, lid: blink(T, 0.8, 2.9), smile: -0.45, brow: 0.9, tears: T > 44.4 && T < 57, sway: breathe(T, 0.014), tearsT: 0};
  tua.tearT = T;
  if (T < 47.7) return {...base, smile: -0.3, eye: [0, 0], armR: T > 45 ? [dx + 0.12, 1.15, -6.2] : null, armL: T > 45.6 ? [dx - 0.1, 1.15, -6.15] : null, open: T > 45 && T < 46 ? 0.2 : 0};
  if (T < 52.0) { const k = Math.sin(T * 9); return {...base, smile: -0.5, brow: 1.0, open: 0.25 + 0.35 * Math.abs(Math.sin(T * 10)), headRoll: 0.1 * Math.sin(T * 1.7), armR: [dx + 0.05 + 0.04 * k, 1.12 + 0.05 * Math.abs(k), -6.0], armL: [dx - 0.08 - 0.03 * k, 1.1 + 0.04 * Math.abs(k), -6.0], eye: [0.6, -0.5], lean: 0.04}; }
  if (T < 53.2) return {...base, smile: -0.2, brow: 0.8, armR: [dx + 0.05, 1.1, -6.0], armL: [dx - 0.05, 1.1, -6.0]};
  if (T < 56.2) { const rc = ramp(T, 54.6, 55.5); return {...base, smile: 0.1 + 0.7 * rc, brow: 0.8, armR: [lerp(dx + 0.1, 32.5, 0), 1.12, lerp(-6.0, -5.75, 0.8)], armL: [dx - 0.05, 1.12, -5.8], eye: [0.7, -0.5], lid: 1, tears: true};}
  if (T < 59.0) { const h = ramp(T, 56.4, 57.4); return {...base, pos: [lerp(dx + 0.15, 32.05, h), 0, -6.15], heading: lerp(0.2, 0.9, h), smile: 0.7, brow: 0.9, armR: [32.6, 1.3, -5.7], armL: [32.55, 1.15, -5.9], headRoll: -0.12, lid: T > 57.5 ? 0.15 : 1, tears: true}; }
  return {...base, pos: [lerp(32.05, 34.5, ramp(T, 60.8, 62.0)), 0, lerp(-6.15, -3.6, ramp(T, 60.8, 62.0))], heading: lerp(0.9, 0.1, ramp(T, 60.8, 62.0)), walk: T * 7, amp: T < 62.0 ? 0.8 : 0, smile: 0.9, brow: 0.5, tears: false, armR: T > 63.2 ? [34.7, 1.4 + 0.1 * Math.sin(T * 4), -3.5] : null, armL: T > 63.8 ? [34.3, 1.2, -3.3] : null, open: T > 62 ? 0.25 : 0};
}
const GATE = {r1: [-15.2, 0, -3.0], r2: [-6.6, 0, -3.0]};
function residentPose(T, who) {
  const s = who === 'r1' ? [30.6, 33.7, -15.2] : [32.6, 34.8, -6.6], x = s[2];
  const here = ramp(T, s[0] - 0.8, s[0]) * (1 - ramp(T, s[1] + 0.2, s[1] + 1.0)); if (here < 0.02) return {pos: GONE, heading: 0};
  const talking = T > s[0] + 0.3 && T < s[1] - 0.3, shk = talking && T > s[0] + 1.0 ? Math.sin((T - s[0]) * 7) * 0.4 : 0;
  const base = {pos: [x + (1 - here) * 0.8, 0, -3.15 - 0.0], heading: 0.35 + (who === 'r1' ? 0.3 : -0.3), walk: T * 7, amp: here < 0.97 ? 0.8 : 0, lid: blink(T, who === 'r1' ? 0 : 0.5), smile: 0.1, brow: 0.2, headYaw: shk, sway: breathe(T), open: talking ? Math.abs(Math.sin(T * 8)) * 0.35 : 0};
  if (who === 'r1') return {...base, armR: talking ? [x + 0.25, 1.1 + 0.1 * Math.sin(T * 4), -2.75] : null, smile: -0.2};
  return {...base, armR: talking ? [x + 0.45, 1.25 + 0.04 * Math.sin(T * 5), -2.8] : null, armL: talking ? [x - 0.45, 1.25, -2.8] : null, smile: -0.2, lean: 0.03};
}
function crowdPose(T, i) {
  // neighbours gather in front of the old man's gate for the last scene
  const base = [[34.6, -1.0], [35.9, -2.1], [37.2, -1.1], [33.4, -2.3], [38.4, -2.4]][i], from = [[44, -2.4], [43, -1.2], [46, -2.0], [24, -1.5], [47, -1.6]][i];
  const a = ramp(T, 60.6 + i * 0.25, 63.0 + i * 0.25); if (T < 60.5) return {pos: GONE, heading: 0};
  const pos = [lerp(from[0], base[0], a), 0, lerp(from[1], base[1], a)], arriving = a < 0.98;
  const bounce = T > 64 ? Math.abs(Math.sin(T * 3.4 + i)) : 0;
  return {pos, heading: arriving ? (from[0] > base[0] ? -Math.PI / 2 : Math.PI / 2) : 0.35 * (i % 2 ? 1 : -1) + 0.2, walk: T * 8 + i, amp: arriving ? 1 : 0, smile: arriving ? 0.3 : 0.9, brow: 0.5, open: arriving ? 0 : 0.4 * bounce, lid: blink(T, i * 0.6), sway: breathe(T + i),
    armR: !arriving && T > 64.2 ? [pos[0] + 0.25, 1.85 + 0.2 * bounce + (i % 2) * 0.1, pos[2]] : null, armL: !arriving && T > 64.8 + i * 0.2 ? [pos[0] - 0.22, 1.2 + 0.08 * Math.sin(T * 6 + i), pos[2] + 0.35] : null, lean: 0.02};
}
let curLook = V(-30, 1, 0);

// ===================== world each frame =====================
const sun = new THREE.DirectionalLight('#fff0d0', 2.2); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, {left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 90}); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#dcecff', '#8a7a5a', 0.15); scene.add(hemi);
const KEY = [[0, 0.62, '#ffe7c4'], [28, 0.95, '#fff2d8'], [38, 0.8, '#fff0d0'], [42, 0.4, '#ffc98a'], [52, 0.3, '#ffb36b'], [60.5, 0.22, '#ffa860'], [63.3, 0.6, '#ffe7c4'], [77.4, 0.72, '#fff0d0']];
function light(T) {
  let i = 0; while (i < KEY.length - 2 && T >= KEY[i + 1][0]) i++;
  const a = KEY[i], b = KEY[i + 1], k = clamp((T - a[0]) / (b[0] - a[0])); const el = lerp(a[1], b[1], k), col = new THREE.Color(a[2]).lerp(new THREE.Color(b[2]), k);
  const az = 0.9; sun.target.position.copy(curLook); sun.position.set(curLook.x + Math.cos(el) * 30 * Math.sin(az) + 14, curLook.y + Math.sin(el) * 34, curLook.z + Math.cos(el) * 30 * Math.cos(az) + 12);
  sun.color.copy(col); sun.intensity = lerp(2.4, 1.9, clamp(1 - el));
  const gold = (T > 40 && T < 62.2) ? 1 : 0, dip = 1 - 0.85 * (Math.sin(Math.PI * clamp((T - 39.2) / 1.8)) * (T < 41 ? 1 : 0) + Math.sin(Math.PI * clamp((T - 61.4) / 2.2)) * (T > 61.4 ? 1 : 0));
  scene.background = gold ? hdriGold : hdriDay; scene.environment = gold ? envGold : envDay; scene.environmentIntensity = (gold ? 0.7 : 0.55) * Math.max(0.12, dip); scene.backgroundIntensity = (gold ? 0.9 : 1.0) * Math.max(0.12, dip);
  scene.backgroundRotation.y = scene.environmentRotation.y = gold ? 0.5 : 2.2; L.renderer.toneMappingExposure = gold ? 1.0 : 1.02;
  scene.fog.color.set(gold ? '#f0d5ad' : '#dcdccc');
}
function world(T) {
  light(T);
  // bike + wheels
  const bx = bikeX(T), bz = bikeZ(T); bike.position.set(bx, 0, bz); const mv = moving(T);
  bike.position.y = mv ? Math.sin(T * 9) * 0.004 : 0; const spin = mv ? (T < 5.6 ? 3.4 * (1 - T / 5.6) : T > 38.4 && T < 41.6 ? 8 : 5) / 0.27 : 0;
  bike.userData.ph = (bike.userData.ph || 0) + 0; wheels.forEach(w => { w.rotation.z -= spin / 30; });
  bike.rotation.z = (T > 36.4 && T < 37.7) ? Math.sin(T * 25) * 0.004 : 0;
  // wallet states
  const W = wallet; W.closed.visible = W.open.visible = false;
  const hh = harto_pose(T), taking = T > 53.4 && T < 56.4;
  let wp = null, open = false;
  if (T < 9.7) { wp = [WP[0], 0.012, WP[2]]; W.closed.rotation.set(-Math.PI / 2, 0, 0.4); W.closed.visible = true; W.closed.position.set(...wp); }
  else if (T < 57.6) {
    const hold = T < 53.4 ? [WP[0] - 0.1, 1.06, 1.28] : T < 55.2 ? [lerp(32.4, 32.2, 0.5), 1.12, -5.45] : [32.15, 1.1, -5.8];
    const p = T < 10.4 ? [WP[0] - 0.1, lerp(0.35, 1.06, ramp(T, 9.7, 10.2)), lerp(1.25, 1.28, ramp(T, 9.7, 10.2))] : T < 25.4 ? hold : T < 27.4 ? hold : (T < 53.4 ? hold : hold);
    open = T >= 10.4 && T < 25.5;
    const m = open ? W.open : W.closed; m.visible = true; m.position.set(...p); m.rotation.set(-0.55, 0.0, 0.0); m.scale.setScalar(1.4);
    if (T < 29.4 && T > 11) m.rotation.set(-0.6 + 0.04 * Math.sin(T * 2), 0.06 * Math.sin(T * 1.3), 0);
  }
  // banner on the paid-off motor (next morning)
  banner.visible = T > 63.8; if (banner.visible) { banner.position.set(34.0, 1.45, -1.2); banner.rotation.y = 0.15; banner.scale.setScalar(1.1 + 0.02 * Math.sin(T * 2)); banner.position.y = 1.55 + 0.02 * Math.sin(T * 2.3); }
  // dust puffs when riding fast
  if (mv && T - lastPuff > 0.07 && (T < 5.6 || (T > 38.4 && T < 41.6) || (T > 29.7 && T < 31.4))) { const p = puffs[puffI++ % puffs.length]; p.userData = {t0: T, x: bx - 0.7, z: bz + (Math.random() - 0.5) * 0.3}; lastPuff = T; }
  for (const p of puffs) { const a = T - p.userData.t0; if (a < 0 || a > 1.4) { p.material.opacity = 0; continue; } p.position.set(p.userData.x - a * 0.4, 0.15 + a * 0.35, p.userData.z); p.scale.setScalar(0.6 + a * 2.2); p.material.opacity = 0.28 * (1 - a / 1.4); }
  // sputtering smoke when the tank is nearly empty
  // living things
  hens.forEach((h, i) => { const k = T * 0.6 + i * 2; h.position.x = h.userData.x0 + Math.sin(k) * 0.5; h.position.z = h.userData.z0 + Math.cos(k * 0.7) * 0.3; h.rotation.y = Math.atan2(Math.cos(k) * 0.5, -Math.sin(k * 0.7) * 0.21) ; h.userData.hd.rotation.x = (Math.sin(T * 3 + i * 5) > 0.55 ? 0.9 : 0.0); });
  cat.userData.tail.rotation.z = 0.5 * Math.sin(T * 2.3); cat.rotation.y = 0.5 + 0.12 * Math.sin(T * 0.5); cat.position.y = 0.9 + 0.003 * Math.sin(T * 2.2);
  birds.forEach((b, i) => { const sp = 3.2 + i * 0.2, x = -50 + ((T * sp + i * 11) % 130), y = 11 + Math.sin(T * 0.5 + i) * 1.5 + i * 0.6, z = -22 - i * 1.5; b.position.set(x, y, z); const f = Math.sin(T * 9 + i) * 0.6; b.userData.w1.rotation.z = f; b.userData['w-1'].rotation.z = -f; });
  leaves.forEach(m => { const u = m.userData, tt = T * 0.5 + u.s; m.position.set(u.x + Math.sin(tt * 1.3) * 1.4 + T * 0.35 % 6, ((u.y0 - (T * 0.25 + u.s) % 5) + 5) % 5 + 0.1, u.z + Math.cos(tt) * 0.8); m.rotation.set(tt * 2, tt * 1.4, tt); });
  (window.__palms || []).forEach(p => { p.rotation.z = Math.sin(T * 0.8 + p.userData.sway) * 0.012; p.rotation.x = Math.cos(T * 0.6 + p.userData.sway) * 0.008; });
  // old man's door
  const open2 = ramp(T, 42.8, 43.7) * (1 - 0.0); doorPivot.rotation.y = -1.45 * open2 * (T < 70 ? 1 : 1);
}

// ===================== camera =====================
const CW = [
  {t: 0.0, p: [-33, 1.4, 4.8], l: [-31, 0.9, 0]}, {t: 2.2, p: [-27.5, 1.1, 3.6], l: [-26.5, 0.95, 0]}, {t: 4.5, p: [-22.8, 1.5, 4.2], l: [-22.2, 0.95, 0]}, {t: 5.6, p: [-21.2, 1.3, 3.9], l: [-20.6, 0.9, 0.6]},
  {t: 7.2, p: [-19.00, 1.45, 5.50], l: [-19.7, 0.7, 1.1]}, {t: 8.7, p: [-18.60, 1.10, 4.90], l: [-19.6, 0.45, 1.1]}, {t: 10.5, p: [-18.50, 1.40, 4.80], l: [-19.7, 1.1, 1.3]},
  {t: 12.6, p: [-18.65, 1.35, 4.45], l: [-19.7, 1.1, 1.3]}, {t: 14.8, p: [-18.30, 1.50, 5.10], l: [-19.7, 1.15, 1.3]}, {t: 17.6, p: [-20.50, 1.50, 5.90], l: [-20.9, 0.85, 0.3]},
  {t: 20.2, p: [-18.60, 1.45, 5.30], l: [-19.7, 1.2, 1.3]}, {t: 23.6, p: [-18.70, 1.60, 4.80], l: [-19.7, 1.4, 1.3]}, {t: 26.6, p: [-18.70, 1.40, 4.60], l: [-19.7, 1.1, 1.3]}, {t: 28.8, p: [-18.30, 1.65, 5.40], l: [-19.7, 1.3, 1.2]},
  {t: 30.2, p: [-17.2, 1.5, 5.0], l: [-18.2, 0.95, 0]}, {t: 31.4, p: [-12.0, 1.5, 3.9], l: [-13.5, 1.1, -1.6]}, {t: 32.4, p: [-12.4, 1.4, 3.5], l: [-14.4, 1.2, -2.0]}, {t: 33.6, p: [-8.8, 1.4, 3.8], l: [-8.0, 1.1, -1.8]},
  {t: 34.4, p: [-4.6, 1.4, 3.6], l: [-6.2, 1.2, -2.0]}, {t: 35.2, p: [-2.3, 1.45, 3.3], l: [-2.0, 1.4, -0.8]}, {t: 36.8, p: [2.6, 1.2, 2.9], l: [3.6, 0.9, -0.8]}, {t: 38.2, p: [6.0, 1.5, 3.6], l: [5.6, 1.0, -0.8]},
  {t: 39.6, p: [15.0, 1.4, 4.6], l: [17.0, 1.1, -1.0]}, {t: 41.4, p: [26.0, 1.5, 4.0], l: [29.0, 1.1, -1.2]}, {t: 42.8, p: [29.6, 1.6, 2.4], l: [31.5, 1.4, -5.0]},
  {t: 44.2, p: [31.2, 1.8, -1.8], l: [31.8, 1.5, -6.6]}, {t: 46.2, p: [34.6, 1.7, -2.9], l: [32.2, 1.5, -6.3]}, {t: 48.5, p: [30.3, 1.65, -3.2], l: [31.7, 1.55, -6.3]}, {t: 52.4, p: [33.6, 1.55, -3.7], l: [32.7, 1.45, -5.9]},
  {t: 54.5, p: [32.6, 1.2, -3.9], l: [32.2, 1.1, -5.7]}, {t: 57.0, p: [32.1, 1.6, -2.3], l: [32.3, 1.45, -5.9]}, {t: 59.6, p: [33.9, 1.7, -1.4], l: [32.3, 1.5, -6.0]},
  {t: 61.5, p: [36.4, 2.3, 2.4], l: [34.0, 1.1, -3.0]}, {t: 64.0, p: [34.6, 1.7, 3.8], l: [35.0, 1.2, -2.2]}, {t: 67.0, p: [38.4, 1.6, 2.8], l: [35.5, 1.3, -2.3]}, {t: 70.0, p: [32.2, 1.5, 2.6], l: [35.0, 1.3, -2.2]},
  {t: 73.6, p: [34.0, 2.4, 6.0], l: [34.8, 1.5, -2.8]}, {t: 77.36, p: [38.0, 7.0, 18.0], l: [33.0, 2.2, -5.0]},
];
function pathAt(W, t) {
  let i = 0; while (i < W.length - 2 && t >= W[i + 1].t) i++;
  const a = W[i], b = W[i + 1], p0 = W[Math.max(0, i - 1)], p3 = W[Math.min(W.length - 1, i + 2)], dt = b.t - a.t, u = clamp((t - a.t) / dt);
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const one = key => a[key].map((_, j) => { const ma = (b[key][j] - p0[key][j]) / ((b.t - p0.t) || 1), mb = (p3[key][j] - a[key][j]) / ((p3.t - a.t) || 1); return h00 * a[key][j] + h10 * dt * ma + h01 * b[key][j] + h11 * dt * mb; });
  return [one('p'), one('l')];
}
function take(T) {
  const [p, l] = pathAt(CW, T), s = (k, f) => Math.sin(T * f + k) * 0.0035;
  camera.position.set(p[0] + s(0, 1.7), p[1] + s(1, 2.3), p[2] + s(2, 1.3)); camera.lookAt(...l); curLook = V(...l);
  world(T);
  const poses = [[harto, harto_pose(T)], [tua, tuaPose(T)], [r1, residentPose(T, 'r1')], [r2, residentPose(T, 'r2')], [r3, {pos: GONE}], [w4, crowdPose(T, 0)], [w5, crowdPose(T, 1)], [w6, crowdPose(T, 2)], [w7, crowdPose(T, 3)]];
  for (const [c, p] of poses) { const hide = p._hide || (p.pos && p.pos[1] < -40); c.g.visible = !hide; if (!hide) pose(c, p); }
  r3.g.visible = false;
  // extra neighbours reuse r3 for the fifth cheerer
  const q = crowdPose(T, 4); if (q.pos[1] > -40) { r3.g.visible = true; pose(r3, q); }
}
L.play({seconds: DUR, fade: 0.0, captions: [], world: () => {}, shots: [{from: 0, to: DUR, fade: 0.0, zoom: {start: 0.97, creep: 0.03, punches: []}, focusOn: () => curLook, camera: (t, k) => take(t)}]});
