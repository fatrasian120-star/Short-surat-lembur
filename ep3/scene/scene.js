// Episode 3 "Dua Ribu": a 69.8 s 2.5D cartoon Short. One place (Warung Bu Warti), one continuous camera; the years pass as a time-lapse of light and a flipping calendar.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makeLook} from '/cartoon/look.js';

document.fonts.add(await new FontFace('Cap', 'url(/scene/fonts/FiraSans-Black.ttf)').load());
const CAPS = await (await fetch('/scene/captions.json')).json();
const DUR = 69.8;

const L = makeLook({bg: '#bfe0f5', fog: '#f3e6cc', fogDensity: 0.011, exposure: 1.0, focus: 2.5, blur: 4.6,
                    bloom: [0.4, 0.55, 0.88], seed: 52, lineWidth: 1.5});
const {scene, camera, rnd, tex, line, brush, shade, paint, add, box, at, mix, smooth} = L;
const F = '"Cap", "DejaVu Sans", sans-serif';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (t, a, b) => smooth(at(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
const out3 = x => 1 - Math.pow(1 - clamp(x), 3);
const shake = (t, t0, amp = 0.02, len = 0.45) => t < t0 || t > t0 + len ? [0, 0, 0] : [0, 1, 2].map(i => Math.sin(t * (38 + i * 7) + i) * amp * (1 - (t - t0) / len) ** 2);
const sway = (t, a = 0.005) => [Math.sin(t * 1.7) * a, Math.sin(t * 2.3 + 1) * a * 0.7, Math.sin(t * 1.3 + 2) * a];
const cyl = (rt, rb, h, mat, pos, rot, seg = 24, shadow = true) => add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, pos, rot, shadow);
const part = (g, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], shadow = true) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.rotation.set(...rot); m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m;
};
const group = (x, y, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); return g; };
const rbox = (w, h, d, r = 0.01) => new RoundedBoxGeometry(w, h, d, 3, r);
const txt = (g, s, x, y, size, color = '#2b211c', align = 'left') => { g.font = `900 ${size}px ${F}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y); };
const ball = (r, mat, pos, sc = [1, 1, 1], shadow = true) => { const m = add(new THREE.SphereGeometry(r, 14, 10), mat, pos, [0, 0, 0], shadow); m.scale.set(...sc); return m; };
const GONE = [0, 0, 40];

// =====================================================================================
// textures + materials
// =====================================================================================
const tileTex = tex(512, 512, (g, w, h) => {
  g.fillStyle = '#dccfb2'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = shade('#dccfb2', (rnd() - 0.5) * 0.07); g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); }
  brush(g, w, h, '#c3b497', 160, 14, 0.2); brush(g, w, h, '#efe5cc', 100, 10, 0.2);
  for (let i = 0; i <= 4; i++) { line(g, i * 128, 0, i * 128, h, 4, '#a39577'); line(g, 0, i * 128, w, i * 128, 4, '#a39577'); }
}, [4, 5]);
const wallTex = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#cfe9d4'; g.fillRect(0, 0, w, h); brush(g, w, h, '#dff4e3', 160, 70, 0.3); brush(g, w, h, '#bfe0c6', 60, 60, 0.12);
  g.fillStyle = '#e9d9a8'; g.fillRect(0, h * 0.64, w, h * 0.36); brush(g, w, h, '#f4e8c0', 80, 50, 0.25); line(g, 0, h * 0.64, w, h * 0.64, 6, '#7f9d86');
  g.fillStyle = '#8b6a4a'; g.fillRect(0, h - 36, w, 36);
}, [3, 1]);
const plankTex = tex(512, 512, (g, w, h) => {
  g.fillStyle = '#a97a50'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) { const y = rnd() * h; g.strokeStyle = `rgba(${70 + rnd() * 40},${40 + rnd() * 20},25,${0.12 + rnd() * 0.2})`; g.lineWidth = 1 + rnd() * 3; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rnd() * 12 - 6, w * 0.7, y + rnd() * 12 - 6, w, y + rnd() * 8 - 4); g.stroke(); }
  for (let i = 1; i < 6; i++) line(g, 0, i * 85, w, i * 85, 3, '#6b4a30');
  brush(g, w, h, '#c79a6c', 60, 30, 0.12);
});
const tinTex = tex(512, 256, (g, w, h) => {
  g.fillStyle = '#9aa3aa'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 32; i++) { const x = i * 16; const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#c9d1d6'); gr.addColorStop(0.5, '#8b949b'); gr.addColorStop(1, '#c9d1d6'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); }
  brush(g, w, h, '#7a6a58', 90, 14, 0.25);
}, [2, 1]);
const roadTex = tex(512, 256, (g, w, h) => { g.fillStyle = '#4b4e56'; g.fillRect(0, 0, w, h); brush(g, w, h, '#5c6069', 200, 8, 0.3); brush(g, w, h, '#383a42', 160, 10, 0.3); g.fillStyle = '#e8e0b8'; for (let i = 0; i < 4; i++) g.fillRect(i * 130 + 10, h / 2 - 4, 70, 8); }, [3, 1]);
const groundTex = tex(512, 512, (g, w, h) => { g.fillStyle = '#b9b0a0'; g.fillRect(0, 0, w, h); brush(g, w, h, '#a39a8a', 260, 10, 0.3); brush(g, w, h, '#cfc7b8', 160, 8, 0.25); }, [6, 3]);
const fabric = c => tex(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); brush(g, w, h, shade(c, 0.07), 160, 5, 0.3); brush(g, w, h, shade(c, -0.07), 140, 5, 0.3); });
const signTex = tex(1024, 256, (g, w, h) => {
  g.fillStyle = '#c8372d'; g.fillRect(0, 0, w, h); brush(g, w, h, '#d9483d', 60, 40, 0.3);
  g.strokeStyle = '#ffe9a8'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
  txt(g, 'WARUNG BU WARTI', w / 2, 100, 112, '#ffe9a8', 'center'); txt(g, 'NASI  -  TELUR  -  GORENGAN  -  ES TEH', w / 2, 192, 48, '#ffffff', 'center');
});
const calTex = y => tex(256, 340, (g, w, h) => {
  g.fillStyle = '#f7f1e0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f7d4f'; g.fillRect(0, 0, w, 120); txt(g, String(y), w / 2, 62, 70, '#fff', 'center');
  txt(g, 'DESEMBER', w / 2, 100, 26, '#d8f0dc', 'center');
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const n = r * 7 + c + 1; if (n > 31) continue; txt(g, String(n), 22 + c * 34, 150 + r * 36, 22, c === 6 ? '#c0392b' : '#333', 'center'); }
  g.strokeStyle = '#ccc'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
});
const M = {
  tile: paint({map: tileTex, roughness: 0.55}), wall: paint({map: wallTex, roughness: 0.95}), plank: paint({map: plankTex, roughness: 0.7}),
  tin: paint({map: tinTex, roughness: 0.45, metalness: 0.2}), ground: paint({map: groundTex, roughness: 1}), road: paint({map: roadTex, roughness: 0.85}),
  white: paint({color: '#f1eee6', roughness: 0.6}), steel: paint({color: '#c4cacf', metalness: 0.55, roughness: 0.3}), dark: paint({color: '#2b2a2c', roughness: 0.5}),
  glass: new THREE.MeshStandardMaterial({color: '#cfeaff', transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false}),
  leaf: paint({color: '#4aa05a', roughness: 0.8}), pot: paint({color: '#c8683f', roughness: 0.8}),
  rice: paint({color: '#fffdf4', roughness: 0.95}), egg: paint({color: '#d9532e', roughness: 0.6}), veg: paint({color: '#4fa04e', roughness: 0.8}),
  fry: paint({color: '#d99a3a', roughness: 0.8}), fry2: paint({color: '#b9742a', roughness: 0.8}), bill: paint({color: '#8fb4a2', roughness: 0.9}), bill2: paint({color: '#c9a56a', roughness: 0.9}),
  red: paint({color: '#c0392b', roughness: 0.5}), blue: paint({color: '#2f6db5', roughness: 0.5}), plastic: paint({color: '#e86b2c', roughness: 0.4}),
};

// =====================================================================================
// the warung: open front, tin roof, plank counter; street outside; far skyline
// =====================================================================================
const X0 = -4.4, X1 = 4.4, ZB = -6.0, ZF = 1.6, CH = 3.2;
add(new THREE.PlaneGeometry(X1 - X0, ZF - ZB), M.tile, [0, 0, (ZF + ZB) / 2], [-Math.PI / 2, 0, 0], false);
add(new THREE.PlaneGeometry(40, 8), M.ground, [0, -0.002, 5.6], [-Math.PI / 2, 0, 0], false);                    // forecourt
add(new THREE.PlaneGeometry(60, 5.2), M.road, [0, 0.0, 10.4], [-Math.PI / 2, 0, 0], false);                       // street

box(6.0, CH, 0.2, M.wall, [-1.4, CH / 2, ZB], 0.01); box(2.8, 0.95, 0.2, M.wall, [3.0, 0.475, ZB], 0.01);          // back wall: open kitchen corner over the stove, village behind
box(0.2, CH, ZF - ZB, M.wall, [X1, CH / 2, (ZF + ZB) / 2], 0.01);                                                  // right wall
box(0.2, 1.0, ZF - ZB, M.wall, [X0, 0.5, (ZF + ZB) / 2], 0.01);   // left: low wall, open to the lane and the village
// roof: sloped tin on rafters, front sign board
box(X1 - X0 + 1.6, 0.06, ZF - ZB + 1.4, M.tin, [0, CH + 0.18, (ZF + ZB) / 2 + 0.3], 0.01, [0.1, 0, 0]);
for (let i = 0; i < 9; i++) box(0.09, 0.14, ZF - ZB + 1.2, M.plank, [X0 + 0.2 + i * (X1 - X0 - 0.4) / 8, CH + 0.04, (ZF + ZB) / 2 + 0.3], 0.01, [0.1, 0, 0]);
for (const x of [X0 + 0.3, X1 - 0.3]) cyl(0.1, 0.1, CH, M.plank, [x, CH / 2, ZF - 0.1], [0, 0, 0], 10);
{ const s = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), new THREE.MeshStandardMaterial({map: signTex, roughness: 0.6})); s.position.set(-0.2, CH - 0.52, ZF + 0.02); s.castShadow = true; scene.add(s); box(4.8, 0.06, 0.06, M.plank, [-0.2, CH + 0.02, ZF], 0.01); }
// counter + glass case with fried snacks, telur balado, dishes
box(3.7, 0.88, 0.8, M.plank, [0.05, 0.44, -2.4], 0.012); box(3.8, 0.05, 0.9, paint({color: '#e9dfc6', roughness: 0.5}), [0.05, 0.9, -2.4], 0.01);
add(new THREE.PlaneGeometry(1.6, 0.5), paint({map: tex(512, 160, (g, w, h) => { g.fillStyle = '#2f7d4f'; g.fillRect(0, 0, w, h); txt(g, 'GORENGAN  1.000', w / 2, 80, 70, '#ffe9a8', 'center'); }), roughness: 0.7}), [1.05, 0.46, -1.99], [0, 0, 0], false);
const caseG = group(1.05, 0.925, -2.4);
part(caseG, rbox(1.55, 0.04, 0.7, 0.01), M.steel, [0, 0, 0]); part(caseG, new THREE.BoxGeometry(1.5, 0.45, 0.66), M.glass, [0, 0.25, 0], [0, 0, 0], false);
for (const [dx, dy] of [[-0.75, 0], [0.75, 0]]) for (const dz of [-0.33, 0.33]) part(caseG, new THREE.BoxGeometry(0.03, 0.46, 0.03), M.steel, [dx, 0.25, dz]);
part(caseG, new THREE.BoxGeometry(1.55, 0.025, 0.7), M.steel, [0, 0.49, 0]);
for (let i = 0; i < 16; i++) { const x = -0.6 + (i % 8) * 0.17, z = -0.18 + Math.floor(i / 8) * 0.28; part(caseG, new THREE.SphereGeometry(0.07, 12, 8), i % 3 ? M.fry : M.fry2, [x, 0.1, z]).scale.set(1, 0.7, 1); }
for (let i = 0; i < 5; i++) part(caseG, new THREE.SphereGeometry(0.06, 12, 8), M.egg, [-0.55 + i * 0.13, 0.33, 0.1]).scale.set(1, 0.85, 1);
for (let i = 0; i < 6; i++) part(caseG, new THREE.CylinderGeometry(0.06, 0.05, 0.14, 12), paint({color: '#e3b04b', roughness: 0.8}), [0.15 + i * 0.1, 0.33, -0.1]);
// back table: rice cooker (steams), termos, trays of vegetables, kerupuk jars, shelf
box(3.9, 0.76, 0.75, M.plank, [-0.5, 0.38, -3.9], 0.012); box(4.0, 0.05, 0.85, paint({color: '#cfc7b6', roughness: 0.5}), [-0.5, 0.78, -3.9], 0.01);
const cook = group(-1.35, 0.805, -3.7); part(cook, new THREE.CylinderGeometry(0.2, 0.22, 0.36, 24), M.white, [0, 0.18, 0]); part(cook, new THREE.SphereGeometry(0.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.white, [0, 0.36, 0]);
part(cook, new THREE.BoxGeometry(0.1, 0.07, 0.03), M.red, [0, 0.12, 0.215]);
const cookSteam = L.dust(14, [-1.4, 1.2, -3.76], [-1.28, 1.7, -3.64], '#ffffff', 0.07, 0.34);
for (const [x, c] of [[-0.55, '#e0b73c'], [-0.3, '#3b8f5c']]) { const g = group(x, 0.805, -3.75); part(g, new THREE.CylinderGeometry(0.07, 0.07, 0.34, 14), paint({color: c, roughness: 0.4}), [0, 0.17, 0]); part(g, new THREE.CylinderGeometry(0.03, 0.05, 0.05, 10), M.dark, [0, 0.36, 0]); }
for (let i = 0; i < 3; i++) { const g = group(0.15 + i * 0.5, 0.805, -3.85); part(g, rbox(0.42, 0.08, 0.3, 0.01), M.steel, [0, 0.04, 0]); for (let k = 0; k < 12; k++) part(g, new THREE.SphereGeometry(0.055, 8, 6), [M.veg, M.fry, M.egg][i], [(k % 4 - 1.5) * 0.09, 0.1, (Math.floor(k / 4) - 1) * 0.08]); }
for (let i = 0; i < 4; i++) { const g = group(-1.65 + i * 0.28, 1.5, -5.7); part(g, new THREE.CylinderGeometry(0.11, 0.11, 0.3, 14), M.glass, [0, 0.15, 0]); part(g, new THREE.CylinderGeometry(0.115, 0.115, 0.04, 14), M.red, [0, 0.32, 0]); part(g, new THREE.CylinderGeometry(0.08, 0.08, 0.2, 10), paint({color: '#e8c872', roughness: 0.9}), [0, 0.1, 0]); }
box(3.6, 0.04, 0.35, M.plank, [-0.3, 1.46, -5.72], 0.01); box(3.6, 0.04, 0.35, M.plank, [-0.3, 2.0, -5.72], 0.01);
for (let i = 0; i < 10; i++) { const m = box(0.14, 0.2, 0.06, paint({color: ['#c0392b', '#2f6db5', '#e0b73c', '#3b8f5c'][i % 4], roughness: 0.5}), [-1.8 + i * 0.3, 2.12, -5.7], 0.01); }
// hanging snack strings, bulb, calendar, clock, poster
const strings = [];
for (let i = 0; i < 7; i++) { const g = group(-1.9 + i * 0.62, 2.9, ZF - 0.3); line3(g); strings.push(g); }
function line3(g) { part(g, new THREE.CylinderGeometry(0.004, 0.004, 0.7, 4), M.dark, [0, -0.35, 0], [0, 0, 0], false); for (let k = 0; k < 4; k++) part(g, rbox(0.09, 0.14, 0.015, 0.004), paint({color: ['#d33', '#2f6db5', '#e8b82c', '#3a9a5b', '#ee7733'][(k + Math.floor(rnd() * 3)) % 5], roughness: 0.5}), [0, -0.1 - k * 0.17, 0]); }
const bulbG = group(0.9, 2.55, -1.2); part(bulbG, new THREE.CylinderGeometry(0.004, 0.004, 0.6, 4), M.dark, [0, 0.3, 0], [0, 0, 0], false); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({color: '#fff1c8', toneMapped: false})); bulbG.add(bulb);
const lamp = new THREE.PointLight('#ffd89a', 0.0, 6, 1.7); lamp.position.set(0.9, 2.4, -1.2); scene.add(lamp);
const calSheets = [], calBack = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.74), new THREE.MeshStandardMaterial({map: calTex(2026), roughness: 0.8})); calBack.position.set(-3.2, 1.9, ZB + 0.12); scene.add(calBack);
for (let i = 0; i < 6; i++) { const piv = new THREE.Group(); piv.position.set(-3.2, 2.27, ZB + 0.125 + i * 0.002); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.74), new THREE.MeshStandardMaterial({map: calTex(i === 5 ? 2016 : 2016 + i), roughness: 0.8, side: THREE.DoubleSide})); m.position.set(0, -0.37, 0); piv.add(m); scene.add(piv); calSheets.push(piv); }
const clockMat = new THREE.MeshBasicMaterial({map: tex(256, 256, (g, w, h) => { g.fillStyle = '#f8f5ec'; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill(); g.strokeStyle = '#2b211c'; g.lineWidth = 8; g.stroke(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line(g, 128 + Math.sin(a) * 100, 128 - Math.cos(a) * 100, 128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112, 6); } line(g, 128, 128, 128, 56, 8); line(g, 128, 128, 180, 150, 8); }), toneMapped: false});
clockMat.color.setScalar(0.62); const clock = new THREE.Mesh(new THREE.CircleGeometry(0.2, 28), clockMat); clock.position.set(-2.3, 2.5, ZB + 0.12); scene.add(clock);
// dining table + bench at the left
box(1.4, 0.06, 0.75, M.plank, [-3.0, 0.74, -1.75], 0.012); for (const [dx, dz] of [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]]) box(0.06, 0.72, 0.06, M.plank, [-3.0 + dx, 0.36, -1.75 + dz], 0.008);
box(1.5, 0.05, 0.3, M.plank, [-3.0, 0.42, -0.95], 0.01); for (const dx of [-0.6, 0.6]) box(0.06, 0.4, 0.22, M.plank, [-3.0 + dx, 0.2, -0.95], 0.008);
{ const g = group(-3.45, 0.77, -1.8); part(g, new THREE.CylinderGeometry(0.06, 0.05, 0.13, 14), M.glass, [0, 0.065, 0]); part(g, new THREE.CylinderGeometry(0.052, 0.045, 0.07, 14), paint({color: '#b8793c', roughness: 0.4}), [0, 0.04, 0], [0, 0, 0], false); const g2 = group(-2.6, 0.77, -1.9); part(g2, new THREE.CylinderGeometry(0.05, 0.05, 0.1, 12), M.red, [0, 0.05, 0]); part(g2, new THREE.CylinderGeometry(0.04, 0.04, 0.02, 12), M.steel, [0, 0.11, 0]); }
// stove table at the right (kompor): burners, pot, kettle, gas tank
box(1.5, 0.7, 0.85, M.plank, [3.0, 0.35, -4.2], 0.012); box(1.6, 0.05, 0.95, M.steel, [3.0, 0.72, -4.2], 0.01);
const stove = group(3.0, 0.745, -4.2); part(stove, rbox(0.7, 0.1, 0.5, 0.02), paint({color: '#3b3d44', roughness: 0.4}), [0, 0.05, 0]); for (const dx of [-0.17, 0.17]) { part(stove, new THREE.CylinderGeometry(0.1, 0.11, 0.03, 20), M.dark, [dx, 0.115, 0]); part(stove, new THREE.TorusGeometry(0.065, 0.012, 6, 16), M.steel, [dx, 0.135, 0], [Math.PI / 2, 0, 0]); }
const pot = group(2.83, 0.88, -4.2); part(pot, new THREE.CylinderGeometry(0.17, 0.17, 0.2, 22), M.steel, [0, 0.1, 0]); part(pot, new THREE.CylinderGeometry(0.175, 0.175, 0.025, 22), M.steel, [0, 0.215, 0]); part(pot, new THREE.SphereGeometry(0.02, 8, 6), M.dark, [0, 0.24, 0]);
const kettle = group(3.17, 0.88, -4.2); part(kettle, new THREE.CylinderGeometry(0.11, 0.14, 0.2, 20), paint({color: '#3b8f5c', roughness: 0.4}), [0, 0.1, 0]); part(kettle, new THREE.CylinderGeometry(0.015, 0.03, 0.14, 8), paint({color: '#3b8f5c'}), [0.15, 0.17, 0], [0, 0, -0.9]);
cyl(0.17, 0.17, 0.55, paint({color: '#4a9a6b', roughness: 0.5}), [3.85, 0.28, -4.5], [0, 0, 0], 18);
const flames = [-0.17, 0.17].map(dx => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 12), new THREE.MeshBasicMaterial({color: '#6fb4ff', toneMapped: false, transparent: true, opacity: 0.0})); m.position.set(dx, 0.2, 0); stove.add(m); return m; });
const stoveLight = new THREE.PointLight('#8fc0ff', 0.0, 2.2, 1.8); stoveLight.position.set(3.0, 1.5, -3.3); scene.add(stoveLight);
const potSteam = L.dust(14, [2.8, 1.12, -4.25], [2.9, 1.7, -4.15], '#ffffff', 0.07, 0.0);
// big shelf poster, plants, bucket, crates, cat on the counter
cyl(0.2, 0.15, 0.34, M.pot, [-4.0, 0.17, 0.5], [0, 0, 0]); for (let i = 0; i < 9; i++) { const a = i * 0.7; ball(0.13, M.leaf, [-4.0 + Math.cos(a) * 0.12, 0.55 + (i % 3) * 0.17, 0.5 + Math.sin(a) * 0.12], [0.35, 1.3, 0.12]).rotation.set(0.5, a, 0.9); }
for (let i = 0; i < 4; i++) box(0.5, 0.3, 0.36, paint({color: ['#c9553a', '#2f6db5'][i % 2], roughness: 0.6}), [3.6, 0.15 + (i >> 1) * 0.3, -1.1 - (i % 2) * 0.38], 0.02);
const cat = group(3.6, 0.62, -1.3, 0.4); { const c = paint({color: '#e39a4b', roughness: 1}); part(cat, new THREE.SphereGeometry(0.14, 14, 10), c, [0, 0.13, 0]).scale.set(1.3, 1, 1); part(cat, new THREE.SphereGeometry(0.09, 12, 8), c, [0.17, 0.25, 0.0]); for (const z of [-0.04, 0.04]) part(cat, new THREE.ConeGeometry(0.03, 0.06, 8), paint({color: '#c97a33'}), [0.19, 0.34, z]); const tg = new THREE.Group(); tg.position.set(-0.17, 0.1, 0); cat.add(tg); part(tg, new THREE.CylinderGeometry(0.02, 0.025, 0.3, 8), c, [-0.12, 0.05, 0], [0, 0, 1.1]); cat.userData.tail = tg; }
// outdoors: far houses, tree, pole, street bike, sky
const stuc = paint({color: '#eadcb8', roughness: 0.95}), roofM = paint({color: '#b5523a', roughness: 0.8});
for (const [x, w, h, c] of [[-10, 6, 4.2, '#eadcb8'], [-3, 5, 3.6, '#cfe0d4'], [4, 6.5, 4.5, '#f0d9b5'], [12, 6, 3.8, '#d9c9e0']]) { box(w, h, 0.4, paint({color: c, roughness: 0.95}), [x, h / 2, 14], 0.01); box(w + 0.6, 0.35, 1.8, roofM, [x, h + 0.1, 13.4], 0.02, [0.3, 0, 0]); }
cyl(0.16, 0.22, 3.6, paint({color: '#6b4a2e', roughness: 1}), [7.2, 1.8, 6.6]); for (const [dx, dy, dz, r] of [[0, 4.2, 0, 1.5], [1.1, 3.7, 0.3, 1.1], [-1.0, 3.8, -0.2, 1.2]]) ball(r, paint({color: '#4a9a50', roughness: 1}), [7.2 + dx, dy, 6.6 + dz]);
cyl(0.09, 0.11, 6, paint({color: '#8d8a85', roughness: 0.8}), [-6.5, 3, 6.4]); box(1.6, 0.08, 0.08, paint({color: '#8d8a85'}), [-6.5, 5.6, 6.4], 0.01);
function makeBike(color) { const b = new THREE.Group(); scene.add(b); for (const z of [-0.55, 0.55]) part(b, new THREE.CylinderGeometry(0.28, 0.28, 0.1, 24), M.dark, [0, 0.28, z], [0, 0, Math.PI / 2]); part(b, rbox(0.26, 0.24, 0.95, 0.06), paint({color, roughness: 0.4}), [0, 0.52, 0]); part(b, rbox(0.24, 0.08, 0.5, 0.03), M.dark, [0, 0.68, -0.12]); part(b, rbox(0.62, 0.04, 0.04, 0.01), M.steel, [0, 0.92, 0.5]); b.rotation.y = Math.PI / 2; return b; }
const bikeA = makeBike('#c0392b'), bikeB = makeBike('#2f6db5');
const skyD = tex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4f9fe8'); gr.addColorStop(0.7, '#a6d4f6'); gr.addColorStop(1, '#e9f5ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h); { const q = g.createRadialGradient(700, 110, 6, 700, 110, 230); q.addColorStop(0, 'rgba(255,255,240,1)'); q.addColorStop(0.12, 'rgba(255,250,215,0.95)'); q.addColorStop(0.4, 'rgba(255,240,190,0.35)'); q.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(255,255,255,0.8)'; const x = rnd() * w, y = 60 + rnd() * 200; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + k * 28, y + (k % 2) * 8, 46, 22, 0, 0, 7); g.fill(); } } });
const skyS = tex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6a62a8'); gr.addColorStop(0.5, '#e5798a'); gr.addColorStop(0.8, '#ffa15a'); gr.addColorStop(1, '#ffd08a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(255,190,150,0.5)'; const x = rnd() * w, y = 80 + rnd() * 160; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + k * 30, y + (k % 2) * 8, 52, 18, 0, 0, 7); g.fill(); } } });
const mkSky = (map, z, op, order, back) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(240, 100), new THREE.MeshBasicMaterial({map, toneMapped: false, fog: false, transparent: true, opacity: op, depthWrite: false})); m.position.set(0, 34, z * 2.8); m.renderOrder = order; if (back) m.rotation.y = Math.PI; scene.add(m); return m; };
const skyBackD = mkSky(skyD, -22, 1, -2), skyBackS = mkSky(skyS, -21.9, 0, -1), skyFrontD = mkSky(skyD, 28, 1, -2, true), skyFrontS = mkSky(skyS, 27.9, 0, -1, true);
const leaves = L.dust(40, [-5, 0.5, -1], [5, 3.4, 4], '#cfe89a', 0.03, 0.55);
const motes = L.dust(70, [-3.6, 0.3, -5], [3.6, 2.8, 1], '#fff0c2', 0.025, 0.55);


// =====================================================================================
// the village behind and beside the warung (like a real kampung): dirt lane, bamboo fence, tile-roofed houses, palms, rice fields, power lines, hills
// =====================================================================================
const dirtTex = tex(512, 512, (g, w, h) => { g.fillStyle = '#b5694a'; g.fillRect(0, 0, w, h); brush(g, w, h, '#c98462', 300, 12, 0.3); brush(g, w, h, '#8f4f36', 260, 9, 0.3); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${150 + rnd() * 60},${110 + rnd() * 40},90,0.6)`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 3, 0, 7); g.fill(); } }, [14, 3]);
const grassTex2 = tex(512, 512, (g, w, h) => { g.fillStyle = '#5f9a3e'; g.fillRect(0, 0, w, h); brush(g, w, h, '#78b54e', 360, 7, 0.4); brush(g, w, h, '#47802f', 300, 7, 0.4); brush(g, w, h, '#8ec45e', 120, 5, 0.4); }, [30, 18]);
const fieldTex = tex(512, 512, (g, w, h) => { g.fillStyle = '#7cb04a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = i % 2 ? '#93c75a' : '#5f9a3a'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, i * 13 + 6); g.lineTo(w, i * 13 + 6); g.stroke(); } brush(g, w, h, '#a5d86a', 120, 5, 0.4); }, [6, 4]);
const tileRoofTex = tex(256, 256, (g, w, h) => { g.fillStyle = '#b4492f'; g.fillRect(0, 0, w, h); for (let r = 0; r < 10; r++) { for (let c = 0; c < 8; c++) { g.fillStyle = ((r + c) % 2) ? '#c45a3c' : '#a43e28'; g.fillRect(c * 32 + (r % 2) * 16 - 16, r * 26, 30, 24); } } brush(g, w, h, '#7a2e1e', 80, 12, 0.3); }, [2, 1]);
const bambooTex = tex(128, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#c9b45a'); gr.addColorStop(0.45, '#f0dc8a'); gr.addColorStop(1, '#a8943f'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let y = 30; y < h; y += 85) { g.fillStyle = '#7e6c2a'; g.fillRect(0, y, w, 6); } brush(g, w, h, '#8fa24a', 20, 6, 0.3); });
const frondTex = tex(256, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#2f6a2f'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 32); g.lineTo(w, 32); g.stroke(); for (let i = 0; i < 26; i++) { const x = 14 + i * 9, len = 26 * (1 - i / 34); g.strokeStyle = i % 2 ? '#3f8a3a' : '#4e9c46'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 10, 32 - len); g.moveTo(x, 32); g.lineTo(x + 10, 32 + len); g.stroke(); } });
const bambooM = paint({map: bambooTex, roughness: 0.55}), tileRoofM = paint({map: tileRoofTex, roughness: 0.7});
const frondM = new THREE.MeshStandardMaterial({map: frondTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.8});
add(new THREE.PlaneGeometry(160, 110), paint({map: grassTex2, roughness: 1}), [0, -0.01, -62], [-Math.PI / 2, 0, 0], false);
add(new THREE.PlaneGeometry(160, 3.4), paint({map: dirtTex, roughness: 1}), [0, -0.004, -12.5], [-Math.PI / 2, 0, 0], false);       // the lane behind the warung
add(new THREE.PlaneGeometry(60, 3.2), paint({map: dirtTex, roughness: 1}), [-34, -0.004, 0.2], [-Math.PI / 2, 0, 0], false);
add(new THREE.PlaneGeometry(50, 26), paint({map: fieldTex, roughness: 1}), [-30, -0.002, -28], [-Math.PI / 2, 0, 0], false);          // rice field
add(new THREE.PlaneGeometry(44, 20), paint({map: fieldTex, roughness: 1}), [34, -0.002, -26], [-Math.PI / 2, 0, 0], false);
// bamboo fence along the lane
for (let i = 0; i < 40; i++) { const x = -18 + i * 0.95; cyl(0.045, 0.045, 1.15, bambooM, [x, 0.575, -8.6], [0, 0, 0], 8); }
for (const y of [0.4, 0.85]) { const m = cyl(0.04, 0.04, 38, bambooM, [0, y, -8.55], [0, 0, Math.PI / 2], 8); }
// tile-roofed houses
function kampungHouse(x, z, ry, w, d, h, wall) {
  const g = group(x, 0, z, ry); part(g, new THREE.BoxGeometry(w, h, d), paint({color: wall, roughness: 0.95}), [0, h / 2, 0]);
  const roof = part(g, new THREE.ConeGeometry(Math.hypot(w, d) * 0.62, 1.5, 4), tileRoofM, [0, h + 0.75, 0], [0, Math.PI / 4, 0]); roof.scale.set(w / (Math.hypot(w, d) * 0.88) * 1.25, 1, d / (Math.hypot(w, d) * 0.88) * 1.25);
  part(g, new THREE.PlaneGeometry(0.9, 1.9), paint({color: '#5b3a22'}), [0, 0.95, d / 2 + 0.01], [0, 0, 0], false); part(g, new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({color: '#7f9fb5', toneMapped: false}), [w * 0.3, 1.5, d / 2 + 0.01], [0, 0, 0], false);
  part(g, new THREE.BoxGeometry(w + 0.4, 0.12, 0.8), paint({color: '#d9c9a0'}), [0, 2.4, d / 2 + 0.4]); return g;
}
[[-9, -17, 0.15, 6, 4, 2.8, '#efe3c4'], [-1, -19, -0.1, 7, 4.5, 3.0, '#d9ead8'], [8, -16, 0.2, 6, 4, 2.7, '#f1d9b8'], [16, -20, -0.15, 7, 5, 3.0, '#e6e0cc'], [-18, -21, 0.3, 6, 4.5, 2.8, '#ecd6c0'], [24, -24, 0.1, 7, 5, 3.0, '#d9e4ea'], [-27, -25, -0.2, 7, 5, 3.0, '#efe3c4'], [4, -30, 0.0, 8, 5, 3.2, '#f3e9d2']].forEach(a => kampungHouse(...a));
// palms and round trees
function palm(x, z, h = 7, lean = 0.12) {
  const g = group(x, 0, z, rnd() * 6); for (let i = 0; i < 6; i++) part(g, new THREE.CylinderGeometry(0.17 - i * 0.012, 0.2 - i * 0.012, h / 6 + 0.05, 8), paint({color: '#8a6a48', roughness: 1}), [Math.sin(i * lean) * i * 0.18, (i + 0.5) * h / 6, 0], [0, 0, -lean * i * 0.3]);
  const top = new THREE.Group(); top.position.set(Math.sin(5 * lean) * 5 * 0.18, h, 0); g.add(top);
  for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), frondM); f.position.set(1.4, 0.1, 0); const arm = new THREE.Group(); arm.rotation.set(0, i * 0.7, 0); f.rotation.set(Math.PI / 2 + 0.2 * Math.sin(i), 0, -0.45); arm.add(f); top.add(arm); f.castShadow = true; }
  return g;
}
for (const [x, z, h] of [[-5.5, -9.8, 7], [6.2, -10.5, 8], [-13, -10.4, 7.5], [13, -11, 8.5], [-22, -12, 7], [21, -13, 7.5], [-7.5, 3.8, 6.5], [10.5, 2.5, 7]]) palm(x, z, h, 0.1 + rnd() * 0.08);
for (const [x, z, r, c] of [[-16, -24, 2.4, '#4a9a50'], [3.5, -26, 2.2, '#3f8f48'], [13, -23, 2.6, '#559e50'], [-26, -27, 3.0, '#4a9a50'], [22, -27, 2.8, '#3f8f48'], [-6, -33, 2.8, '#5aa352']]) { cyl(0.2, 0.28, r * 1.1, paint({color: '#6b4a2e', roughness: 1}), [x, r * 0.55, z]); ball(r, paint({color: c, roughness: 1}), [x, r * 1.5, z], [1, 0.85, 1]); ball(r * 0.7, paint({color: shade(c, 0.08), roughness: 1}), [x + r * 0.6, r * 1.2, z + 0.3]); }
// power poles and sagging wires, far hills
const wirePts = [];
for (let i = 0; i < 8; i++) { const x = -28 + i * 8; cyl(0.1, 0.13, 7.2, paint({color: '#8d8a85', roughness: 0.9}), [x, 3.6, -14.2]); box(2.0, 0.1, 0.1, paint({color: '#5b4a3a'}), [x, 6.9, -14.2], 0.01); }
for (const dy of [-0.8, 0, 0.8]) for (let i = 0; i < 7; i++) { const x0 = -28 + i * 8, pts = []; for (let k = 0; k <= 12; k++) { const u = k / 12; pts.push(new THREE.Vector3(x0 + u * 8, 6.9 + 0.0 - Math.sin(u * Math.PI) * 0.7, -14.2 + dy * 0.0 + dy * 0.4)); } scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 4), new THREE.MeshBasicMaterial({color: '#1d1d22'}))); }
for (const [x, w, c] of [[-40, 60, '#7fae7a'], [10, 70, '#8bb887'], [55, 50, '#78a876']]) { const m = ball(1, paint({color: c, roughness: 1}), [x, -2, -75], [w, 14, 10], false); }

