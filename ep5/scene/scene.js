// Episode 5 "Nasi Uduk Bu Lastri" (63.6 s): 3D world from Blender GLB/PBR + HDRI, characters are 2D cut-outs drawn with Python (PIL). No canvas.
import * as THREE from 'three';
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makeLook} from '/cartoon/look.js';

const DUR = 63.56;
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
for (const n of ['house', 'fence', 'pot', 'palm_a', 'palm_b', 'palm_c']) M[n] = await loadGLB(`/scene/models/${n}.glb`);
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
houseX.forEach((x, i) => { if (x === -15) return; inst('house', x, 0, -9.5, 0, 1, tints[i % 6]); });
const OLD = inst('house', -15, 0, -9.5, 0, 1, '#f6ecd0');
for (let x = -46; x <= 58; x += 2) { if (x >= -17 && x <= -13) continue; inst('fence', x, 0, -3.4); }
for (const [x, z, n, s] of [[-26, -6, 'palm_a', 1], [-12, -6.4, 'palm_b', 1.1], [4, -6.2, 'palm_c', 1], [13, -6, 'palm_a', 1.1], [22, -6.4, 'palm_b', 1], [29.5, -6.2, 'palm_c', 0.95], [38, -6.3, 'palm_a', 1.05], [46, -6.3, 'palm_b', 1], [-18, 6, 'palm_c', 1.1], [0, 8, 'palm_a', 1], [18, 7, 'palm_b', 1.1], [36, 6.5, 'palm_c', 1], [-34, 7, 'palm_b', 1], [50, 8, 'palm_a', 1]]) { const o = inst(n, x, 0, z, Math.random() * 6, s); o.userData.sway = Math.random() * 6; (window.__palms ??= []).push(o); }
for (const [x, z] of [[-35, -4.6], [-20.4, -4.9], [-1, -4.7], [12, -4.6], [27, -4.8], [41, -4.7]]) inst('pot', x, 0, z, 0, 1.2);

// power poles + sagging wires
const poleM = new THREE.MeshStandardMaterial({color: '#8d8a85', roughness: 0.9}), wireM = new THREE.MeshBasicMaterial({color: '#18181b'});
for (let i = 0; i < 9; i++) { const x = -36 + i * 12; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.4, 10), poleM); p.position.set(x, 3.7, -4.4); p.castShadow = true; scene.add(p); const a = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 2.0), poleM); a.position.set(x, 7.0, -4.4); scene.add(a); }
for (const dz of [-0.8, 0, 0.8]) for (let i = 0; i < 8; i++) { const x0 = -36 + i * 12, pts = []; for (let k = 0; k <= 14; k++) { const u = k / 14; pts.push(V(x0 + u * 12, 7.0 - Math.sin(u * Math.PI) * 0.9, -4.4 + dz)); } scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.012, 4), wireM)); }
// distant hills
for (const [x, w, c] of [[-60, 90, '#7ea878'], [10, 110, '#8ab588'], [80, 80, '#77a373']]) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.MeshStandardMaterial({color: c, roughness: 1})); h.scale.set(w, 16, 14); h.position.set(x, -3, -95); scene.add(h); }
// the old man's door (hinged, built here so it can swing) and the dark hall behind it
const DOORX = -15 - 1.2, DOORZ = -9.5 + 2.3 + 0.02;
const hall = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.25), new THREE.MeshStandardMaterial({color: '#1b1612', roughness: 1})); hall.position.set(DOORX, 1.12, DOORZ - 0.05); scene.add(hall);
const doorPivot = new THREE.Group(); doorPivot.position.set(DOORX - 0.6, 0, DOORZ + 0.03); scene.add(doorPivot);
{ const dm = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.2, 0.06), await pbr('wood_planks', [0.6, 1], {n: 1.0, tint: '#d9a77a'})); dm.position.set(0.59, 1.1, 0); dm.castShadow = true; doorPivot.add(dm); const kb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), new THREE.MeshStandardMaterial({color: '#c9a24a', metalness: 1, roughness: 0.3})); kb.position.set(1.05, 1.0, 0.06); doorPivot.add(kb); }

// ===================== props that move =====================
// dust puffs behind the bike
// life: hens, a cat on the fence, birds
function makeHen(x, z, ry) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); const mt = new THREE.MeshStandardMaterial({color: '#e8e0cf', roughness: 0.9}), rd = new THREE.MeshStandardMaterial({color: '#c4331f', roughness: 0.7}), by = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), mt); by.scale.set(1.1, 0.9, 1.4); by.position.y = 0.22; g.add(by); const hd = new THREE.Group(); hd.position.set(0, 0.34, 0.16); g.add(hd); const h = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), mt); hd.add(h); const bk = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 8), new THREE.MeshStandardMaterial({color: '#e0a020'})); bk.rotation.x = Math.PI / 2; bk.position.z = 0.07; hd.add(bk); const cm = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), rd); cm.position.y = 0.06; hd.add(cm); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 8), mt); tl.rotation.x = -2.2; tl.position.set(0, 0.28, -0.18); g.add(tl); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), new THREE.MeshStandardMaterial({color: '#d29a2a'})); l.position.set(s * 0.05, 0.07, 0); g.add(l); } g.traverse(o => { o.castShadow = true; }); g.userData = {hd, x0: x, z0: z, ry}; return g; }
const hens = [makeHen(-21, 2.2, 0.4), makeHen(-20, 2.6, 2.2), makeHen(-3.5, 2.0, 1.2), makeHen(-2.6, 2.4, 3.5), makeHen(-28, 1.8, 0.8)];
const cat = new THREE.Group(); { const c = new THREE.MeshStandardMaterial({color: '#e39a4b', roughness: 1}); const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), c); b.scale.set(1.3, 1, 1); b.position.y = 0.13; cat.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), c); h.position.set(0.17, 0.25, 0); cat.add(h); for (const z of [-0.04, 0.04]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.06, 8), c); e.position.set(0.19, 0.34, z); cat.add(e); } const tg = new THREE.Group(); tg.position.set(-0.17, 0.1, 0); cat.add(tg); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.3, 8), c); t.position.set(-0.12, 0.05, 0); t.rotation.z = 1.1; tg.add(t); cat.userData.tail = tg; cat.traverse(o => { o.castShadow = true; }); cat.position.set(-3.2, 0.9, -3.4); cat.rotation.y = 0.5; scene.add(cat); }
const birds = []; for (let i = 0; i < 7; i++) { const g = new THREE.Group(), mt = new THREE.MeshBasicMaterial({color: '#1a1a1c'}); for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.015, 0.12), mt); w.position.x = s * 0.25; const pv = new THREE.Group(); pv.add(w); g.add(pv); g.userData['w' + s] = pv; } g.userData.o = i; scene.add(g); birds.push(g); }
const leaves = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.1), new THREE.MeshStandardMaterial({color: i % 3 ? '#8fb23c' : '#c9a23a', side: THREE.DoubleSide, roughness: 0.8})); m.userData = {x: -40 + Math.random() * 110, z: -5 + Math.random() * 10, y0: 1 + Math.random() * 4, s: Math.random() * 6}; scene.add(m); leaves.push(m); }