// light
for (const [x, z] of [[-2.2, -1.0], [2.0, -1.0], [0.5, -4.2]]) { const f = new THREE.PointLight('#fff0d0', 0.9, 7, 1.6); f.position.set(x, 2.5, z); scene.add(f); }
const hemi = new THREE.HemisphereLight('#dcecff', '#9a8a70', 0.95); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff2d8', 2.4); sun.position.set(3, 7, 9); sun.target.position.set(0, 0, -2.5); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, {left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 45}); sun.shadow.bias = -0.0008; sun.shadow.radius = 3; scene.add(sun, sun.target);

// =====================================================================================
// people
// =====================================================================================
function newPerson(looks, h, glow = 0.28) { const p = L.person(looks, [0, 0, 0], h, glow); p.userData.half = p.position.y; p.userData.shadow = scene.children[scene.children.length - 1]; return p; }
const LOOK = {
  rafi: {seed: 11, hair: '#1b1512', skin: '#c99266', shadeRGB: [140, 84, 54], midRGB: [216, 164, 124], top: '#f6f4ee', topShade: '#d3cfc3', apron: null, buttons: true, collar: '#ffffff', tie: '#c0392b', hat: false, face: 'tired', holding: 'none', bag: true},
  teknisi: {seed: 12, hair: '#1b1512', skin: '#c99266', shadeRGB: [140, 84, 54], midRGB: [216, 164, 124], top: '#e8782e', topShade: '#c25f1f', apron: null, buttons: false, zip: true, collar: false, lanyard: '#2f6db5', hat: false, face: 'smirk', holding: 'none', stache: '#2b211c'},
  warti: {seed: 13, hijab: '#4f8a68', skin: '#d2a074', shadeRGB: [150, 96, 62], midRGB: [226, 180, 138], top: '#d98c5f', topShade: '#b56d42', apron: '#f1e3c0', apronShade: '#cdb98e', buttons: false, collar: false, hat: false, face: 'smirk', holding: 'none'},
};
const rafi = newPerson(LOOK.rafi, 1.3), teknisi = newPerson(LOOK.teknisi, 1.8), warti = newPerson(LOOK.warti, 1.72);
function put(p, pos, pose = {}) { p.position.set(pos[0], p.userData.half + pos[1], pos[2]); p.userData.shadow.position.set(pos[0], pos[1] + 0.005, pos[2] + 0.02); p.userData.shadow.visible = pos[1] > -0.05 && pos[2] < 30; L.face(p); L.act(p, pose); }
const blinkAt = (t, off, every = 3.4) => ((t + off) % every) < 0.09;
function pathAt(W, t) {
  let i = 0; while (i < W.length - 2 && t >= W[i + 1].t) i++;
  const a = W[i], b = W[i + 1], p0 = W[Math.max(0, i - 1)], p3 = W[Math.min(W.length - 1, i + 2)], dt = b.t - a.t, u = clamp((t - a.t) / dt);
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const one = key => a[key].map((_, j) => { const ma = (b[key][j] - p0[key][j]) / ((b.t - p0.t) || 1), mb = (p3[key][j] - a[key][j]) / ((p3.t - a.t) || 1); return h00 * a[key][j] + h10 * dt * ma + h01 * b[key][j] + h11 * dt * mb; });
  return [one('p'), one('l')];
}
function route(pts, w) {
  const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), total = segs.reduce((x, y) => x + y, 0);
  let s = clamp(w) * total;
  for (let i = 0; i < segs.length; i++) { if (s <= segs[i] || i === segs.length - 1) { const u = clamp(s / segs[i]); return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]; } s -= segs[i]; }
}
const WALK_RATE = 9.0;
const stride = (t, o = 0) => ({walk: t * WALK_RATE + o, bob: -Math.abs(Math.sin(t * WALK_RATE + o)) * 14});
const punch = (t, a, over = 0.12, back = 0.5) => [[t, a, over], [t + back, -a, 0.4]];
// walk along a route between two times: returns [pos, pose]
function walk(pts, t, t0, t1, extra = {}, who = 0) { const w = ramp(t, t0, t1), [x, z] = route(pts, w); const moving = t > t0 && t < t1 && w < 0.995; return [[x, 0, z], {...(moving ? stride(t, who) : {}), ...extra}]; }

// ----- props that move
const plate = group(0, 0, 0); part(plate, new THREE.CylinderGeometry(0.15, 0.12, 0.025, 22), M.white, [0, 0.0125, 0]); part(plate, new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.rice, [-0.02, 0.025, 0.01]).scale.set(1.2, 0.9, 1);
part(plate, new THREE.SphereGeometry(0.05, 12, 8), M.egg, [0.07, 0.04, 0.05]).scale.set(1, 0.7, 1); for (let i = 0; i < 6; i++) part(plate, new THREE.SphereGeometry(0.02, 8, 6), M.veg, [-0.07 + i * 0.02, 0.035, -0.07 + (i % 2) * 0.03]);
const spoon = group(0, 0, 0); part(spoon, new THREE.CylinderGeometry(0.006, 0.006, 0.15, 6), M.steel, [0, 0.07, 0], [0, 0, 0.4]); part(spoon, new THREE.SphereGeometry(0.02, 8, 6), M.steel, [-0.03, 0.005, 0]).scale.set(1, 0.4, 1.2);
const bills = group(0, 0, 0); part(bills, new THREE.BoxGeometry(0.1, 0.004, 0.05), M.bill, [0, 0, 0]); part(bills, new THREE.BoxGeometry(0.1, 0.004, 0.05), M.bill2, [0.012, 0.005, 0.01], [0, 0.2, 0]);
const wrench = group(0, 0, 0); part(wrench, new THREE.CylinderGeometry(0.012, 0.012, 0.28, 8), M.steel, [0, 0.14, 0]); part(wrench, new THREE.TorusGeometry(0.03, 0.01, 6, 10, 4.6), M.steel, [0, 0.29, 0]);
const toolbox = group(2.0, 0.0, -2.3); part(toolbox, rbox(0.42, 0.2, 0.22, 0.02), M.red, [0, 0.1, 0]); part(toolbox, new THREE.BoxGeometry(0.2, 0.03, 0.03), M.steel, [0, 0.23, 0]); toolbox.visible = false;
const place = (g, p, on = true) => { g.visible = on; if (on) g.position.set(...p); };