// ===================== 2D cut-out puppets (PNG parts drawn with Python/PIL) =====================
let curLook = V(-15, 1.2, -2);
const CHM = await (await fetch('/scene/chars/meta.json')).json();
const T2c = {}; const T2 = async f => (T2c[f] ??= await loadT(`/scene/chars/${f}.png`, true, [1, 1], THREE.ClampToEdgeWrapping));
const U = 0.0085;
const smat = (tex, o = {}) => new THREE.MeshStandardMaterial({map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.3, roughness: 1, metalness: 0, alphaTest: 0.4, side: THREE.DoubleSide, ...o});
const EY = {}, BR = {}, MO = {};
for (const k of ['open', 'sad', 'wide', 'look', 'closed', 'happy', 'cry']) EY[k] = smat(await T2('eyes_' + k));
for (const k of ['neutral', 'up', 'worried', 'flat']) BR[k] = smat(await T2('brows_' + k));
for (const k of ['smile', 'big', 'open', 'o', 'flat', 'sad', 'wobble']) MO[k] = smat(await T2('mouth_' + k));
const tEyes = await T2('eyes_open'), tBrows = await T2('brows_flat'), tMouth = await T2('mouth_smile'), tTear = await T2('tear'), tBlob = await T2('blob'), tPuff = await T2('puff');
const tearM = smat(tTear);
function spr(tex, mat, px, py, parent, x, y, z) {
  const w = tex.image.width / 5, h = tex.image.height / 5, mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * U, h * U), mat);
  mesh.position.set((w / 2 - px) * U, -(h / 2 - py) * U, 0); mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5});
  const piv = new THREE.Group(); piv.position.set(x * U, y * U, z); piv.add(mesh); parent.add(piv); piv.userData.mesh = mesh; return piv;
}
async function makePuppet(name) {
  const meta = CHM[name], sk = meta.skirt, g = new THREE.Group(), hips = new THREE.Group(); g.add(hips); scene.add(g);
  const [tT, tH, tU, tF] = await Promise.all(['torso', 'head', 'uarm', 'farm'].map(k => T2(`${name}_${k}`)));
  const P = {g, hips, sk, name, ua: {}, fa: {}, th: {}, sh: {}, hand: {}};
  P.torso = spr(tT, smat(tT), 27, 52, hips, 0, 0, 0.006);
  P.head = spr(tH, smat(tH), 32, 72, P.torso, 0, 50, 0.014);
  P.eyes = spr(tEyes, EY.open, 22, 9, P.head, 0, 35, 0.004); P.brows = spr(tBrows, BR.neutral, 22, 5, P.head, 0, 45, 0.0045); P.mouth = spr(tMouth, MO.smile, 13, 8, P.head, 0, 19, 0.004);
  P.tears = [-11, 11].map(x => spr(tTear, tearM, 2.5, 4, P.head, x, 28, 0.006));
  for (const side of [-1, 1]) {
    P.ua[side] = spr(tU, smat(tU), 7, 5, P.torso, side * 20, 44, 0.01); P.fa[side] = spr(tF, smat(tF), 7, 2, P.ua[side], 0, -22, 0.002);
    P.hand[side] = new THREE.Group(); P.hand[side].position.set(0, -27 * U, 0.004); P.fa[side].add(P.hand[side]);
    if (sk) { const tf = await T2(`${name}_foot`); P.sh[side] = spr(tf, smat(tf), 10, 2, hips, side * 8, -52, 0); }
    else { const tt = await T2(`${name}_thigh`), ts = await T2(`${name}_shin`); P.th[side] = spr(tt, smat(tt), 9, 4, hips, side * 8, 2, 0); P.sh[side] = spr(ts, smat(ts), 10, 3, hips, 0, 0, 0); }
  }
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({map: tBlob, transparent: true, opacity: 0.55, depthWrite: false})); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; scene.add(blob); P.blob = blob;
  return P;
}
function setP(P, T, o) {
  if (!o) { P.g.visible = false; P.blob.visible = false; return; }
  P.g.visible = true; P.blob.visible = true; const cam = camera.position;
  P.g.position.set(o.x, 0, o.z); P.g.rotation.y = Math.atan2(cam.x - o.x, cam.z - o.z); P.g.scale.x = o.flip ? -1 : 1; P.blob.position.x = o.x; P.blob.position.z = o.z + 0.02;
  const ph = o.ph || 0, amp = o.amp || 0, sit = o.sit || 0, nod = o.nod || 0;
  const phs = {[-1]: ph, 1: ph + Math.PI};
  P.hips.position.y = lerp(74, 47, sit) * U + Math.abs(Math.sin(ph)) * 0.02 * amp + (o.dy || 0);
  P.hips.rotation.z = Math.sin(ph) * 0.03 * amp;
  P.torso.rotation.z = (o.lean || 0) + Math.sin(ph) * 0.02 * amp; P.torso.scale.y = 1 + 0.012 * Math.sin(T * 2.1);
  P.head.rotation.z = (o.tilt || 0) + 0.03 * Math.sin(T * 1.3) + Math.sin(ph * 2) * 0.02 * amp; P.head.position.y = (50 - nod * 4) * U; P.head.scale.y = 1 - 0.1 * nod;
  for (const side of [-1, 1]) {
    const p = phs[side], sy = lerp(1, 0.4, sit), th = Math.sin(p) * 0.5 * amp + side * sit * 0.06;
    if (!P.sk) {
      P.th[side].rotation.z = th; P.th[side].scale.y = sy; const kx = side * 8 * U + Math.sin(th) * 36 * U * sy, ky = 2 * U - Math.cos(th) * 36 * U * sy;
      P.sh[side].position.set(kx, ky, 0.0005); P.sh[side].rotation.z = th * 0.4 - Math.max(0, Math.cos(p)) * 0.6 * amp;
    } else { P.sh[side].position.set(side * 8 * U + Math.sin(p) * 0.06 * amp, (-52 + sit * 27) * U + Math.max(0, Math.cos(p)) * 0.05 * amp, 0); }
    const arm = o.arms && o.arms[side > 0 ? 1 : 0]; const A = arm ? arm[0] : 0.1 + 0.3 * Math.sin(p + Math.PI) * amp * side * -1 * -1, B = arm ? arm[1] : 0.08 + 0.1 * amp;
    P.ua[side].rotation.z = side * A; P.fa[side].rotation.z = -side * B;
  }
  let ek = o.eyes || 'open'; if (ek === 'open' && (T % 3.4) < 0.12) ek = 'closed';
  P.eyes.userData.mesh.material = EY[ek]; P.brows.userData.mesh.material = BR[o.brows || 'neutral'];
  const mk = o.speak ? (Math.sin(T * 17 + P.name.length) > 0.1 ? 'open' : 'o') : (o.mouth || 'smile'); P.mouth.userData.mesh.material = MO[mk];
  const lk = (o.look || 0) * 2.4 * U; P.eyes.position.x = lk; P.brows.position.x = lk; P.mouth.position.x = lk * 0.7;
  P.tears.forEach((t, i) => { t.visible = !!o.cry; if (o.cry) t.position.y = (28 - ((T * 14 + i * 5) % 9)) * U; });
}
// path walker: linear segments, walk phase from distance travelled
function mkWalk(pts) {
  const dt = 1 / 60, n = Math.ceil(DUR / dt) + 2, pos = T => { if (T <= pts[0][0]) return [pts[0][1], pts[0][2]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (T <= b[0]) { const u = (T - a[0]) / (b[0] - a[0]); return [lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; } } const l = pts[pts.length - 1]; return [l[1], l[2]]; };
  const cum = new Float32Array(n); let prev = pos(0); for (let i = 1; i < n; i++) { const c = pos(i * dt); cum[i] = cum[i - 1] + Math.hypot(c[0] - prev[0], c[1] - prev[1]); prev = c; }
  return T => { const [x, z] = pos(T), [x1, z1] = pos(T + 0.06), [x0, z0] = pos(T - 0.06), sp = Math.hypot(x1 - x0, z1 - z0) / 0.12; return {x, z, ph: cum[Math.min(n - 1, Math.max(0, Math.round(T / dt)))] * 2 * Math.PI / 1.25, amp: clamp(sp / 0.8), dx: x1 - x0}; };
}
const inW = (T, a, b) => T >= a && T < b;
const sw = (T, a, f = 5) => Math.sin(T * f);

// ===================== set pieces: street cart, stools, the empty stall =====================
const aluM = new THREE.MeshStandardMaterial({color: '#8f949c', metalness: 0.55, roughness: 0.55}), tarpM = new THREE.MeshStandardMaterial({color: '#c3392b', roughness: 0.85, side: THREE.DoubleSide}), tarpW = new THREE.MeshStandardMaterial({color: '#f2eadb', roughness: 0.85, side: THREE.DoubleSide});
const box = (w, h, d, m, x, y, z, par) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
const cyl = (r, h, m, x, y, z, par, rz = 0, rx = 0, r2) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r2 ?? r, h, 18), m); o.position.set(x, y, z); o.rotation.z = rz; o.rotation.x = rx; o.castShadow = o.receiveShadow = true; par.add(o); return o; };
const signM = new THREE.MeshStandardMaterial({map: await T2('sign'), emissiveMap: await T2('sign'), emissive: '#ffffff', emissiveIntensity: 0.2, transparent: true, roughness: 0.6, side: THREE.DoubleSide});
const cart = new THREE.Group(); cart.scale.setScalar(0.85); scene.add(cart);
{
  const wd = MAT.wood; box(1.9, 0.72, 0.8, wd, 0, 0.62, 0, cart); box(2.02, 0.06, 0.92, MAT.tile, 0, 0.99, 0, cart);
  for (const x of [-1.0, 1.0]) cyl(0.34, 0.07, MAT.rubber, x, 0.34, 0, cart, Math.PI / 2); for (const x of [-1.0, 1.0]) cyl(0.2, 0.09, aluM, x, 0.34, 0, cart, Math.PI / 2);
  for (const x of [-0.85, 0.85]) cyl(0.03, 0.4, MAT.bamboo, x, 0.2, -0.3, cart);
  box(0.05, 0.05, 0.9, MAT.bamboo, 0.0, 0.52, -0.85, cart); cyl(0.025, 0.9, MAT.bamboo, 0, 0.7, -0.85, cart, Math.PI / 2, Math.PI / 2 * 0).rotation.set(0, 0, Math.PI / 2);
  // glass food cabinet
  for (const [x, z] of [[-0.95, -0.38], [-0.25, -0.38], [-0.95, 0.38], [-0.25, 0.38]]) cyl(0.018, 0.5, MAT.bamboo, x, 1.27, z, cart);
  box(0.72, 0.46, 0.012, MAT.glass, -0.6, 1.25, 0.38, cart); box(0.72, 0.46, 0.012, MAT.glass, -0.6, 1.25, -0.38, cart); box(0.012, 0.46, 0.76, MAT.glass, -0.95, 1.25, 0, cart); box(0.012, 0.46, 0.76, MAT.glass, -0.25, 1.25, 0, cart); box(0.74, 0.02, 0.78, MAT.glass, -0.6, 1.49, 0, cart);
  const rice = new THREE.MeshStandardMaterial({color: '#f6f1e2', roughness: 0.9}), ayam = new THREE.MeshStandardMaterial({color: '#a8601f', roughness: 0.7}), tempe = new THREE.MeshStandardMaterial({color: '#7a5a26', roughness: 0.9}), telur = new THREE.MeshStandardMaterial({color: '#f4ecd6', roughness: 0.6}), sambal = new THREE.MeshStandardMaterial({color: '#b3200f', roughness: 0.5});
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), rice); m.scale.y = 0.6; m.position.set(-0.86 + i * 0.18, 1.06, -0.2); m.castShadow = true; cart.add(m); }
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), ayam); m.scale.set(1.5, 0.8, 1); m.position.set(-0.86 + i * 0.15, 1.09, 0.1); m.rotation.y = i; cart.add(m); }
  for (let i = 0; i < 4; i++) box(0.12, 0.03, 0.1, tempe, -0.82 + i * 0.16, 1.03, 0.27, cart);
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), telur); m.scale.y = 1.2; m.position.set(-0.45 + i * 0.1, 1.4, 0.15); cart.add(m); }
  box(0.7, 0.012, 0.7, MAT.glass, -0.6, 1.25, 0, cart); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), i === 1 ? sambal : rice); m.scale.y = 0.6; m.position.set(-0.8 + i * 0.2, 1.3, 0.05); cart.add(m); }
  // pot with lid, on the right
  cyl(0.24, 0.34, aluM, 0.55, 1.19, 0.0, cart); cyl(0.255, 0.03, aluM, 0.55, 1.37, 0.0, cart); cyl(0.26, 0.02, MAT.rubber, 0.55, 1.01, 0, cart);
  // canopy + posts + sign
  for (const [x, z] of [[-0.98, -0.42], [0.98, -0.42], [-0.98, 0.5], [0.98, 0.5]]) cyl(0.025, z > 0 ? 1.4 : 1.65, MAT.bamboo, x, z > 0 ? 1.7 : 1.82, z, cart);
  const tarp = new THREE.Group(); tarp.position.set(0, 2.5, 0.05); tarp.rotation.x = 0.12; cart.add(tarp);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.5), tarpM); top.rotation.x = -Math.PI / 2; top.castShadow = true; tarp.add(top);
  for (let i = -3; i <= 3; i += 2) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 1.5), tarpW); s.rotation.x = -Math.PI / 2; s.position.set(i * 0.36, 0.003, 0); tarp.add(s); }
  const fr = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.22), tarpM); fr.position.set(0, -0.08, 0.75); tarp.add(fr);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.386), signM); sign.position.set(0, 1.97, 0.58); cart.add(sign);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({color: '#fff4d0', emissive: '#ffd890', emissiveIntensity: 0.9})); bulb.position.set(0.1, 2.1, 0.45); cart.add(bulb);
  cart.userData.lamp = new THREE.PointLight('#ffb468', 0, 7, 1.6); cart.userData.lamp.position.set(0.1, 2.0, 0.6); cart.add(cart.userData.lamp);
  cart.userData.flame = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 8), new THREE.MeshBasicMaterial({color: '#ff8a2a'})); cart.userData.flame.position.set(0.55, 0.92, 0.0); cart.add(cart.userData.flame);
}
const steam = []; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: tPuff, transparent: true, opacity: 0, depthWrite: false, color: '#ffffff'})); s.userData.k = i / 10; scene.add(s); steam.push(s); }
const stoolM = new THREE.MeshStandardMaterial({color: '#d86a2a', roughness: 0.55});
const STOOLS = [[-13.2, -0.95], [-18.4, -0.5], [-19.7, -0.2], [-21.0, -0.7]];
for (const [x, z] of STOOLS) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); cyl(0.19, 0.05, stoolM, 0, 0.42, 0, g); for (const a of [0, 2.1, 4.2]) cyl(0.018, 0.42, stoolM, Math.cos(a) * 0.14, 0.21, Math.sin(a) * 0.14, g); }
// the stall (x -10.5 .. -5.5), roof, counter, tables and empty chairs
const stall = new THREE.Group(); scene.add(stall);
{
  box(5.2, 0.12, 2.6, MAT.wood, -8.0, 0.06, -2.0, stall);
  for (const [x, z] of [[-10.5, -3.2], [-5.5, -3.2], [-10.5, -0.8], [-5.5, -0.8]]) cyl(0.05, 2.5, MAT.bamboo, x, 1.3, z, stall);
  box(5.0, 2.2, 0.06, MAT.wood, -8.0, 1.2, -3.15, stall);
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 3.3), MAT.roof_tile); roof.position.set(-8.0, 2.75, -2.1); roof.rotation.x = -Math.PI / 2 + 0.22; roof.castShadow = true; stall.add(roof);
  const roofU = roof.clone(); roofU.material = MAT.metal_dark; roofU.position.y = 2.7; stall.add(roofU);
  box(3.2, 0.9, 0.55, MAT.wood, -8.4, 0.57, -2.8, stall); box(3.35, 0.05, 0.62, MAT.tile, -8.4, 1.04, -2.8, stall);
  for (let i = 0; i < 7; i++) cyl(0.07, 0.24, new THREE.MeshStandardMaterial({color: ['#b44', '#cc8', '#8a8', '#aac'][i % 4].replace(/#(.)(.)(.)$/, '#$1$1$2$2$3$3'), roughness: 0.4}), -9.7 + i * 0.4, 1.28, -2.8, stall);
  for (const x of [-9.7, -8.9]) box(0.8, 0.05, 0.4, MAT.wood, x, 1.7, -3.05, stall);
  const clothM = new THREE.MeshStandardMaterial({color: '#e8d9a8', roughness: 1}), chM = new THREE.MeshStandardMaterial({color: '#b3261e', roughness: 0.45});
  for (const tx of [-9.4, -6.6]) { box(0.95, 0.04, 0.65, clothM, tx, 0.76, -1.5, stall); for (const [dx, dz] of [[-0.4, -0.27], [0.4, -0.27], [-0.4, 0.27], [0.4, 0.27]]) cyl(0.02, 0.66, MAT.bamboo, tx + dx, 0.45, -1.5 + dz, stall); }
  const chair = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0.12, z); g.rotation.y = ry; stall.add(g); box(0.4, 0.04, 0.4, chM, 0, 0.44, 0, g); box(0.4, 0.4, 0.04, chM, 0, 0.66, -0.2, g); for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) cyl(0.015, 0.44, MAT.metal_dark, dx, 0.22, dz, g); };
  for (const [x, z, r] of [[-9.8, -1.5, 0.5], [-9.0, -1.5, -0.4], [-9.4, -2.0, 0.2], [-7.0, -1.5, 0.4], [-6.2, -1.5, -0.5], [-6.6, -2.0, 0.1]]) chair(x, z, r);
  chair(-8.0, -1.75, 0);
}
const motes = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshBasicMaterial({color: '#fff4d8', transparent: true, opacity: 0.55})); m.userData = {x: -10 + Math.random() * 4.6, y: 0.4 + Math.random() * 1.8, z: -3 + Math.random() * 2.2, s: Math.random() * 9}; scene.add(m); motes.push(m); }
// plates and ladle held in hands
const plateG = () => { const g = new THREE.Group(); cyl(0.12, 0.014, new THREE.MeshStandardMaterial({color: '#f2f2ee', roughness: 0.3}), 0, 0, 0, g); const r = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshStandardMaterial({color: '#f6f1e2', roughness: 0.9})); r.scale.y = 0.55; r.position.y = 0.03; g.add(r); const a = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 6), new THREE.MeshStandardMaterial({color: '#a8601f'})); a.scale.set(1.5, 0.8, 1); a.position.set(0.05, 0.04, 0.03); g.add(a); return g; };
const ladle = new THREE.Group(); cyl(0.01, 0.42, MAT.bamboo, 0, -0.1, 0, ladle); { const c = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), aluM); c.position.y = -0.32; c.rotation.x = Math.PI; ladle.add(c); }
const bagM = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.255), smat(await T2('bag'))); bagM.position.set(0, -0.13, 0.002);