// ----- states for each character at time T
const SEATR = [-3.0, -0.12, -0.78];       // Rafi seated on the bench
const BW = [-0.4, 0, -3.05];              // Bu Warti's place behind the counter
const RAFI_AT_CASE = [1.0, 0, -1.55];
function rafiKid(T) {
  if (T < 0.4) return [[-4.2, 0, 3.0], {face: 'tired'}];
  if (T < 5.3) return walk([[-4.2, 3.0], [-2.0, 1.3], [0.4, -0.2], RAFI_AT_CASE.filter((_, i) => i != 1)], T, 0.4, 5.3, {face: 'tired', lean: 3});
  if (T < 22.5) {
    const down = T > 18.6, ask = T > 11.3 && T < 15.6, bk = blinkAt(T, 0.3, 2.6);
    let reach, pose = {face: down ? 'down' : ask ? 'tired' : 'tired', blink: bk, tilt: down ? -6 : 3 * Math.sin(T * 1.3), lean: 1, bob: 6 * Math.sin(T * 1.2), sweat: ask ? 0.35 : 0};
    if (T > 7.9 && T < 22.4) reach = [RAFI_AT_CASE[0] + 0.05 + 0.01 * Math.sin(T * 5), lerp(0.55, 0.62, ramp(T, 7.9, 8.6)), RAFI_AT_CASE[2] + 0.22];
    return [RAFI_AT_CASE, {...pose, reach}];
  }
  if (T < 24.95) return walk([[1.0, -1.55], [0.1, -0.5], [-0.6, 0.3]], T, 22.5, 24.95, {face: 'down', lean: 4});
  if (T < 28.2) { if (T < 25.9) return [[-0.6, 0, 0.3], {face: 'tired', tilt: 4 + 6 * Math.sin((T - 24.95) * 3)}]; return walk([[-0.6, 0.3], [-2.3, 0.1], [-3.0, -0.2], [-3.0, -0.78]], T, 25.9, 28.2, {face: 'tired'}); }
  const seated = {bob: 85, lean: 1, blink: blinkAt(T, 0.3, 2.6)};
  if (T < 38.6) { const hold = T > 33.2 ? 'none' : 'bills'; return [SEATR, {...seated, face: T > 34.8 ? 'tired' : 'down', tilt: 2 * Math.sin(T * 1.4), reach: T > 32.0 && T < 35.2 ? [-2.75, 0.8 + 0.02 * Math.sin(T * 6), -1.2] : undefined}]; }
  if (T < 42.2) { const k = (T - 38.6) % 1.2, scoop = Math.sin(clamp(k / 1.2) * Math.PI); return [SEATR, {...seated, face: 'happy', tilt: 3, sweat: 0, reach: [lerp(-3.0, -3.0, 0), lerp(0.78, 0.98, scoop), lerp(-1.55, -0.98, scoop)]}]; }
  if (T < 43.6) return walk([[-3.0, -0.78], [-2.2, 0.2], [-0.5, 1.2], [2.5, 3.0], [8, 3.2]], T, 42.2, 43.6, {face: 'happy', lean: 3, wave: T > 42.9 ? 1 : 0});
  return [GONE, {}];
}
function adult(T) {
  if (T < 44.5) return [GONE, {}];
  const R = [[-3.2, 4.2], [-0.5, 1.5], [1.7, 0.2], [2.5, -1.3], [2.4, -3.0]];
  if (T < 48.4) return walk(R, T, 44.5, 48.4, {face: 'smirk', lean: 2, holding: 'none'}, 1);
  const stand = {face: 'smirk', blink: blinkAt(T, 0.5, 2.8), tilt: 2 * Math.sin(T * 1.1)};
  const P = [2.4, 0, -3.0];
  if (T < 51.1) return [P, {...stand, face: 'smirk'}];
  if (T < 53.6) return [P, {...stand, face: 'smirk', reach: [2.88 + 0.015 * Math.sin(T * 9), 0.9 + 0.01 * Math.sin(T * 11), -4.05], lean: 4}];
  if (T < 57.0) return [P, {...stand, face: 'happy'}];
  return [P, {...stand, face: 'happy', tilt: 3 + 2 * Math.sin(T * 1.3)}];
}
function bu(T) {
  const p0 = BW, idle = {blink: blinkAt(T, 0.9, 3.1), tilt: 2 * Math.sin(T * 0.9)};
  if (T < 11.3) { const wipe = T > 2 && T < 10 ? [lerp(-0.1, 0.6, 0.5 + 0.5 * Math.sin(T * 2.2)), 0.93, -2.55] : undefined; return [p0, {...idle, face: 'smirk', reach: wipe, lean: 1}]; }
  if (T < 15.7) return [[-0.1, 0, -3.2], {...idle, face: 'smirk', tilt: 5, lean: 3}];
  if (T < 19.0) return [[-0.1, 0, -3.2], {...idle, face: T > 16.4 ? 'smirk' : 'tired', lean: 2}];
  if (T < 24.9) return [[-0.1, 0, -3.2], {...idle, face: 'down', tilt: -4}];
  if (T < 27.0) { const call = T > 24.9 && T < 26.4; return [[-0.1, 0, -3.2], {...idle, face: 'happy', wave: call ? 1 : 0, lean: 3, reach: undefined}]; }
  if (T < 31.1) { const w = ramp(T, 27.1, 27.9), x = lerp(-0.1, -1.1, w), sc = Math.sin(T * 6) * 0.02; return [[x, 0, -3.2], {...idle, face: 'happy', blink: false, reach: [-1.3 + sc, 0.95 + (T > 29.0 ? 0.04 * Math.sin(T * 7) : 0), -3.4]}]; }
  if (T < 32.9) return walk([[-1.1, -3.2], [-2.1, -3.0], [-2.5, -2.4], [-2.6, -1.4]], T, 31.1, 32.9, {face: 'happy', reach: [0, 0.95, -3]}.reach ? {face: 'happy'} : {});
  if (T < 42.2) return [[-2.6, 0, -1.4], {...idle, face: T > 35.2 ? 'happy' : 'smirk', lean: 2, reach: T > 35.5 && T < 38.2 ? [-2.9, 1.15, -0.95] : undefined, tilt: 4 + 3 * Math.sin(T * 1.2)}];
  if (T < 42.9) return [[-2.6, 0, -1.4], {...idle, face: 'happy', wave: 1}];
  if (T < 44.3) return walk([[-2.6, -1.4], [-2.2, -2.6], [-1.0, -3.0], [2.6, -2.7]], T, 42.9, 44.3, {face: 'smirk'}, 2);
  const stoveP = [3.55, 0, -2.75];
  if (T < 49.3) return [stoveP, {...idle, face: 'smirk', glasses: '#2b211c', reach: [3.25, 0.98, -3.75 + 0.02 * Math.sin(T * 3)], tilt: 3}];
  if (T < 53.4) return [stoveP, {...idle, glasses: '#2b211c', face: 'down', tilt: 5, lean: 2}];
  if (T < 54.0) return [stoveP, {...idle, glasses: '#2b211c', face: 'happy', wave: 1}];
  if (T < 56.4) return [stoveP, {...idle, glasses: '#2b211c', face: 'smirk', reach: [3.2, 1.0, -2.55 + 0.02 * Math.sin(T * 4)], lean: 2}];
  if (T < 59.4) return [stoveP, {...idle, glasses: '#2b211c', face: T > 57.9 ? 'shock' : 'tired', blink: false, reach: T < 58.5 ? [3.2, 1.0, -2.55] : undefined, lean: 0}];
  return [stoveP, {...idle, glasses: '#2b211c', face: 'happy', lean: 3, tilt: 4 * Math.sin(T * 1.1), reach: T > 62.2 && T < 64.0 ? [2.8, 1.1, -2.7] : undefined}];
}