// ===================== the cast =====================
const LAS = await makePuppet('lastri'), DAN = await makePuppet('dani'), CU1 = await makePuppet('cust1'), NG1 = await makePuppet('neigh1'), NG2 = await makePuppet('neigh2'), CL1 = await makePuppet('col1'), CL2 = await makePuppet('col2'), CL3 = await makePuppet('col3');
const plLas = plateG(), plCu = plateG(), plD = plateG(), plC1 = plateG(), plC2 = plateG(), plC3 = plateG();
LAS.hand[1].add(ladle); ladle.position.set(0, 0, 0.003); LAS.hand[-1].add(plLas); plLas.position.set(0, -0.02, 0.004);
CU1.hand[-1].add(plCu); plCu.position.set(0, -0.02, 0.004); DAN.hand[-1].add(plD); plD.position.set(0, -0.02, 0.004); DAN.hand[1].add(bagM);
CL1.hand[-1].add(plC1); CL2.hand[-1].add(plC2); CL3.hand[-1].add(plC3); for (const p of [plC1, plC2, plC3]) p.position.set(0, -0.02, 0.004);

const cartX = T => T < 45 ? -11.9 : T < 48.1 ? lerp(-11.9, -15.5, smooth(at(T, 45, 48.1))) : -15.5;
const cartZ = T => T < 45 ? -1.0 : T < 48.1 ? lerp(-1.0, -1.7, smooth(at(T, 45, 48.1))) : -1.7;
const cartAt = T => T < 24.6 ? [-15.5, -1.7] : [cartX(T), cartZ(T)];
const wDani = mkWalk([[9.0, -26.5, -0.25], [14.4, -17.7, -0.55], [21.0, -17.7, -0.55], [24.0, -24.5, -0.3], [24.8, -15.1, -6.4], [27.0, -15.3, -2.35], [28.2, -15.3, -2.35], [29.6, -14.7, -1.2], [31.0, -14.7, -1.2], [32.2, -11.4, -0.25], [33.2, -11.4, -0.25], [34.2, -9.1, -0.55], [44.2, -9.1, -0.55], [45.0, -10.9, -0.3],
  ...Array.from({length: 16}, (_, i) => { const t = 45 + i * 0.2; return [t, cartX(t) + 0.15, cartZ(t) - 0.95]; }), [48.2, -14.1, -2.65], [50.8, -14.1, -2.65], [51.4, -14.0, -1.0], [52.2, -16.9, -0.55], [56.5, -16.9, -0.55], [57.2, -15.7, -0.5], [59.4, -15.7, -0.5], [60.4, -14.2, -2.65], [63.6, -14.2, -2.65]]);