// =====================================================================================
// world: light of the day, props, little living things
// =====================================================================================
const WARM = new THREE.Color('#ffb36b'), WHITE = new THREE.Color('#fff2d8'), tmpC = new THREE.Color();
function world(T) {
  const ev = ramp(T, 42.8, 45.2);                                   // the years pass: noon -> late-afternoon gold
  const flick = 0.0;
  sun.color.copy(WHITE).lerp(WARM, ev); sun.intensity = lerp(2.5, 2.2, ev);
  const ang = lerp(0.95, 0.28, ev);                                   // sun elevation rises from high to low
  sun.position.set(lerp(3, 6.5, ev), 9 * Math.sin(ang) + 0.5, 9.5 * Math.cos(ang) + 2);
  hemi.intensity = lerp(1.0, 0.8, ev); hemi.color.set(ev > 0.5 ? '#ffd9b0' : '#dcecff'); hemi.groundColor.set('#9a8260');
  scene.fog.color.set(ev > 0.01 ? '#' + tmpC.set('#f3e6cc').lerp(new THREE.Color('#ffc78a'), ev).getHexString() : '#f3e6cc');
  skyBackS.material.opacity = ev; skyFrontS.material.opacity = ev; skyBackD.material.opacity = 1; skyFrontD.material.opacity = 1;
  lamp.intensity = 0.9 * ramp(T, 46, 62); bulb.material.color.set(lamp.intensity > 0.1 ? '#ffe9a8' : '#e8dcb8');
  bulbG.rotation.z = 0.04 * Math.sin(T * 1.3); bulbG.rotation.x = 0.03 * Math.sin(T * 1.1 + 1);
  strings.forEach((g, i) => { g.rotation.z = 0.05 * Math.sin(T * 1.5 + i * 0.9); g.rotation.x = 0.03 * Math.sin(T * 1.2 + i); });
  cat.userData.tail.rotation.z = 0.5 * Math.sin(T * 2.3); cat.rotation.y = 0.4 + 0.1 * Math.sin(T * 0.6);
  cat.position.set(3.6, 0.62 + 0.004 * Math.sin(T * 2.5), -1.3);
  leaves.position.set(Math.sin(T * 0.4) * 0.5, ((T * 0.09) % 0.6) * -1 + 0.3, Math.cos(T * 0.3) * 0.3);
  cookSteam.position.y = 0; potSteam.position.y = 0;
  calSheets.forEach((piv, i) => { const a = clamp((T - (42.95 + i * 0.22)) / 0.45), rot = a * 1.55; piv.rotation.x = -rot - 0.04 * Math.sin(T * 1.5) * (1 - a); piv.visible = !(a >= 1); });
  clock.rotation.z = 0;
  // street life
  const b1 = clamp((T - 3.0) / 5.0), b2 = clamp((T - 19.5) / 4.5), b3 = clamp((T - 47.0) / 4.2), b4 = clamp((T - 63.0) / 5.0);
  place(bikeA, [lerp(-13, 13, b1 > 0 && b1 < 1 ? b1 : b2 > 0 && b2 < 1 ? b2 : 0.5), 0, 9.3], b1 > 0 && b1 < 1 || b2 > 0 && b2 < 1);
  bikeA.position.x = (b1 > 0 && b1 < 1) ? lerp(-13, 13, b1) : (b2 > 0 && b2 < 1) ? lerp(13, -13, b2) : 40; bikeA.rotation.y = (b1 > 0 && b1 < 1) ? Math.PI / 2 : -Math.PI / 2;
  bikeB.position.set((b3 > 0 && b3 < 1) ? lerp(13, -13, b3) : (b4 > 0 && b4 < 1) ? lerp(-13, 13, b4) : 40, 0, 11.2); bikeB.rotation.y = (b3 > 0 && b3 < 1) ? -Math.PI / 2 : Math.PI / 2;
  // prop attachments to characters
  const rk = rafiKid(T), wb = bu(T);
  const holdBills = (T > 7.9 && T < 24.9) || (T > 32.0 && T < 33.5);
  place(bills, [RAFI_AT_CASE[0] + 0.05, 0.62, RAFI_AT_CASE[2] + 0.22], T > 7.9 && T < 22.4); if (bills.visible) bills.rotation.set(0.5, 0.3, 0);
  if (T >= 32.0 && T < 35.3) { place(bills, [-2.75, 0.8 + 0.02 * Math.sin(T * 6), -1.2]); bills.rotation.set(0.4, 0.3, 0); }
  if (T >= 54.0 && T < 59.4) { place(bills, [3.2, 1.0, -2.55]); bills.rotation.set(0.4, 0.3, 0); } else if (T < 54) { /* keep earlier placement */ }
  if (!((T > 7.9 && T < 22.4) || (T >= 32.0 && T < 35.3) || (T >= 54.0 && T < 59.4))) bills.visible = false;
  // plate: ladled on the back table, carried, set down, eaten
  if (T < 27.2) place(plate, [0, 0, 0], false);
  else if (T < 31.1) { place(plate, [-1.3, 0.95, -3.4]); }
  else if (T < 33.2) { const [pos] = wb; place(plate, [pos[0] + 0.1, 0.98, pos[2] + 0.3]); }
  else if (T < 42.2) place(plate, [-3.0, 0.775, -1.55]);
  else place(plate, [0, 0, 0], false);
  const eating = T > 38.6 && T < 42.2;
  if (eating) { const k = ((T - 38.6) % 1.2) / 1.2, sc = Math.sin(k * Math.PI); place(spoon, [-3.0, lerp(0.8, 0.98, sc), lerp(-1.55, -0.98, sc)]); spoon.rotation.set(0, 0, 0.3); } else spoon.visible = false;
  const wr = T > 51.1 && T < 53.7; place(wrench, [2.9, 0.92, -4.0], wr); if (wr) wrench.rotation.set(0.4, 0, -1.1 + 0.2 * Math.sin(T * 9));
  toolbox.visible = T > 48.4;
  // stove: out until the repair, then a warm blue flame and a pot that steams
  const fl = ramp(T, 52.6, 52.95) * (0.9 + 0.1 * Math.sin(T * 30)); flames.forEach((m, i) => { m.material.opacity = fl; m.scale.set(1, 0.8 + 0.3 * Math.sin(T * 25 + i * 2), 1); }); stoveLight.intensity = 0.35 * fl;
  potSteam.visible = T > 53; cookSteam.visible = true;
  motes.visible = true;
  L.renderer.toneMappingExposure = lerp(1.0, 1.02, ev);
}