const wLas = mkWalk([[24.8, -8.0, -1.75], [44.2, -8.0, -1.75], [48.4, -15.33, -2.3], [63.6, -15.33, -2.3]]);
const wCu = mkWalk([[4.6, -25.0, -0.6], [7.5, -13.2, -0.95], [24.4, -13.2, -0.95]]);
const wC1 = mkWalk([[48.3, -25.0, -0.6], [52.0, -18.4, -0.55], [63.6, -18.4, -0.55]]), wC2 = mkWalk([[48.6, -26.4, -0.25], [52.2, -19.7, -0.2], [63.6, -19.7, -0.2]]), wC3 = mkWalk([[48.9, -27.8, -0.7], [52.4, -21.0, -0.7], [63.6, -21.0, -0.7]]);

function lastriPose(T) {
  const o = {x: cartAt(T)[0] + 0.17, z: -2.3, arms: [[0.15, 0.15], [0.15, 0.15]], eyes: 'open', brows: 'neutral', mouth: 'smile'};
  const A = [0.15, 0.15], R = [0.15, 0.15], Lm = [0.15, 0.15];
  plLas.visible = false; ladle.visible = false;
  if (T < 24.6) {
    const stir = T < 16.4;
    ladle.visible = true;
    if (stir) o.arms = [[0.5, 1.0], [1.3 + 0.12 * Math.sin(T * 5.5), 0.25 + 0.2 * Math.cos(T * 5.5)]]; else o.arms = [[0.3, 0.5], [0.55, 0.6]];
    if (inW(T, 7.6, 8.8)) { plLas.visible = true; ladle.visible = false; o.arms = [[0.5, 1.0], [1.5, 0.15]]; }
    if (T > 9.3 && T < 14.5) { o.look = -1; o.mouth = 'big'; o.eyes = 'happy'; }
    if (inW(T, 14.5, 16.4)) { o.eyes = 'look'; o.look = -1; o.mouth = 'flat'; }
    if (inW(T, 16.4, 18.8)) { o.eyes = 'wide'; o.brows = 'up'; o.mouth = 'o'; }
    if (inW(T, 18.8, 20.9)) { o.eyes = 'sad'; o.brows = 'worried'; o.mouth = 'sad'; o.nod = 0.3; }
    if (T >= 20.9) { o.eyes = 'sad'; o.brows = 'worried'; o.mouth = 'sad'; o.nod = 0.7; o.arms = [[0.25, 0.35], [0.25, 0.35]]; o.cry = T > 22.4; o.tilt = 0.05; }
    if (T < 9.3) o.mouth = 'smile';
    return o;
  }
  if (T < 24.9) return null;
  if (T < 44.2) {
    const w = wLas(T); Object.assign(o, w, {x: -8.0, z: -1.75, ph: 0, amp: 0, sit: 1, arms: [[0.2, 1.25], [0.2, 1.25]], eyes: 'sad', brows: 'worried', mouth: 'smile'});
    if (inW(T, 34.4, 36.6)) { o.look = Math.sin(T * 1.7) > 0 ? 1 : -1; o.mouth = 'flat'; o.nod = 0.4; }
    if (inW(T, 37.6, 40.7) || inW(T, 41.6, 42.3)) { o.speak = true; o.eyes = 'sad'; o.look = 0.8; o.brows = 'worried'; }
    if (T > 42.3) { o.look = 0.8; o.mouth = 'smile'; }
    return o;
  }
  const w = wLas(T); Object.assign(o, w, {sit: T < 44.6 ? 1 - ramp(T, 44.0, 44.6) : 0});
  if (T < 48.4) { o.eyes = 'open'; o.mouth = 'big'; o.arms = null; o.brows = 'up'; }
  else {
    o.x = -15.33; o.z = -2.3; o.mouth = 'big'; o.eyes = 'open'; o.arms = [[0.4, 0.8], [0.4, 0.8]];
    if (inW(T, 48.4, 52.3)) { o.look = -1; o.brows = 'up'; o.mouth = 'o'; }
    if (inW(T, 52.3, 56)) { o.eyes = 'happy'; o.cry = T > 53.2; o.look = -0.5; }
    if (inW(T, 53.7, 55.8)) { plLas.visible = true; o.arms = [[0.5, 1.0], [1.5, 0.15]]; }
    if (inW(T, 56.8, 59.8)) { o.eyes = 'happy'; o.cry = true; o.arms = [[0.4, 0.8], [0.5, 2.3 + 0.1 * Math.sin(T * 6)]]; }
    if (T >= 59.8) { o.eyes = 'happy'; o.cry = T < 61.5; o.nod = 0; }
  }
  return o;
}
function daniPose(T) {
  if (T < 8.9 || (T >= 24.0 && T < 24.7)) return null;
  const w = wDani(T), o = {...w, eyes: 'open', brows: 'neutral', mouth: 'smile', arms: null}; plD.visible = false; bagM.visible = T < 24.6;
  if (T < 24.6) {
    o.arms = w.amp > 0.2 ? [[0.1 + 0.3 * Math.sin(w.ph), 0.1], [0.06, 0.05]] : [[0.1, 0.1], [0.06, 0.05]];
    if (T > 13.0) { o.eyes = 'look'; o.look = 1; }
    if (inW(T, 14.5, 15.8)) { o.lean = 0.1; o.brows = 'worried'; o.mouth = 'flat'; o.eyes = 'look'; }
    if (inW(T, 15.78, 20.6)) { o.speak = true; o.lean = 0.08; o.brows = 'worried'; o.eyes = 'look'; o.look = 1; o.arms = [[0.3, 0.7 + 0.2 * Math.sin(T * 4)], [0.06, 0.05]]; }
    if (T >= 20.6) { o.eyes = 'sad'; o.mouth = 'flat'; o.nod = 0.6; o.brows = 'worried'; }
    return o;
  }
  if (T < 27.0) { o.eyes = 'open'; o.mouth = 'flat'; if (T > 26.0) { o.eyes = 'wide'; o.brows = 'up'; o.mouth = 'o'; } o.arms = [[0.12, 0.1], [0.12, 0.1]]; return o; }
  if (T < 28.2) { o.look = Math.sin(T * 5) > 0 ? 1 : -1; o.eyes = 'look'; o.brows = 'worried'; o.mouth = 'flat'; o.arms = [[0.1, 0.1], [2.4, 1.3 + 0.1 * Math.sin(T * 9)]]; return o; }
  if (T < 29.6) { o.brows = 'worried'; o.mouth = 'flat'; o.arms = [[0.3 * Math.sin(w.ph), 0.1], [0.3 * Math.sin(w.ph + Math.PI), 0.1]]; return o; }
  if (T < 31.0) { o.speak = inW(T, 29.7, 30.9); o.brows = 'worried'; o.look = 1; o.arms = [[0.1, 0.1], [0.9 + 0.2 * Math.sin(T * 5), 0.8]]; return o; }
  if (T < 34.0) { o.brows = 'worried'; o.mouth = 'flat'; o.arms = [[0.3 * Math.sin(w.ph), 0.1], [0.3 * Math.sin(w.ph + Math.PI), 0.1]]; if (inW(T, 32, 33)) { o.look = 1; o.eyes = 'look'; } if (T > 33.3) { o.eyes = 'wide'; o.brows = 'up'; o.mouth = 'o'; } return o; }
  if (T < 44.2) { o.eyes = 'sad'; o.brows = 'worried'; o.mouth = 'sad'; o.look = 1; o.arms = [[0.1, 0.2], [0.1, 0.2]]; if (T > 42.9) { o.nod = ramp(T, 42.9, 43.5); o.cry = true; } return o; }
  if (T < 48.2) { o.mouth = 'flat'; o.brows = 'neutral'; o.eyes = 'open'; o.lean = 0.12; o.cry = T < 45.4; o.arms = [[1.0, 0.8], [1.0, 0.8]]; return o; }
  if (T < 52.2) { o.mouth = 'smile'; o.eyes = 'happy'; o.arms = w.amp > 0.2 ? [[0.1 + 0.3 * Math.sin(w.ph), 0.1], [0.1 + 0.3 * Math.sin(w.ph + Math.PI), 0.1]] : [[0.1, 0.1], [0.1, 0.1]]; return o; }
  if (T < 54.0) { o.speak = inW(T, 52.38, 53.3); o.mouth = 'big'; o.eyes = 'happy'; o.arms = [[0.1, 0.1], [1.35, 0.1]]; o.look = 1; return o; }
  if (T < 56.8) { o.mouth = 'big'; o.eyes = 'happy'; plD.visible = true; o.arms = [[0.5, 1.5], [0.1, 0.1]]; return o; }
  if (T < 60.4) { o.mouth = 'smile'; o.eyes = 'happy'; plD.visible = T < 58.8; o.arms = [[0.5, 1.5], [0.1, 0.1]]; return o; }
  o.mouth = 'big'; o.eyes = 'happy'; o.arms = [[0.1, 0.1], [1.15, 0.7]]; o.lean = -0.05; return o;
}
function cust1Pose(T) {
  if (T < 4.5 || T >= 24.4) return null; const w = wCu(T), o = {...w, eyes: 'open', mouth: 'smile', arms: null}; plCu.visible = T > 8.4;
  o.sit = ramp(T, 7.4, 8.0); o.amp *= 1 - o.sit;
  if (T > 8.4) { o.arms = [[0.4, 1.5], [0.6 + 0.2 * Math.sin(T * 4.5), 1.7 + 0.25 * Math.cos(T * 4.5)]]; o.mouth = Math.sin(T * 4.5) > 0.6 ? 'open' : 'smile'; o.eyes = 'happy'; }
  else o.arms = [[0.1 + 0.3 * Math.sin(w.ph), 0.1], [0.1 + 0.3 * Math.sin(w.ph + Math.PI), 0.1]];
  return o;
}
function neighPose(T, which) {
  if (which === 1) { if (T < 28.4 || T > 34.2) return null; const o = {x: -13.3, z: -1.4, eyes: 'open', mouth: 'smile', arms: [[0.1, 0.1], [0.1, 0.1]], look: -0.8}; if (inW(T, 29.7, 31.2)) { o.tilt = 0.12 * Math.sin(T * 9); o.mouth = 'flat'; o.arms = [[0.1, 0.1], [0.8 + 0.2 * Math.sin(T * 7), 0.7]]; o.speak = T < 30.5; } return o; }
  if (T < 30.4 || T > 33.9) return null; const o = {x: -10.0, z: -0.45, eyes: 'open', mouth: 'smile', arms: [[0.1, 0.1], [0.1, 0.1]], look: -0.4};
  if (inW(T, 31.7, 33.6)) { o.arms = [[0.1, 0.1], [1.5, 0.1]]; o.speak = T < 32.8; o.look = 1; o.brows = 'up'; } return o;
}
function colPose(T, i) {
  const wf = [wC1, wC2, wC3][i]; const t0 = [48.3, 48.6, 48.9][i]; if (T < t0) return null; const w = wf(T), o = {...w, eyes: 'open', mouth: 'smile', arms: null, brows: 'neutral'};
  const pl = [plC1, plC2, plC3][i]; pl.visible = T > 55.0; o.sit = ramp(T, 55.8, 56.4); o.amp *= 1 - o.sit;
  o.arms = w.amp > 0.2 ? [[0.1 + 0.3 * Math.sin(w.ph), 0.1], [0.1 + 0.3 * Math.sin(w.ph + Math.PI), 0.1]] : [[0.1, 0.1], [0.1, 0.1]];
  if (T > 52.2) { o.look = -(i + 1) * 0.3 + 0.3; o.brows = 'up'; o.mouth = 'o'; o.eyes = 'wide'; }
  if (T > 53.4) { o.eyes = 'happy'; o.mouth = 'big'; o.brows = 'neutral'; o.look = 0; }
  if (i === 1 && inW(T, 54.4, 56.2)) o.arms = [[0.1, 0.1], [2.7, 0.2]];
  if (T > 56.6) { o.arms = [[0.4, 1.4], [0.6 + 0.3 * Math.sin(T * 5 + i), 1.6 + 0.3 * Math.cos(T * 5 + i)]]; o.mouth = Math.sin(T * 5 + i) > 0.5 ? 'open' : 'smile'; }
  return o;
}