// =====================================================================================
// camera: ONE continuous move through the whole warung (the place never changes)
// =====================================================================================
const W = [
  {t: 0.0,  p: [-1.2, 1.5, 7.2],  l: [0.0, 1.1, -2.0]},
  {t: 2.4,  p: [-2.0, 1.35, 4.2], l: [-0.6, 1.0, -1.6]},          // follows Rafi up to the warung
  {t: 5.4,  p: [-0.3, 1.15, 1.2], l: [0.9, 0.95, -1.9]},
  {t: 8.2,  p: [0.55, 0.95, -0.2], l: [1.0, 0.8, -1.6]},            // macro: the two thousand rupiah
  {t: 10.4, p: [0.6, 1.2, 0.5],   l: [0.7, 1.0, -2.2]},
  {t: 13.0, p: [0.5, 1.28, 0.2],  l: [0.4, 1.15, -2.6]},            // the question
  {t: 16.9, p: [0.1, 1.45, -0.4], l: [-0.1, 1.3, -3.1]},            // Bu Warti: delapan ribu
  {t: 19.4, p: [0.55, 0.95, 0.1], l: [1.0, 0.9, -1.6]},             // Rafi looks down
  {t: 22.8, p: [0.2, 1.1, 1.5],   l: [0.4, 1.0, -1.0]},
  {t: 25.0, p: [-0.4, 1.5, 2.2],  l: [-0.4, 1.15, -1.0]},           // "tunggu": both in view
  {t: 27.6, p: [-1.2, 1.35, -0.2], l: [-1.2, 1.1, -3.1]},           // she ladles the rice
  {t: 30.4, p: [-1.0, 1.25, -0.9], l: [-1.4, 1.05, -3.35]},
  {t: 33.4, p: [-1.6, 1.15, 0.5], l: [-2.8, 0.95, -1.4]},           // the plate arrives at the table
  {t: 36.5, p: [-1.4, 1.25, 0.9], l: [-2.9, 1.1, -1.2]},
  {t: 39.5, p: [-2.1, 1.0, 0.1],  l: [-3.0, 0.95, -1.0]},           // Rafi eats, holding back tears
  {t: 42.4, p: [-1.6, 1.4, 1.6],  l: [-2.2, 1.1, -1.4]},
  {t: 44.0, p: [-0.4, 1.7, 3.2],  l: [-2.4, 2.2, -5.9]},            // the calendar: years go by
  {t: 45.6, p: [0.8, 1.55, 3.4],  l: [1.2, 1.1, -2.2]},
  {t: 48.0, p: [1.6, 1.4, 2.0],   l: [2.4, 1.1, -2.6]},             // the technician arrives
  {t: 50.2, p: [2.5, 1.35, 0.5],  l: [3.1, 1.1, -3.4]},
  {t: 52.5, p: [2.9, 1.15, -0.8], l: [2.9, 0.9, -4.0]},             // the stove lights up
  {t: 55.0, p: [2.2, 1.4, 0.3],   l: [3.0, 1.2, -2.8]},
  {t: 57.5, p: [2.5, 1.5, -0.6],  l: [3.4, 1.4, -2.7]},             // her face
  {t: 59.8, p: [2.9, 1.45, -1.2], l: [3.3, 1.4, -2.7]},
  {t: 62.0, p: [2.0, 1.6, 1.6],   l: [3.0, 1.25, -2.8]},
  {t: 65.0, p: [0.5, 1.9, 5.2],   l: [1.4, 1.3, -2.8]},             // pulling back out onto the street
  {t: 67.8, p: [0.0, 1.7, 7.4],   l: [1.0, 1.7, -2.4]},
  {t: 69.8, p: [-0.4, 1.9, 8.4],  l: [0.8, 2.0, -2.4]},
];
let curLook = [0, 1, -3];
function camTake(t) {
  const [p, l] = pathAt(W, t), sw = sway(t, 0.0035); let s = [0, 0, 0];
  for (const [t0, a, len] of [[53.0, 0.01, 0.5], [10.0, 0.004, 0.5], [42.2, 0.006, 0.5]]) { const q = shake(t, t0, a, len); s = s.map((v, i) => v + q[i]); }
  camera.position.set(p[0] + sw[0] + s[0], p[1] + sw[1] + s[1], p[2] + sw[2] + s[2]); camera.lookAt(...l); curLook = l;
}
function take(T) {
  camTake(T);
  put(rafi, ...rafiKid(T)); put(warti, ...bu(T)); put(teknisi, ...adult(T));
}

L.play({
  seconds: DUR, fade: 0.0, captions: CAPS, world,
  shots: [
    {from: 0, to: DUR, fade: 0.0, zoom: {start: 0.95, creep: 0.04, punches: [...punch(16.5, 0.05, 0.15, 0.6), ...punch(24.95, 0.05, 0.2, 0.6), ...punch(38.6, 0.03, 0.3, 0.8), ...punch(52.6, 0.06, 0.1, 0.6), ...punch(59.4, 0.06, 0.2, 0.9)]}, focusOn: () => curLook, camera: (t, k) => take(t)},
  ],
});