// ===================== lighting per frame =====================
const sun = new THREE.DirectionalLight('#fff0d0', 2.2); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, {left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 90}); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight('#dcecff', '#8a7a5a', 0.15));
const KEY = [[0, 0.3, '#ffb27a'], [8.5, 0.38, '#ffc890'], [10, 0.7, '#fff0d0'], [23.5, 0.85, '#fff2d8'], [25, 0.55, '#ffe7c4'], [43, 0.55, '#ffe0b0'], [48, 0.33, '#ffb36b'], [63.56, 0.22, '#ffa060']];
const bump = (T, c, w) => Math.max(0, 1 - Math.abs(T - c) / w);
function light(T) {
  let i = 0; while (i < KEY.length - 2 && T >= KEY[i + 1][0]) i++;
  const a = KEY[i], b = KEY[i + 1], k = clamp((T - a[0]) / (b[0] - a[0])); const el = lerp(a[1], b[1], k), col = new THREE.Color(a[2]).lerp(new THREE.Color(b[2]), k);
  const az = 0.9; sun.target.position.copy(curLook); sun.position.set(curLook.x + Math.cos(el) * 30 * Math.sin(az) + 14, curLook.y + Math.sin(el) * 34, curLook.z + Math.cos(el) * 30 * Math.cos(az) + 12);
  sun.color.copy(col); sun.intensity = lerp(2.4, 1.9, clamp(1 - el)) * (T < 9.5 ? 0.45 : T > 45 ? 0.7 : 1);
  const gold = (T < 9.5 || T > 45) ? 1 : 0, dip = 1 - 0.85 * Math.min(1, bump(T, 9.5, 1.0) + bump(T, 24.4, 1.3) + bump(T, 45, 1.0));
  scene.background = gold ? hdriGold : hdriDay; scene.environment = gold ? envGold : envDay; scene.environmentIntensity = (gold ? (T < 9.5 ? 0.5 : 0.55) : 0.55) * Math.max(0.12, dip); scene.backgroundIntensity = (gold ? (T < 9.5 ? 0.55 : 0.9) : 1.0) * Math.max(0.12, dip);
  scene.backgroundRotation.y = scene.environmentRotation.y = gold ? 0.5 : 2.2; L.renderer.toneMappingExposure = gold ? 1.0 : 1.02;
  scene.fog.color.set(gold ? '#f0d5ad' : '#dcdccc');
}
const ST = [[-18.4, -0.5], [-19.7, -0.2], [-21.0, -0.7]];
function world(T) {
  light(T);
  const [cx, cz] = cartAt(T); cart.position.set(cx, 0, cz); cart.visible = true;
  const atG = T < 24.4 || T >= 48.1, lamp = cart.userData.lamp; lamp.intensity = (T < 9 ? 3.5 : T < 10.5 ? lerp(3.5, 0, at(T, 9, 10.5)) : T > 46 ? 1.6 : 0) * (0.92 + 0.08 * Math.sin(T * 23)); cart.userData.flame.visible = atG; cart.userData.flame.scale.set(1, 0.8 + 0.3 * Math.sin(T * 31), 1);
  steam.forEach((s, i) => { const u = ((T * 0.45 + s.userData.k) % 1), on = (T < 20.9 || T >= 48.4) ? 1 : 0; s.position.set(cx + 0.47 + Math.sin(u * 6 + i) * 0.08, 1.2 + u * 1.0, cz); s.scale.setScalar(0.18 + u * 0.55); s.material.opacity = on * 0.4 * Math.sin(Math.PI * u); });
  motes.forEach(m => { const u = m.userData, t = T * 0.2 + u.s; m.position.set(u.x + Math.sin(t * 1.7) * 0.3, u.y + Math.sin(t) * 0.15, u.z + Math.cos(t * 1.3) * 0.2); });
  hens.forEach((h, i) => { const k = T * 0.6 + i * 2; h.position.x = h.userData.x0 + Math.sin(k) * 0.5; h.position.z = h.userData.z0 + Math.cos(k * 0.7) * 0.3; h.rotation.y = Math.atan2(Math.cos(k) * 0.5, -Math.sin(k * 0.7) * 0.21); h.userData.hd.rotation.x = (Math.sin(T * 3 + i * 5) > 0.55 ? 0.9 : 0.0); });
  cat.userData.tail.rotation.z = 0.5 * Math.sin(T * 2.3); cat.rotation.y = 0.5 + 0.12 * Math.sin(T * 0.5); cat.position.y = 0.9 + 0.003 * Math.sin(T * 2.2);
  birds.forEach((b, i) => { const sp = 3.2 + i * 0.2, x = -50 + ((T * sp + i * 11) % 130), y = 11 + Math.sin(T * 0.5 + i) * 1.5 + i * 0.6, z = -22 - i * 1.5; b.position.set(x, y, z); const f = Math.sin(T * 9 + i) * 0.6; b.userData.w1.rotation.z = f; b.userData['w-1'].rotation.z = -f; });
  leaves.forEach(m => { const u = m.userData, tt = T * 0.5 + u.s; m.position.set(u.x + Math.sin(tt * 1.3) * 1.4 + T * 0.35 % 6 - 20, ((u.y0 - (T * 0.25 + u.s) % 5) + 5) % 5 + 0.1, u.z + Math.cos(tt) * 0.8); m.rotation.set(tt * 2, tt * 1.4, tt); });
  (window.__palms || []).forEach(p => { p.rotation.z = Math.sin(T * 0.8 + p.userData.sway) * 0.012; p.rotation.x = Math.cos(T * 0.6 + p.userData.sway) * 0.008; });
  doorPivot.rotation.y = -1.45 * ramp(T, 24.5, 25.3) * (1 - ramp(T, 27.2, 28.2));
}

// ===================== camera =====================
const CW = [
  {t: 0.0, p: [-22.0, 1.5, 5.2], l: [-15.6, 1.25, -2.0]}, {t: 3.5, p: [-19.2, 1.35, 3.8], l: [-15.4, 1.3, -2.2]}, {t: 6.5, p: [-17.0, 1.3, 3.4], l: [-15.0, 1.05, -1.6]}, {t: 9.2, p: [-23.6, 1.4, 4.2], l: [-26.0, 1.1, -0.4]},
  {t: 11.0, p: [-21.0, 1.4, 3.8], l: [-23.0, 1.1, -0.4]}, {t: 13.0, p: [-18.8, 1.4, 3.6], l: [-19.8, 1.2, -0.7]}, {t: 14.8, p: [-17.2, 1.4, 3.6], l: [-16.6, 1.25, -1.5]}, {t: 17.5, p: [-16.4, 1.45, 2.8], l: [-16.3, 1.35, -1.8]}, {t: 20.8, p: [-15.8, 1.4, 2.4], l: [-15.3, 1.4, -2.3]},
  {t: 23.2, p: [-15.3, 1.5, 2.6], l: [-15.3, 1.45, -2.3]}, {t: 24.9, p: [-16.4, 1.55, -2.5], l: [-16.0, 1.3, -7.0]}, {t: 26.8, p: [-15.5, 1.7, 1.2], l: [-15.4, 1.2, -3.8]}, {t: 28.0, p: [-16.8, 1.5, 3.3], l: [-15.2, 1.1, -1.8]},
  {t: 29.6, p: [-13.6, 1.4, 3.3], l: [-14.0, 1.2, -1.0]}, {t: 31.2, p: [-12.7, 1.45, 3.4], l: [-12.9, 1.2, -0.9]}, {t: 32.6, p: [-11.4, 1.45, 3.3], l: [-11.4, 1.2, -0.6]}, {t: 33.8, p: [-9.9, 1.4, 4.4], l: [-9.0, 1.1, -1.2]}, {t: 35.6, p: [-8.5, 0.95, 2.4], l: [-8.1, 0.75, -2.0]},
  {t: 38.0, p: [-7.8, 1.2, 1.8], l: [-8.0, 1.15, -1.7]}, {t: 41.8, p: [-8.3, 1.3, 2.3], l: [-8.6, 1.1, -1.2]}, {t: 43.4, p: [-8.9, 1.3, 2.2], l: [-9.1, 1.0, -0.8]}, {t: 45.5, p: [-10.8, 1.5, 3.4], l: [-12.0, 1.1, -1.2]},
  {t: 47.5, p: [-14.6, 1.5, 3.6], l: [-15.4, 1.2, -1.5]}, {t: 49.5, p: [-22.6, 1.5, 4.2], l: [-23.2, 1.2, -0.6]}, {t: 52.2, p: [-18.0, 1.6, 6.8], l: [-17.6, 1.2, -0.9]}, {t: 55.0, p: [-17.2, 1.5, 5.2], l: [-16.9, 1.25, -1.2]},
  {t: 57.5, p: [-18.2, 1.5, 5.8], l: [-18.6, 1.0, -0.7]}, {t: 60.2, p: [-16.0, 1.5, 4.4], l: [-15.2, 1.2, -1.8]}, {t: 63.56, p: [-11.0, 5.5, 10.5], l: [-15.5, 1.5, -2.0]},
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
  camera.position.set(p[0] + s(0, 1.7), p[1] + s(1, 2.3), p[2] + s(2, 1.3)); camera.lookAt(...l); curLook = V(...l); camera.updateMatrixWorld(true);
  world(T);
  setP(LAS, T, lastriPose(T)); setP(DAN, T, daniPose(T)); setP(CU1, T, cust1Pose(T)); setP(NG1, T, neighPose(T, 1)); setP(NG2, T, neighPose(T, 2)); setP(CL1, T, colPose(T, 0)); setP(CL2, T, colPose(T, 1)); setP(CL3, T, colPose(T, 2));
}
L.play({seconds: DUR, fade: 0.0, captions: [], world: () => {}, shots: [{from: 0, to: DUR, fade: 0.0, zoom: {start: 0.97, creep: 0.03, punches: []}, focusOn: () => curLook, camera: (t, k) => take(t)}]});
