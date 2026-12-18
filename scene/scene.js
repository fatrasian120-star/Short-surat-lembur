// "Karyawan Ini Minta Surat Lembur, Bos Langsung Pucat": a 43 s 2.5D cartoon Short.
// Set: an Indonesian open-plan office at golden hour that turns into night. Everything is deterministic from t.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makeLook} from '/cartoon/look.js';

document.fonts.add(await new FontFace('Cap', 'url(/scene/fonts/FiraSans-Black.ttf)').load());
const CAPS = await (await fetch('/scene/captions.json')).json();
const DUR = 43.18;

const L = makeLook({bg: '#2a2018', fog: '#e9c9a2', fogDensity: 0.013, exposure: 1.0, focus: 2.5, blur: 5.2,
                    bloom: [0.34, 0.5, 0.9], seed: 41, lineWidth: 2.3});
const {scene, camera, rnd, tex, line, brush, shade, paint, add, box, at, mix, smooth} = L;
const F = '"Cap", "DejaVu Sans", sans-serif';

// ---------- little helpers ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (t, a, b) => smooth(at(t, a, b));
const lerp = (a, b, k) => a + (b - a) * k;
const col = h => new THREE.Color(h);
const mixHex = (a, b, k) => '#' + col(a).lerp(col(b), clamp(k)).getHexString();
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

// room: x -3..3, z -9.2..4.2, ceiling 3.0
const X0 = -3, X1 = 3, Z0 = -9.2, Z1 = 4.2, CH = 3.0, ZC = (Z0 + Z1) / 2, ZL = Z1 - Z0;

// =====================================================================================
// textures
// =====================================================================================
const carpetTex = tex(1024, 1024, (g, w, h) => {
  const n = 4, s = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = shade((i + j) % 2 ? '#5b6c84' : '#647690', (rnd() - 0.5) * 0.03); g.fillRect(i * s, j * s, s, s); }
  brush(g, w, h, '#7d8ea6', 320, 12, 0.18); brush(g, w, h, '#47566b', 260, 14, 0.2); brush(g, w, h, '#8a9ab0', 120, 5, 0.25);
  for (let i = 0; i <= n; i++) { line(g, i * s, 0, i * s, h, 3, '#3e4b5c'); line(g, 0, i * s, w, i * s, 3, '#3e4b5c'); }
}, [3, 6.7]);
const wallTex = tex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#efe5d3'; g.fillRect(0, 0, w, h); brush(g, w, h, '#f7efe0', 160, 70, 0.3); brush(g, w, h, '#dccfb7', 120, 60, 0.18);
  g.fillStyle = '#c9b99f'; g.fillRect(0, h * 0.935, w, h * 0.065); line(g, 0, h * 0.935, w, h * 0.935, 5); line(g, 0, h - 3, w, h - 3, 4);
  g.fillStyle = '#d9cbb0'; g.fillRect(0, h * 0.5, w, 10); line(g, 0, h * 0.5, w, h * 0.5, 3);
}, [3, 1]);
const ceilTex = tex(512, 512, (g, w, h) => {
  g.fillStyle = '#f1ebdd'; g.fillRect(0, 0, w, h); brush(g, w, h, '#dcd3c0', 90, 8, 0.4); const t = w / 2;
  for (let i = 0; i <= 2; i++) { line(g, i * t, 0, i * t, h, 5); line(g, 0, i * t, w, i * t, 5); }
}, [5, 11]);
const woodTex = tex(512, 512, (g, w, h) => {
  g.fillStyle = '#b98a5e'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { const y = rnd() * h; g.strokeStyle = `rgba(${95 + rnd() * 40},${60 + rnd() * 25},35,${0.12 + rnd() * 0.18})`; g.lineWidth = 1 + rnd() * 3; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rnd() * 14 - 7, w * 0.7, y + rnd() * 14 - 7, w, y + rnd() * 10 - 5); g.stroke(); }
  brush(g, w, h, '#d6a878', 60, 30, 0.12);
}, [1, 1]);
const darkWood = tex(512, 512, (g, w, h) => {
  g.fillStyle = '#6d4630'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) { const y = rnd() * h; g.strokeStyle = `rgba(30,15,8,${0.15 + rnd() * 0.2})`; g.lineWidth = 1 + rnd() * 3; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rnd() * 12 - 6, w * 0.7, y + rnd() * 12 - 6, w, y + rnd() * 8 - 4); g.stroke(); }
  brush(g, w, h, '#8a5d40', 60, 30, 0.12);
}, [1, 1]);
const fabric = c => tex(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); brush(g, w, h, shade(c, 0.07), 160, 5, 0.3); brush(g, w, h, shade(c, -0.07), 140, 5, 0.3); });

function screenTex(kind, seedShift = 0) {
  return tex(512, 320, (g, w, h) => {
    g.fillStyle = '#f7f9fc'; g.fillRect(0, 0, w, h);
    if (kind === 'sheet') {
      g.fillStyle = '#1f7a4d'; g.fillRect(0, 0, w, 34); txt(g, 'LAPORAN Q4 - REKAP.xlsx', 12, 17, 18, '#fff');
      g.fillStyle = '#e8eef0'; g.fillRect(0, 34, w, 24);
      for (let c = 0; c < 6; c++) { const x = c * 85 + 6; txt(g, 'ABCDEF'[c], x + 38, 46, 15, '#546', 'center'); }
      for (let r = 0; r < 12; r++) for (let c = 0; c < 6; c++) {
        const x = c * 85 + 6, y = 62 + r * 21; g.strokeStyle = '#cfd6dc'; g.lineWidth = 1; g.strokeRect(x, y, 85, 21);
        if (c === 0) txt(g, ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][r], x + 6, y + 11, 13, '#333');
        else txt(g, String(((r * 37 + c * 91 + seedShift * 13) % 900) + 100), x + 78, y + 11, 13, '#445', 'right');
      }
      g.fillStyle = 'rgba(31,122,77,0.18)'; g.fillRect(6 + 85 * 3, 62 + 21 * 4, 85, 21);
    } else if (kind === 'chart') {
      g.fillStyle = '#2f4f86'; g.fillRect(0, 0, w, 34); txt(g, 'Dashboard Penjualan', 12, 17, 19, '#fff');
      for (let i = 0; i < 8; i++) { const bh = 40 + ((i * 53 + seedShift * 29) % 150); g.fillStyle = i % 3 ? '#4c8bd9' : '#f0a02e'; g.fillRect(34 + i * 56, 290 - bh, 38, bh); }
      g.strokeStyle = '#d33'; g.lineWidth = 4; g.beginPath(); g.moveTo(34, 230); for (let i = 1; i < 8; i++) g.lineTo(34 + i * 56 + 19, 230 - ((i * 37 + seedShift * 11) % 110)); g.stroke();
    } else {
      g.fillStyle = '#c7442f'; g.fillRect(0, 0, w, 34); txt(g, 'Kotak Masuk (37)', 12, 17, 19, '#fff');
      for (let r = 0; r < 9; r++) { const y = 44 + r * 30; g.fillStyle = r % 2 ? '#f1f4f8' : '#fff'; g.fillRect(0, y, w, 30); g.fillStyle = r < 3 ? '#c7442f' : '#9aa'; g.fillRect(8, y + 10, 10, 10); txt(g, ['Revisi laporan URGENT', 'Rapat besok pagi', 'Fwd: target Q4', 'Slip gaji', 'Undangan', 'Re: laporan', 'Notulen', 'Reminder', 'Info kantor'][r], 30, y + 15, 15, '#223'); }
    }
  });
}
const lemburTex = tex(1024, 1448, (g, w, h) => {      // the form: "SURAT PERINTAH LEMBUR"
  g.fillStyle = '#fbf9f1'; g.fillRect(0, 0, w, h); brush(g, w, h, '#efe9d8', 60, 70, 0.25);
  g.fillStyle = '#2f4f86'; g.fillRect(70, 70, w - 140, 130); txt(g, 'SURAT PERINTAH LEMBUR', w / 2, 135, 66, '#ffffff', 'center');
  txt(g, 'No. 017/HRD/XII/2026', w / 2, 240, 34, '#4a4a4a', 'center');
  const rows = [['Nama', 'Dimas Pratama'], ['Jabatan', 'Staf Administrasi'], ['Hari / Tanggal', 'Kamis, 17 Desember 2026'], ['Jam Lembur', '18.00 - 22.00 WIB'], ['Pekerjaan', 'Penyelesaian Laporan Q4'], ['Upah Lembur', 'Rp ______________']];
  rows.forEach(([a, b], i) => { const y = 330 + i * 78; txt(g, a, 110, y, 40, '#333'); txt(g, ':', 410, y, 40, '#333'); txt(g, b, 440, y, 40, '#1b2b4a'); line(g, 440, y + 34, w - 100, y + 34, 3, '#9a9a9a'); });
  for (let i = 0; i < 4; i++) line(g, 110, 860 + i * 46, i === 3 ? 600 : w - 110, 860 + i * 46, 6, '#c9c4b4');
  txt(g, 'Pemberi Perintah', 270, 1130, 36, '#333', 'center'); txt(g, 'Pekerja', 760, 1130, 36, '#333', 'center');
  line(g, 110, 1290, 440, 1290, 4, '#555'); line(g, 590, 1290, 920, 1290, 4, '#555');
  txt(g, '(                      )', 275, 1330, 34, '#777', 'center'); txt(g, '( Dimas Pratama )', 755, 1330, 34, '#444', 'center');
  g.strokeStyle = 'rgba(200,50,50,0.5)'; g.lineWidth = 8; g.strokeRect(70, 70, w - 140, h - 140);
});
const clockTex = tex(512, 512, (g, w, h) => {
  g.fillStyle = '#f8f5ec'; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill();
  for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, big = i % 5 === 0; const r1 = big ? 205 : 225, r2 = 238; line(g, 256 + Math.sin(a) * r1, 256 - Math.cos(a) * r1, 256 + Math.sin(a) * r2, 256 - Math.cos(a) * r2, big ? 12 : 5); }
  for (let i = 1; i <= 12; i++) { const a = i * Math.PI / 6; txt(g, String(i), 256 + Math.sin(a) * 165, 256 - Math.cos(a) * 165, 48, '#2b211c', 'center'); }
  txt(g, 'KANTOR', 256, 330, 24, '#8a7a64', 'center');
});
const posterTex = tex(512, 768, (g, w, h) => {
  g.fillStyle = '#1f4f8f'; g.fillRect(0, 0, w, h); brush(g, w, h, '#2a63ad', 30, 90, 0.3);
  txt(g, 'TARGET', w / 2, 90, 92, '#ffd84a', 'center'); txt(g, 'Q4 2026', w / 2, 175, 70, '#ffffff', 'center');
  for (let i = 0; i < 5; i++) { const bh = 80 + i * 70; g.fillStyle = i === 4 ? '#ff6a3d' : '#8fc3ff'; g.fillRect(55 + i * 85, 640 - bh, 62, bh); }
  line(g, 40, 650, w - 40, 650, 8, '#fff'); txt(g, 'KERJA KERAS!', w / 2, 715, 46, '#fff', 'center');
  g.strokeStyle = '#ffd84a'; g.lineWidth = 8; g.strokeRect(18, 18, w - 36, h - 36);
});
const boardTex = tex(768, 512, (g, w, h) => {
  g.fillStyle = '#f7f8f4'; g.fillRect(0, 0, w, h); brush(g, w, h, '#e6e8e0', 50, 60, 0.3);
  txt(g, 'TO DO MINGGU INI', 40, 50, 46, '#c0392b');
  ['Laporan Q4 (URGENT)', 'Rapat vendor', 'Revisi anggaran', 'Cek stok'].forEach((s, i) => { g.strokeStyle = '#2b5fb4'; g.lineWidth = 6; g.strokeRect(50, 100 + i * 84, 30, 30); txt(g, s, 100, 116 + i * 84, 40, '#2b5fb4'); });
  g.strokeStyle = '#2a8a4a'; g.lineWidth = 7; g.beginPath(); g.moveTo(54, 240); g.lineTo(66, 258); g.lineTo(84, 214); g.stroke();
  g.strokeStyle = '#c0392b'; g.lineWidth = 8; g.beginPath(); g.ellipse(310, 116, 280, 34, 0, 0, 7); g.stroke();
});
function skyTex(kind) {
  return tex(1024, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    if (kind === 'sunset') { grd.addColorStop(0, '#5a5a9c'); grd.addColorStop(0.45, '#e5798a'); grd.addColorStop(0.75, '#ffa15a'); grd.addColorStop(1, '#ffd08a'); }
    else if (kind === 'dusk') { grd.addColorStop(0, '#1e2a5e'); grd.addColorStop(0.6, '#53467e'); grd.addColorStop(1, '#c0678a'); }
    else { grd.addColorStop(0, '#060a1c'); grd.addColorStop(1, '#1a2347'); }
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    if (kind === 'sunset') { const r = g.createRadialGradient(780, 360, 10, 780, 360, 160); r.addColorStop(0, 'rgba(255,250,220,1)'); r.addColorStop(0.3, 'rgba(255,220,150,0.8)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
    if (kind === 'night') for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`; g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.5, 1 + rnd() * 2, 0, 7); g.fill(); }
    let x = 0;                                                         // skyline with windows
    while (x < w) {
      const bw = 50 + rnd() * 90, bh = 120 + rnd() * 230;
      g.fillStyle = kind === 'sunset' ? shade('#6b4a6e', -0.05) : kind === 'dusk' ? '#2a2347' : '#0b1020'; g.fillRect(x, h - bh, bw, bh);
      if (kind !== 'sunset') for (let wy = h - bh + 14; wy < h - 10; wy += 22) for (let wx = x + 8; wx < x + bw - 10; wx += 18) if (rnd() < (kind === 'night' ? 0.5 : 0.22)) { g.fillStyle = rnd() < 0.8 ? '#ffd97a' : '#aee0ff'; g.fillRect(wx, wy, 8, 11); }
      x += bw + 4 + rnd() * 10;
    }
  });
}

// =====================================================================================
// materials
// =====================================================================================
const M = {
  floor: paint({map: carpetTex, roughness: 1}), wall: paint({map: wallTex, roughness: 0.95}), ceil: paint({map: ceilTex, roughness: 1}),
  wood: paint({map: woodTex, roughness: 0.6}), dark: paint({map: darkWood, roughness: 0.55}), white: paint({color: '#eceae4', roughness: 0.7}),
  grey: paint({color: '#8d939c', roughness: 0.6}), bezel: paint({color: '#22252b', roughness: 0.5}), metal: paint({color: '#b9bec4', metalness: 0.45, roughness: 0.35}),
  glassy: new THREE.MeshStandardMaterial({color: '#bfe4ff', transparent: true, opacity: 0.35, roughness: 0.1}),
  partition: paint({color: '#8fa2b8', roughness: 1}), plantPot: paint({color: '#c8683f', roughness: 0.8}), leaf: paint({color: '#4aa05a', roughness: 0.8}),
  kb: paint({map: tex(256, 96, (g, w, h) => { g.fillStyle = '#2a2d33'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a4f58'; for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) g.fillRect(8 + c * 16, 8 + r * 15, 13, 11); }), roughness: 0.6}),
  folder: paint({color: '#b8322b', roughness: 0.6}), paper: paint({map: lemburTex, roughness: 0.85}), paperPlain: paint({color: '#fbf9f1', roughness: 0.9}),
  pen: paint({color: '#2b5fb4', roughness: 0.4}), clock: paint({map: clockTex, roughness: 0.6}), poster: paint({map: posterTex}), board: paint({map: boardTex, roughness: 0.4}),
  chairBlack: paint({color: '#2b2e35', roughness: 0.8}), leather: paint({color: '#4a2b22', roughness: 0.5}),
  galon: new THREE.MeshStandardMaterial({color: '#5aa7e8', transparent: true, opacity: 0.6, roughness: 0.2}),
  book: [ '#c0392b', '#2f6db5', '#d4a62a', '#3d8a5a', '#7c4a9a', '#e07a2e', '#2b3a55' ].map(c => paint({color: c, roughness: 0.7})),
};
// screens glow by themselves (not lit): kept in one list so they can go dark at night
const screenMats = [];
const screen = (kind, shift) => { const m = new THREE.MeshBasicMaterial({map: screenTex(kind, shift), toneMapped: false}); m.color.setScalar(0.92); screenMats.push(m); return m; };
const SC = {sheet: screen('sheet', 0), chart: screen('chart', 2), mail: screen('mail', 4), sheet2: screen('sheet', 5), chart2: screen('chart', 7)};

// =====================================================================================
// the room
// =====================================================================================
add(new THREE.PlaneGeometry(X1 - X0, ZL), M.floor, [0, 0, ZC], [-Math.PI / 2, 0, 0], false);
add(new THREE.PlaneGeometry(X1 - X0, ZL), M.ceil, [0, CH, ZC], [Math.PI / 2, 0, 0], false);
add(new THREE.PlaneGeometry(X1 - X0, CH), M.wall, [0, CH / 2, Z0], [0, 0, 0], false);
add(new THREE.PlaneGeometry(X1 - X0, CH), M.wall, [0, CH / 2, Z1], [0, Math.PI, 0], false);
add(new THREE.PlaneGeometry(ZL, CH), M.wall, [X0, CH / 2, ZC], [0, Math.PI / 2, 0], false);

// right wall with real window openings: the sun comes in only through them
const WIN = [-7.2, -4.9, -2.6, -0.3, 2.0], WW = 1.6, WB = 0.95, WT = 2.55;
const wallMat = paint({color: '#eadfca', roughness: 0.95});
box(0.2, WB, ZL, wallMat, [X1 + 0.1, WB / 2, ZC], 0.005); box(0.2, CH - WT, ZL, wallMat, [X1 + 0.1, (WT + CH) / 2, ZC], 0.005);
{
  let z = Z0;
  for (const zc of [...WIN, Z1 + WW / 2 + 0.01]) {
    const a = zc - WW / 2; if (a > z) box(0.2, WT - WB, a - z, wallMat, [X1 + 0.1, (WB + WT) / 2, (z + a) / 2], 0.005);
    z = zc + WW / 2;
  }
}
add(new THREE.PlaneGeometry(ZL, CH), M.wall, [X1 + 0.0, CH / 2, ZC], [0, -Math.PI / 2, 0], false);   // inside face of the wall above/below windows: drawn but windows cut by sky planes
const sky = {sunset: skyTex('sunset'), dusk: skyTex('dusk'), night: skyTex('night')};
const skyMat = {};
for (const k of ['night', 'dusk', 'sunset']) {
  skyMat[k] = new THREE.MeshBasicMaterial({map: sky[k], toneMapped: false, transparent: k !== 'night', depthWrite: k === 'night', fog: false});
}
const frameMat = paint({color: '#cfd3d8', roughness: 0.5});
WIN.forEach((zc, i) => {
  // the three sky layers sit in the opening; sunset on top fades into dusk, then night
  [['night', 0.185], ['dusk', 0.19], ['sunset', 0.195]].forEach(([k, dx]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(WW, WT - WB), skyMat[k]); m.position.set(X1 + dx - 0.0, (WB + WT) / 2, zc); m.rotation.y = -Math.PI / 2; m.renderOrder = k === 'night' ? 0 : k === 'dusk' ? 1 : 2; scene.add(m);
  });
  box(0.07, 0.06, WW + 0.1, frameMat, [X1 - 0.01, WB, zc], 0.005); box(0.07, 0.06, WW + 0.1, frameMat, [X1 - 0.01, WT, zc], 0.005);
  box(0.07, WT - WB, 0.06, frameMat, [X1 - 0.01, (WB + WT) / 2, zc - WW / 2], 0.005); box(0.07, WT - WB, 0.06, frameMat, [X1 - 0.01, (WB + WT) / 2, zc + WW / 2], 0.005);
  box(0.05, WT - WB, 0.045, frameMat, [X1 - 0.01, (WB + WT) / 2, zc], 0.005); box(0.05, 0.045, WW, frameMat, [X1 - 0.01, 1.75, zc], 0.005);
  box(0.26, 0.04, WW + 0.14, M.white, [X1 - 0.11, WB + 0.02, zc], 0.01);                                   // sill
  if (i >= 2) for (let s = 0; s < 21; s++) {                                                          // venetian blinds, half open: they cast stripes
    const m = box(0.11, 0.014, WW - 0.06, paint({color: '#e9e1d0', roughness: 0.6}), [X1 - 0.14, WT - 0.05 - s * 0.075, zc], 0.004, [0, 0, 0.6]);
  }
});

// ceiling: LED panels in four rows (they go out one row at a time at the end), vents, smoke detectors
const ROWS = [1.0, -1.5, -4.0, -6.5];
const rowMat = ROWS.map(() => { const m = new THREE.MeshBasicMaterial({color: '#fff6e4', toneMapped: false}); return m; });
ROWS.forEach((z, i) => { for (const x of [-0.95, 0.95]) { box(0.62, 0.04, 1.25, M.white, [x, CH - 0.02, z], 0.01); add(new THREE.PlaneGeometry(0.54, 1.17), rowMat[i], [x, CH - 0.045, z], [Math.PI / 2, 0, 0], false); } });
for (const z of [-0.2, -3.0, -5.6, -8.0]) { box(0.5, 0.025, 0.22, M.grey, [-2.1, CH - 0.012, z], 0.005); for (let v = 0; v < 6; v++) box(0.46, 0.006, 0.012, M.white, [-2.1, CH - 0.03, z - 0.08 + v * 0.032], 0.002); }
for (const [x, z] of [[0, -2.7], [0, -7.2], [2.0, 0.5]]) cyl(0.05, 0.05, 0.03, M.white, [x, CH - 0.015, z], [0, 0, 0], 20, false);
// exit door on the front wall
const doorGlass = new THREE.MeshBasicMaterial({color: '#7fa7c9', toneMapped: false}); doorGlass.color.multiplyScalar(0.8);
box(1.5, 2.3, 0.1, M.metal, [0, 1.15, Z1 - 0.04], 0.01); add(new THREE.PlaneGeometry(0.62, 2.0), doorGlass, [-0.38, 1.15, Z1 - 0.1], [0, Math.PI, 0], false); add(new THREE.PlaneGeometry(0.62, 2.0), doorGlass, [0.38, 1.15, Z1 - 0.1], [0, Math.PI, 0], false);
for (const x of [-0.12, 0.12]) box(0.025, 0.55, 0.04, M.metal, [x, 1.0, Z1 - 0.14], 0.01);
const exitMat = new THREE.MeshBasicMaterial({color: '#37e07a', toneMapped: false});
box(0.5, 0.16, 0.05, M.bezel, [0, 2.55, Z1 - 0.07], 0.01); add(new THREE.PlaneGeometry(0.44, 0.1), exitMat, [0, 2.55, Z1 - 0.1], [0, Math.PI, 0], false);
box(0.1, 0.16, 0.03, M.bezel, [0.95, 1.1, Z1 - 0.06], 0.01);   // card reader
add(new THREE.PlaneGeometry(0.05, 0.03), new THREE.MeshBasicMaterial({color: '#ff4040', toneMapped: false}), [0.95, 1.16, Z1 - 0.08], [0, Math.PI, 0], false);

// left wall: clock, whiteboard, poster, cabinets, water dispenser
const clockG = group(X0 + 0.05, 2.3, -2.0, Math.PI / 2);
part(clockG, new THREE.CylinderGeometry(0.23, 0.23, 0.05, 40), M.bezel, [0, 0, 0], [Math.PI / 2, 0, 0]);
part(clockG, new THREE.CircleGeometry(0.205, 40), M.clock, [0, 0, 0.0265], [0, 0, 0], false);
const hands = {};
for (const [k, len, wd, c] of [['h', 0.11, 0.02, '#2b211c'], ['m', 0.16, 0.014, '#2b211c'], ['s', 0.18, 0.006, '#d33']]) {
  const pivot = new THREE.Group(); pivot.position.z = 0.03 + (k === 's' ? 0.004 : k === 'm' ? 0.002 : 0); clockG.add(pivot);
  const m = new THREE.Mesh(new THREE.BoxGeometry(wd, len, 0.006), new THREE.MeshStandardMaterial({color: c})); m.position.y = len / 2 - (k === 's' ? 0.03 : 0); pivot.add(m); hands[k] = pivot;
}
hands.h.rotation.z = -Math.PI;                       // 18:00: the hour hand points down, the minute hand up
box(0.05, 1.3, 2.4, M.white, [X0 + 0.025, 1.55, -5.4], 0.01);                                                          // whiteboard frame
add(new THREE.PlaneGeometry(2.3, 1.2), M.board, [X0 + 0.055, 1.55, -5.4], [0, Math.PI / 2, 0], false);
box(0.08, 0.04, 2.3, M.metal, [X0 + 0.07, 0.93, -5.4], 0.005);
add(new THREE.PlaneGeometry(0.7, 1.05), M.poster, [X0 + 0.04, 1.65, -0.6], [0, Math.PI / 2, 0], false);
for (const z of [-7.5, -8.1]) box(0.5, 1.8, 0.55, M.grey, [X0 + 0.28, 0.9, z], 0.01);
for (let r = 0; r < 4; r++) for (const z of [-7.5, -8.1]) { box(0.02, 0.3, 0.45, M.white, [X0 + 0.55, 0.28 + r * 0.42, z], 0.004); box(0.02, 0.02, 0.15, M.metal, [X0 + 0.57, 0.4 + r * 0.42, z], 0.004); }
{ // water dispenser with a blue galon
  const x = X0 + 0.4, z = -3.4;
  box(0.36, 0.95, 0.36, M.white, [x, 0.475, z], 0.015); box(0.34, 0.1, 0.34, M.grey, [x, 0.72, z], 0.01);
  for (const [dy, c] of [[0.8, '#d33'], [0.74, '#2b6fd0']]) box(0.06, 0.035, 0.05, paint({color: c}), [x + 0.14, dy, z - 0.08], 0.008);
  cyl(0.16, 0.16, 0.5, M.galon, [x, 1.2, z], [0, 0, 0], 28); cyl(0.07, 0.15, 0.12, M.galon, [x, 1.51, z], [0, 0, 0], 28);
}
for (let i = 0; i < 3; i++) { box(0.06, 0.4, 0.5, paint({color: ['#e9e4d6', '#d0c4aa', '#e9e4d6'][i]}), [X0 + 0.55, 2.1 - 0.001 * i, -2.8 - 0.5 * i], 0.006); }   // wall shelf binders

// the back area: Pak Bos's corner with a bookshelf
box(2.6, 2.4, 0.4, M.dark, [0.3, 1.2, Z0 + 0.2], 0.01);
for (let s = 0; s < 5; s++) { box(2.5, 0.03, 0.36, M.wood, [0.3, 0.35 + s * 0.45, Z0 + 0.22], 0.004); let x = -0.9; while (x < 1.45) { const bw = 0.04 + rnd() * 0.05, bh = 0.25 + rnd() * 0.12; box(bw, bh, 0.24, M.book[(rnd() * M.book.length) | 0], [x + bw / 2, 0.37 + s * 0.45 + bh / 2, Z0 + 0.25], 0.004, [0, 0, (rnd() - 0.5) * 0.05]); x += bw + 0.005; } }
add(new THREE.PlaneGeometry(0.5, 0.35), paint({color: '#e9d9a8'}), [1.95, 1.6, Z0 + 0.01], [0, 0, 0], false);
cyl(0.18, 0.15, 0.3, M.plantPot, [-1.4, 0.15, Z0 + 0.35]);
for (let i = 0; i < 9; i++) { const a = i * 0.7, lf = add(new THREE.SphereGeometry(0.12, 12, 8), M.leaf, [-1.4 + Math.cos(a) * 0.12, 0.55 + (i % 3) * 0.17, Z0 + 0.35 + Math.sin(a) * 0.12], [0.5, a, 0.9]); lf.scale.set(0.35, 1.3, 0.12); }

// =====================================================================================
// furniture
// =====================================================================================
function desk(x, z, {w = 1.5, d = 0.8, h = 0.72, top = M.wood, side = M.white, partitions = true} = {}) {
  box(w, 0.04, d, top, [x, h, z], 0.008);
  for (const s of [-1, 1]) box(0.04, h - 0.04, d - 0.04, side, [x + s * (w / 2 - 0.03), (h - 0.04) / 2, z], 0.008);
  box(w - 0.1, h * 0.5, 0.03, side, [x, h * 0.72, z + d / 2 - 0.05], 0.005);
  box(0.4, 0.5, d - 0.12, side, [x + w / 2 - 0.26, 0.4, z], 0.008);
  for (const dy of [0.5, 0.33, 0.16]) { box(0.36, 0.005, 0.01, M.grey, [x + w / 2 - 0.26, dy, z + d / 2 - 0.05], 0.002); box(0.1, 0.016, 0.02, M.metal, [x + w / 2 - 0.26, dy + 0.075, z + d / 2 - 0.04], 0.004); }
  if (partitions) { box(0.05, 0.42, d * 0.9, M.partition, [x - w / 2 + 0.01, h + 0.21, z - 0.02], 0.01); }
}
function chair(x, z, c = '#2b2e35', ry = 0) {
  const g = group(x, 0, z, ry), m = paint({map: fabric(c), roughness: 0.9});
  part(g, rbox(0.5, 0.07, 0.48, 0.03), m, [0, 0.47, 0]); part(g, rbox(0.46, 0.6, 0.08, 0.03), m, [0, 0.82, -0.22], [-0.08, 0, 0]);
  part(g, new THREE.CylinderGeometry(0.03, 0.03, 0.35, 12), M.metal, [0, 0.27, 0]);
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; part(g, rbox(0.34, 0.03, 0.04, 0.008), M.bezel, [Math.cos(a) * 0.17, 0.09, Math.sin(a) * 0.17], [0, -a, 0]); part(g, new THREE.SphereGeometry(0.028, 10, 8), M.bezel, [Math.cos(a) * 0.33, 0.04, Math.sin(a) * 0.33]); }
  for (const s of [-1, 1]) part(g, rbox(0.04, 0.03, 0.3, 0.008), M.bezel, [s * 0.27, 0.62, 0.02]);
  return g;
}
function monitor(x, z, ry, mat, h = 0.72, w = 0.56, hh = 0.34) {
  const g = group(x, h, z, ry);
  part(g, rbox(w, hh, 0.035, 0.008), M.bezel, [0, 0.2 + hh / 2, 0]);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, hh - 0.04), mat); scr.position.set(0, 0.2 + hh / 2, 0.019); g.add(scr);
  part(g, new THREE.CylinderGeometry(0.012, 0.015, 0.2, 12), M.bezel, [0, 0.1, -0.03]); part(g, rbox(0.22, 0.012, 0.16, 0.004), M.bezel, [0, 0.008, 0]);
  return g;
}
const mugs = [];
function mug(x, y, z, c = '#f3efe4', steam = true) {
  const g = group(x, y, z); part(g, new THREE.CylinderGeometry(0.04, 0.036, 0.09, 20), paint({color: c, roughness: 0.4}), [0, 0.045, 0]);
  part(g, new THREE.TorusGeometry(0.026, 0.007, 8, 16, Math.PI), paint({color: c}), [0.043, 0.045, 0], [0, 0, -Math.PI / 2]);
  part(g, new THREE.CylinderGeometry(0.034, 0.034, 0.004, 16), paint({color: '#4a2b18'}), [0, 0.085, 0], [0, 0, 0], false);
  mugs.push({g, y}); return g;
}
function plant(x, y, z, s = 1) {
  cyl(0.06 * s, 0.045 * s, 0.1 * s, M.plantPot, [x, y + 0.05 * s, z]);
  for (let i = 0; i < 7; i++) { const a = i * 0.9, lf = add(new THREE.SphereGeometry(0.06 * s, 10, 8), M.leaf, [x + Math.cos(a) * 0.04 * s, y + (0.14 + (i % 3) * 0.05) * s, z + Math.sin(a) * 0.04 * s], [0.4, a, 0.8]); lf.scale.set(0.3, 1.3, 0.12); }
}
function stationery(x, y, z) {
  cyl(0.035, 0.032, 0.09, paint({color: '#2d4a7a'}), [x, y + 0.045, z]); for (let i = 0; i < 3; i++) cyl(0.004, 0.004, 0.16, paint({color: ['#d33', '#2b5fb4', '#222'][i]}), [x + (i - 1) * 0.01, y + 0.14, z + (i - 1) * 0.008], [0.12 * (i - 1), 0, 0.1 * (i - 1)], 8);
  for (let i = 0; i < 3; i++) box(0.07, 0.07, 0.003, paint({color: ['#ffe566', '#ff9ec5', '#9fe0a5'][i]}), [x + 0.12 + i * 0.075, y + 0.0015 + 0.0005, z + 0.02], 0.0005, [-Math.PI / 2, 0, 0.2 * i]);
}
function papers(x, y, z, n = 5) { for (let i = 0; i < n; i++) box(0.21, 0.004, 0.3, M.paperPlain, [x + (rnd() - 0.5) * 0.02, y + 0.002 + i * 0.004, z + (rnd() - 0.5) * 0.02], 0.0005, [0, (rnd() - 0.5) * 0.2, 0]); }
function phone(x, y, z, ry = 0) { box(0.16, 0.05, 0.2, M.bezel, [x, y + 0.025, z], 0.01, [0, ry, 0]); box(0.05, 0.03, 0.1, M.grey, [x - 0.1, y + 0.03, z], 0.01, [0, ry, 0]); }

// Dimas's desk (the hero desk)
const DK = {x: 0, z: -2.6}; const DESK_Y = 0.74;
desk(DK.x, DK.z); chair(0, -3.28, '#33415c');
monitor(-0.5, -2.72, 0.5, SC.sheet); box(0.42, 0.018, 0.14, M.kb, [0.02, 0.749, -2.42], 0.004); box(0.06, 0.025, 0.1, M.bezel, [0.66, 0.752, -2.42], 0.012);
const dimasMug = mug(0.55, 0.74, -2.82, '#e9462f'); stationery(0.45, 0.74, -2.95); phone(-0.25, 0.74, -2.9, 0.4); plant(-0.62, 0.74, -2.95, 1.0); papers(-0.3, 0.74, -2.35, 4);
// the lamp on Dimas's desk is off in the day
// coworkers' desks
const DESKS = {rani: [-1.25, -4.5], budi: [1.25, -4.1], wulan: [-1.25, -6.4]};
desk(...DESKS.rani); chair(-1.25, -5.15, '#7a3b52'); monitor(-1.62, -4.55, 0.6, SC.chart); box(0.42, 0.018, 0.14, M.kb, [-1.2, 0.749, -4.35], 0.004); mug(-0.85, 0.74, -4.72, '#7ed1c3'); papers(-1.0, 0.74, -4.8, 3);
desk(...DESKS.budi); chair(1.25, -4.75, '#2f5b49'); monitor(0.88, -4.15, 0.45, SC.mail); box(0.42, 0.018, 0.14, M.kb, [1.3, 0.749, -3.95], 0.004); mug(1.65, 0.74, -4.35, '#f0c24a'); stationery(1.0, 0.74, -4.4);
desk(...DESKS.wulan); chair(-1.25, -7.05, '#5b4f8c'); monitor(-1.62, -6.45, 0.6, SC.sheet2); box(0.42, 0.018, 0.14, M.kb, [-1.2, 0.749, -6.25], 0.004); plant(-0.85, 0.74, -6.7, 0.9);
// filler desks near the door and across the aisle (seen when the camera turns round)
for (const [x, z] of [[-1.25, 0.9], [1.25, 1.3], [-1.25, 2.6], [1.25, 3.0]]) { desk(x, z, {partitions: false}); chair(x, z - 0.7, '#3c3f4a', Math.PI); monitor(x + 0.3, z + 0.1, Math.PI - 0.5 + (x > 0 ? 0.3 : -0.3), SC.chart2); }
// Pak Bos's executive desk, lamp, big monitor, leather chair
box(2.0, 0.05, 0.95, M.dark, [0.3, 0.76, -7.9], 0.012); for (const s of [-1, 1]) box(0.5, 0.72, 0.9, M.dark, [0.3 + s * 0.72, 0.36, -7.9], 0.01); box(1.3, 0.5, 0.03, M.dark, [0.3, 0.55, -7.5], 0.005);
chair(0.1, -8.6, '#4a2b22'); box(0.55, 0.5, 0.1, M.leather, [0.1, 1.12, -8.85], 0.04);
const bosMon = monitor(0.8, -8.05, 0.3, SC.sheet2, 0.785, 0.7, 0.42);
papers(0.9, 0.785, -7.7, 6); stationery(0.2, 0.785, -8.2); mug(-0.45, 0.785, -8.15, '#2b3a55');
for (let i = 0; i < 4; i++) box(0.3, 0.05, 0.38, M.folder, [-0.2, 0.81 + i * 0.05, -7.75], 0.006, [0, 0.1 * i, 0]);  // a pile of folders
const lampG = group(-0.62, 0.785, -7.75, 0.2);
part(lampG, new THREE.CylinderGeometry(0.08, 0.09, 0.03, 20), M.bezel, [0, 0.015, 0]);
part(lampG, new THREE.CylinderGeometry(0.008, 0.008, 0.38, 8), M.metal, [0.0, 0.2, 0], [0, 0, 0.25]);
part(lampG, new THREE.CylinderGeometry(0.008, 0.008, 0.34, 8), M.metal, [0.1, 0.46, 0], [0, 0, -0.9]);
part(lampG, new THREE.ConeGeometry(0.11, 0.16, 24, 1, true), paint({color: '#2e7a56', side: THREE.DoubleSide}), [0.26, 0.55, 0], [0, 0, -2.1]);
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({color: '#fff1c8', toneMapped: false})); bulb.position.set(0.24, 0.5, 0); lampG.add(bulb);
// rug for Pak Bos
add(new THREE.PlaneGeometry(2.6, 1.8), paint({color: '#7a2e35', roughness: 1}), [0.3, 0.006, -7.6], [-Math.PI / 2, 0, 0], false);

// props that move
const folderG = group(-0.25, 0.765, -2.38, 0.15);     // the red report folder Pak Bos slams down
part(folderG, rbox(0.25, 0.05, 0.33, 0.006), M.folder, [0, 0.025, 0]); part(folderG, rbox(0.23, 0.01, 0.31, 0.003), M.paperPlain, [0.01, 0.054, 0]);
{ const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.06), new THREE.MeshBasicMaterial({map: tex(256, 100, (g, w, h) => { g.fillStyle = '#f7f1e2'; g.fillRect(0, 0, w, h); txt(g, 'LAPORAN', w / 2, 36, 50, '#2b211c', 'center'); txt(g, 'Q4 - URGENT', w / 2, 76, 30, '#c0392b', 'center'); })})); lab.rotation.x = -Math.PI / 2; lab.position.set(-0.02, 0.0565, 0.03); folderG.add(lab); }
const paperMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.297), M.paper); paperMesh.rotation.x = -Math.PI / 2; paperMesh.receiveShadow = true; paperMesh.castShadow = true; scene.add(paperMesh);
const PAPER = [0.40, 0.7425, -2.50];
const markMat = new THREE.MeshBasicMaterial({color: '#ffe23d', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false});
const marker = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.016), markMat); marker.rotation.x = -Math.PI / 2; scene.add(marker);
const penG = group(0, 0, 0);
part(penG, new THREE.CylinderGeometry(0.0055, 0.0055, 0.14, 12), M.pen, [0, 0.07, 0]); part(penG, new THREE.ConeGeometry(0.0055, 0.018, 12), paint({color: '#cfd3d8', metalness: 0.6}), [0, -0.009, 0], [Math.PI, 0, 0]);
part(penG, new THREE.BoxGeometry(0.003, 0.05, 0.003), M.metal, [0.006, 0.11, 0]);
const me = L.hands('#d6a47a');
const qMat = new THREE.MeshBasicMaterial({map: tex(256, 256, (g, w, h) => { g.font = `900 220px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 26; g.lineJoin = 'round'; g.strokeStyle = '#2b211c'; g.strokeText('?', 128, 138); g.fillStyle = '#ffd84a'; g.fillText('?', 128, 138); }), transparent: true, toneMapped: false, depthWrite: false});
const qMark = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), qMat); qMark.layers.set(L.AIR); scene.add(qMark);

// dust in the sunbeams, steam over the mugs, light shafts
const dust1 = L.dust(90, [-2.4, 0.4, -7.5], [2.6, 2.6, 2.0], '#ffe3b0', 0.028, 0.55);
const steam = L.dust(18, [-0.03, 0, -0.03], [0.03, 0.4, 0.03], '#ffffff', 0.05, 0.32);
const beams = [];
for (const zc of [-4.9, -2.6, -0.3]) for (const y of [1.2, 1.8, 2.4]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.5), new THREE.MeshBasicMaterial({map: tex(256, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,225,170,0.9)'); gr.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = v; g.fillRect(0, 0, w, h); }), transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false}));
  m.layers.set(L.AIR); m.position.set(1.3, y - 0.7, zc - 0.5); m.rotation.set(0, 0, 0); m.rotation.order = 'YXZ';
  m.rotation.y = -0.28; m.rotation.z = -0.36; m.position.set(X1 - 3.0, y - 1.0, zc - 0.35); scene.add(m); beams.push(m);
}

// =====================================================================================
// light
// =====================================================================================
const hemi = new THREE.HemisphereLight('#ffe6c4', '#6d5f55', 0.85); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffcb8c', 2.0); sun.position.set(9, 3.3, -0.6); sun.target.position.set(0, 0, -3); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, {left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40}); sun.shadow.bias = -0.0008; sun.shadow.radius = 3; scene.add(sun, sun.target);
const moon = new THREE.DirectionalLight('#7f9cff', 0.0); moon.position.set(8, 6, -2); moon.target.position.set(0, 0, -3); scene.add(moon, moon.target);
const rowLight = ROWS.map(z => { const p = new THREE.PointLight('#fff1da', 1.3, 6.5, 1.8); p.position.set(0, 2.75, z); scene.add(p); return p; });
const lampLight = new THREE.PointLight('#ffd49a', 0.5, 4.0, 1.7); lampLight.position.set(-0.3, 1.2, -7.7); scene.add(lampLight);
const screenGlow = new THREE.PointLight('#9fc8ff', 0.0, 2.6, 1.8); screenGlow.position.set(0.6, 1.1, -7.5); scene.add(screenGlow);
const doorGlow = new THREE.PointLight('#44ff99', 0.0, 3.0, 1.8); doorGlow.position.set(0, 2.3, Z1 - 0.6); scene.add(doorGlow);

// =====================================================================================
// people
// =====================================================================================
function newPerson(looks, h = 1.72, glow = 0.28) {
  const p = L.person(looks, [0, 0, 0], h, glow); p.userData.half = p.position.y; p.userData.shadow = scene.children[scene.children.length - 1]; return p;
}
const LOOK = {
  dimas: {seed: 4, hair: '#1b1512', skin: '#d6a47a', shadeRGB: [150, 92, 60], midRGB: [226, 176, 136], top: '#a9cdec', topShade: '#7fa8d0', apron: null, buttons: true, collar: '#ffffff', lanyard: '#d4382c', zip: false, hat: false, face: 'smirk', holding: 'none'},
  bos: {seed: 3, hair: '#8c8884', skin: '#cf9a6e', shadeRGB: [140, 86, 56], midRGB: [218, 168, 126], top: '#efe8d8', topShade: '#cbbfa8', apron: null, buttons: false, collar: '#ffffff', tie: '#8e1f2a', stache: '#4a4440', glasses: '#2b211c', hat: false, face: 'angry', holding: 'folder'},
  rani: {seed: 6, hijab: '#d86a95', skin: '#dcaa84', shadeRGB: [150, 92, 60], midRGB: [228, 180, 142], top: '#f2efe8', topShade: '#d5cfc3', apron: null, buttons: false, collar: false, lanyard: '#2f6db5', hat: false, face: 'down', holding: 'none'},
  budi: {seed: 8, hair: '#14100e', skin: '#c99266', shadeRGB: [140, 84, 54], midRGB: [216, 164, 124], top: '#5f9a6a', topShade: '#487a52', apron: null, buttons: false, zip: true, glasses: '#2b211c', hat: false, face: 'down', holding: 'none'},
  wulan: {seed: 9, hijab: '#6b5bb0', skin: '#dbab86', shadeRGB: [150, 92, 60], midRGB: [228, 182, 144], top: '#e8c75a', topShade: '#c9a63c', apron: null, buttons: false, collar: false, hat: false, face: 'down', holding: 'none', blush: 0.18},
};
const dimas = newPerson(LOOK.dimas, 1.70), bos = newPerson(LOOK.bos, 1.80), rani = newPerson(LOOK.rani, 1.62), budi = newPerson(LOOK.budi, 1.72), wulan = newPerson(LOOK.wulan, 1.60);
const ALL = [dimas, bos, rani, budi, wulan];
const SEAT = {dimas: [0.02, -0.12, -3.2], rani: [-1.25, -0.12, -5.1], budi: [1.25, -0.12, -4.7], wulan: [-1.25, -0.12, -7.0], bos: [0.1, -0.12, -8.55]};
const KB = {dimas: [0.02, 0.775, -2.42], rani: [-1.2, 0.775, -4.35], budi: [1.3, 0.775, -3.95], wulan: [-1.2, 0.775, -6.25], bos: [0.55, 0.805, -7.6]};

function put(p, pos, pose = {}) {
  p.position.set(pos[0], p.userData.half + pos[1], pos[2]); p.userData.shadow.position.set(pos[0], pos[1] + 0.005, pos[2] + 0.02);
  p.userData.shadow.visible = pos[1] > -0.05; L.face(p); L.act(p, pose);
}
const blinkAt = (t, off, every = 3.4) => ((t + off) % every) < 0.09;
function typing(name, t, off = 0, extra = {}) {
  const k = KB[name], a = Math.sin(t * 13 + off) * 0.018, b = Math.sin(t * 11 + off + 1.7) * 0.018;
  return {reach: [k[0] + 0.1 + a, k[1], k[2] + 0.02 + b], reachL: [k[0] - 0.1 + b, k[1], k[2] + 0.02 + a], bob: 85, lean: 2, tilt: 2 * Math.sin(t * 0.9 + off), blink: blinkAt(t, off), face: 'down', ...extra};
}
const sit = {dimas: (t, o = {}) => ({bob: 85, ...o}), };
// everyone's default state: seated and working; shots override what they need
function crowd(t, over = {}) {
  const S = {};
  S.dimas = [SEAT.dimas, typing('dimas', t, 0.3)]; S.rani = [SEAT.rani, typing('rani', t, 1.1)]; S.budi = [SEAT.budi, typing('budi', t, 2.2)]; S.wulan = [SEAT.wulan, typing('wulan', t, 3.0)];
  S.bos = [[0.1, 0, -8.4], {holding: 'folder', face: 'angry'}];
  for (const [k, v] of Object.entries(over)) S[k] = v;
  const people = {dimas, bos, rani, budi, wulan};
  for (const [k, [pos, pose]] of Object.entries(S)) put(people[k], pos, pose);
}

// =====================================================================================
// time-driven world: light, props, idle motion
// =====================================================================================
const OFF = [33.65, 32.15, 31.05, 33.05];    // when each ceiling row goes out (near row first listed)
const OFFS = [33.7, 33.0, 32.0, 30.9];
const rowLevel = (i, t) => { const o = OFFS[i]; if (t < o) return 1; const d = t - o; return d < 0.07 ? 0.3 : d < 0.12 ? 1 : d < 0.2 ? 0.15 : 0; };
function world(T) {
  const t = T >= 41 ? 1.2 : T;      // the last shot is the first one again: same light
  const sunK = 1 - 0.45 * ramp(t, 12, 24) - 0.55 * ramp(t, 24, 33.2);
  sun.intensity = 2.1 * sunK; sun.color.set(mixHex(mixHex('#ffcb8c', '#ff8a4a', ramp(t, 6, 26)), '#8a6fb0', ramp(t, 26, 33)));
  const night = ramp(t, 29, 35);
  hemi.intensity = lerp(0.9, 0.28, ramp(t, 14, 34)); hemi.color.set(mixHex('#ffe6c4', '#7f93d8', ramp(t, 16, 34))); hemi.groundColor.set(mixHex('#6d5f55', '#2a2f4a', ramp(t, 16, 34)));
  moon.intensity = 0.6 * night;
  skyMat.sunset.opacity = 1 - ramp(t, 15, 27); skyMat.dusk.opacity = ramp(t, 13, 24) * (1 - ramp(t, 29, 35));
  const sc = scene.fog.color; sc.set(mixHex(mixHex('#eccaa0', '#d7a6a0', ramp(t, 10, 26)), '#1a2240', ramp(t, 27, 35))); scene.fog.density = lerp(0.013, 0.02, night);
  L.renderer.toneMappingExposure = lerp(1.0, 1.3, night);
  ROWS.forEach((z, i) => { const lv = rowLevel(i, t); rowMat[i].color.setScalar(1.25 * lv + 0.04); rowLight[i].intensity = 1.3 * lv * (1 - 0.35 * ramp(t, 0, 12) * 0); });
  const lampOn = t > 33.0 ? 1 : 0.35; lampLight.intensity = 0.55 + 1.5 * ramp(t, 32.5, 33.8); bulb.material.color.setScalar(1.15);
  screenGlow.intensity = 0.2 + 0.9 * ramp(t, 33, 36); doorGlow.intensity = 0.2 + 0.9 * ramp(t, 34, 39);
  const scr = 0.92 * (1 - 0.0) ; screenMats.forEach((m, i) => m.color.setScalar(i === 4 ? scr : scr * (1 - 0.9 * ramp(t, 28 + i * 0.7, 29.2 + i * 0.7))));
  SC.sheet2.color.setScalar(t > 33 ? 0.85 : 0.92 * (1 - 0.9 * ramp(t, 29, 29.8)));      // Pak Bos's monitor stays on
  exitMat.color.setScalar(1.1);
  beams.forEach((m, i) => { m.material.opacity = 0.075 * sunK * (0.8 + 0.2 * Math.sin(t * 0.7 + i)); });
  ALL.forEach(p => { p.userData.lit.emissiveIntensity = lerp(0.3, 0.55, night); });
  dust1.position.set(Math.sin(t * 0.21) * 0.08, Math.sin(t * 0.17) * 0.06, 0); dust1.rotation.y = t * 0.012;
  dust1.material.opacity = 0.6 * (0.35 + 0.65 * sunK) * (1 - 0.5 * night);
  // clock: the second hand ticks
  hands.s.rotation.z = -Math.floor(t) * Math.PI / 30 - ((t % 1) < 0.1 ? Math.sin((t % 1) * 31.4) * 0.05 : 0); hands.m.rotation.z = -0.0;
  // mugs and steam
  const slam = t >= 11.05 ? Math.exp(-(t - 11.05) * 7) * Math.abs(Math.sin((t - 11.05) * 22)) : 0;
  dimasMug.position.y = 0.74 + 0.03 * slam; mugs.forEach(m => { if (m.g !== dimasMug) m.g.position.y = m.y + 0.0; });
  // props with a schedule
  const slide = out3(at(t, 16.45, 17.1)), pz = lerp(PAPER[2] - 0.36, PAPER[2], slide);
  paperMesh.visible = (t < 2.3) || (t >= 15.9);
  paperMesh.position.set(PAPER[0] + (t >= 15.9 ? 0.02 * Math.sin(slide * 3) : 0), PAPER[1], t < 15.9 ? PAPER[2] : pz); paperMesh.rotation.z = t >= 15.9 && t < 17.3 ? 0.12 * (1 - slide) : 0;
  folderG.visible = t >= 11.05; folderG.position.y = 0.765 + (t >= 11.05 ? 0.04 * Math.exp(-(t - 11.05) * 12) * Math.abs(Math.sin((t - 11.05) * 30)) : 0);
  // the highlight under "Upah Lembur ... wajib dibayar"
  const mk = out3(at(t, 23.9, 25.1)), rowW = 0.164, rowX = PAPER[0] + (440 / 1024 - 0.5) * 0.21 + 0.004;
  marker.visible = t > 23.8; marker.scale.x = Math.max(0.0001, rowW * mk); marker.position.set(rowX + rowW * mk / 2, PAPER[1] + 0.0012, PAPER[2] - (0.5 - 756 / 1448) * 0.297 * -1 - 0.0 );
  // steam
  steam.position.set(0.55, 0.84 + ((t * 0.12) % 0.3) * 0, -2.82); steam.material.opacity = 0.3 * (1 - night);
}

// =====================================================================================
// the street: a second place (cut at 38.9 s), built far away from the office
// =====================================================================================
const SZ = 60;
const streetLight = new THREE.PointLight('#ffc77a', 0, 10, 1.5); streetLight.position.set(-0.9, 3.4, SZ - 1.6); scene.add(streetLight);
const signLight = new THREE.PointLight('#7fe6c8', 0, 6, 1.8); signLight.position.set(0.0, 2.3, SZ - 2.0); scene.add(signLight);
let lampGlow;
{
  const paving = paint({map: tex(512, 256, (g, w, h) => { g.fillStyle = '#8d8a84'; g.fillRect(0, 0, w, h); brush(g, w, h, '#a29f98', 200, 10, 0.25); brush(g, w, h, '#6e6b66', 160, 10, 0.25); for (let i = 0; i <= 4; i++) line(g, i * w / 4, 0, i * w / 4, h, 3, '#5d5a55'); line(g, 0, h / 2, w, h / 2, 3, '#5d5a55'); }, [8, 1]), roughness: 0.9});
  const asphalt = paint({map: tex(512, 512, (g, w, h) => { g.fillStyle = '#2b2d33'; g.fillRect(0, 0, w, h); brush(g, w, h, '#3b3e47', 300, 8, 0.3); brush(g, w, h, '#1d1f24', 220, 10, 0.3); g.fillStyle = '#e8e0b8'; g.fillRect(0, h * 0.62, w * 0.55, 12); }, [5, 1]), roughness: 0.85});
  const wall = paint({map: tex(1024, 512, (g, w, h) => {
    g.fillStyle = '#394058'; g.fillRect(0, 0, w, h); brush(g, w, h, '#454d68', 120, 40, 0.3); brush(g, w, h, '#2b3148', 120, 40, 0.3);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) { const x = 30 + c * 70, y = 30 + r * 110; if (c === 6 || c === 7) { if (r > 1) continue; } g.fillStyle = (r === 1 && c === 3) ? '#ffd27a' : (rnd() < 0.18 ? '#e3c079' : '#1b2238'); g.fillRect(x, y, 44, 66); line(g, x + 22, y, x + 22, y + 66, 3, '#2b3148'); }
  }), roughness: 0.9});
  box(30, 0.15, 3.2, paving, [0, 0.075, SZ - 1.6], 0.01); box(30, 0.2, 0.2, M.white, [0, 0.1, SZ + 0.1], 0.01);
  add(new THREE.PlaneGeometry(30, 10), asphalt, [0, 0, SZ + 5.1], [-Math.PI / 2, 0, 0], false);
  box(16, 8, 0.4, wall, [0, 4, SZ - 3.5], 0.01);
  const door = new THREE.MeshBasicMaterial({color: '#8fe3cc', toneMapped: false}); door.color.multiplyScalar(0.9);
  add(new THREE.PlaneGeometry(1.7, 2.3), door, [0, 1.2, SZ - 3.28], [0, 0, 0], false); box(1.9, 0.1, 0.18, M.metal, [0, 2.38, SZ - 3.25], 0.01); for (const x of [-0.95, 0.95, 0]) box(0.07, 2.35, 0.14, M.metal, [x, 1.2, SZ - 3.25], 0.01);
  const sign = new THREE.MeshBasicMaterial({map: tex(512, 128, (g, w, h) => { g.fillStyle = '#1d3a6b'; g.fillRect(0, 0, w, h); txt(g, 'KANTOR', w / 2, 66, 84, '#ffffff', 'center'); g.strokeStyle = '#ffd84a'; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); }), toneMapped: false});
  add(new THREE.PlaneGeometry(2.4, 0.6), sign, [0, 2.95, SZ - 3.2], [0, 0, 0], false); box(3.0, 0.1, 1.1, M.metal, [0, 2.62, SZ - 2.7], 0.01);
  cyl(0.05, 0.07, 3.6, M.metal, [-1.7, 1.8, SZ - 1.6], [0, 0, 0], 16); box(0.95, 0.05, 0.05, M.metal, [-1.25, 3.6, SZ - 1.6], 0.005); box(0.45, 0.09, 0.2, M.bezel, [-0.82, 3.56, SZ - 1.6], 0.02);
  add(new THREE.PlaneGeometry(0.4, 0.16), new THREE.MeshBasicMaterial({color: '#fff2c4', toneMapped: false}), [-0.82, 3.505, SZ - 1.6], [Math.PI / 2, 0, 0], false);
  lampGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({map: tex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, 'rgba(255,230,170,0.9)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, opacity: 0.8}));
  lampGlow.layers.set(L.AIR); lampGlow.position.set(-0.82, 3.5, SZ - 1.6); scene.add(lampGlow);
  const bike = group(2.4, 0, SZ - 1.1, -0.4);
  for (const z of [-0.55, 0.55]) part(bike, new THREE.CylinderGeometry(0.28, 0.28, 0.1, 24), M.bezel, [0, 0.28, z], [0, 0, Math.PI / 2]);
  part(bike, rbox(0.26, 0.24, 0.95, 0.06), paint({color: '#c0392b', roughness: 0.4}), [0, 0.52, 0]); part(bike, rbox(0.24, 0.08, 0.5, 0.03), M.leather, [0, 0.68, -0.12]);
  part(bike, rbox(0.62, 0.04, 0.04, 0.01), M.metal, [0, 0.92, 0.5]); part(bike, new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({color: '#fff6d8', toneMapped: false}), [0, 0.8, 0.63]);
  for (let i = 0; i < 4; i++) { cyl(0.2, 0.2, 0.01, paint({color: '#e0d6b8'}), [-3.2 + i * 0.22, 0.155, SZ - 1.7], [0, 0, 0], 4, false); }   // street litter-free detail: drain marks
}
const stars = L.dust(90, [-16, 8, SZ - 14], [16, 22, SZ - 14], '#ffffff', 0.18, 0.85);
scene.background = new THREE.Color('#0b1230');

// =====================================================================================
// motion helpers
// =====================================================================================
const punch = (t, a, over = 0.12, back = 0.5) => [[t, a, over], [t + back, -a, 0.4]];
function pathAt(W, t) {                      // one smooth curve through the waypoints (Catmull-Rom with real time spacing)
  let i = 0; while (i < W.length - 2 && t >= W[i + 1].t) i++;
  const a = W[i], b = W[i + 1], p0 = W[Math.max(0, i - 1)], p3 = W[Math.min(W.length - 1, i + 2)], dt = b.t - a.t, u = clamp((t - a.t) / dt);
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const one = key => a[key].map((_, j) => {
    const ma = (b[key][j] - p0[key][j]) / ((b.t - p0.t) || 1), mb = (p3[key][j] - a[key][j]) / ((p3.t - a.t) || 1);
    return h00 * a[key][j] + h10 * dt * ma + h01 * b[key][j] + h11 * dt * mb;
  });
  return [one('p'), one('l')];
}
function route(pts, w) {
  const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), total = segs.reduce((x, y) => x + y, 0);
  let s = clamp(w) * total;
  for (let i = 0; i < segs.length; i++) { if (s <= segs[i] || i === segs.length - 1) { const u = clamp(s / segs[i]); return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]; } s -= segs[i]; }
}
const WALK_RATE = 9.0;                       // phase speed of the walk cycle; one footfall every PI / WALK_RATE seconds
const stride = (t, o = 0) => ({walk: t * WALK_RATE + o, bob: -Math.abs(Math.sin(t * WALK_RATE + o)) * 14});
const pen = (tip, dir = [0.32, 0.78, 0.53]) => {
  const d = new THREE.Vector3(...dir).normalize(); penG.visible = true; penG.position.set(...tip);
  penG.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); return d;
};
const hideProps = () => { penG.visible = false; qMark.visible = false; };

// =====================================================================================
// who is where, second by second
// =====================================================================================
const BOSP = [-0.6, 0, -1.7];
const BOS_WALK = [[0.05, -6.4], [-0.25, -4.2], [-1.0, -3.3], [-0.6, -1.7]];
const GONE = [0, 0, 40];

function dimasAt(t) {
  const seat = SEAT.dimas;
  if (t < 5.8) return [seat, {face: 'smirk', holding: 'paper', bob: 85, lean: 1.5, tilt: 3 + 3 * Math.sin(t * 2), blink: blinkAt(t, 0.4, 2.6)}];
  if (t < 11.55) return [seat, typing('dimas', t, 0.3, t > 9.1 ? {face: 'tired'} : {})];
  if (t < 13.15) return [seat, {face: 'tired', bob: 85 + 25 * ramp(t, 12.0, 12.4), lean: 1, tilt: -4 + 6 * ramp(t, 12.0, 12.6), blink: t > 12.45 && t < 12.53}];
  if (t < 14.75) return [seat, {face: t < 13.6 ? 'tired' : 'smirk', bob: 85, lean: 1, tilt: lerp(-3, 5, ramp(t, 13.4, 14.3)), blink: t > 13.55 && t < 13.62}];
  if (t < 16.4) return [seat, {face: 'smirk', bob: 85, lean: 2, tilt: 4 + 5 * Math.sin(t * 7) * (t < 15.3 ? 1 : 0.3), holding: t > 15.3 ? 'paper' : 'none', blink: blinkAt(t, 0.2, 2.2)}];
  if (t < 18.4) { const push = ramp(t, 16.45, 17.05), away = t > 17.2; return [seat, {face: 'smirk', bob: 85, lean: 3, tilt: 4, reach: away ? undefined : [PAPER[0] + 0.03, 0.78, lerp(PAPER[2] - 0.42, PAPER[2] - 0.06, push)], blink: blinkAt(t, 0.7, 2.4)}]; }
  if (t < 20.7) return [seat, {face: 'smirk', bob: 85, lean: 1.5, tilt: 4, blink: blinkAt(t, 0.9, 2.3)}];
  if (t < 25.9) { const tap = (t > 21.9 && t < 22.9) ? Math.abs(Math.sin((t - 21.9) * 5.5)) : 1; return [seat, {face: 'smirk', bob: 85, lean: 2, tilt: 3 + 3 * Math.sin(t * 2.5), reach: (t > 20.9 && t < 23.0) ? [PAPER[0] - 0.02, 0.79 + 0.05 * tap, PAPER[2] + 0.1] : undefined, blink: blinkAt(t, 0.1, 2.5)}]; }
  if (t < 31.1) return [seat, {face: 'smirk', bob: 85, lean: 1, tilt: 3, blink: blinkAt(t, 0.6, 2.3)}];
  const up = ramp(t, 31.1, 31.6), bag = t > 31.4;
  const A = 31.8, B = 35.0;                                           // he walks out last
  if (t < A) return [[seat[0], lerp(seat[1], 0, up), seat[2]], {face: 'smirk', bag, bob: lerp(85, 0, up), lean: 2, tilt: 5, blink: blinkAt(t, 0.3, 1.9)}];
  const w = at(t, A, B), [x, z] = route([[0.02, -3.2], [0.95, -3.15], [0.95, -1.0], [0.6, 3.0]], w);
  return [[x, 0, z], {face: 'happy', bag, ...(w < 1 ? stride(t) : {}), wave: t > 32.4 ? 28 + 14 * Math.sin(t * 15) : undefined}];
}
function coworker(name, t, c) {
  const seat = SEAT[name];
  if (t < 25.9) return [seat, typing(name, t, c.off)];
  if (t < c.up) return [seat, {face: 'shock', bob: 85, lean: 1, tilt: 0, blink: false}];
  const stand = ramp(t, c.up, c.up + 0.45), bag = t > c.up + 0.2;
  if (t < c.a) return [[seat[0], lerp(seat[1], 0, stand), seat[2]], {face: 'happy', bag, bob: lerp(85, 0, stand), lean: 2 + 2 * Math.sin(t * 4 + c.off), tilt: 4, blink: blinkAt(t, c.off, 1.8)}];
  const w = at(t, c.a, c.b), [x, z] = route(c.route, w);
  return [[x, 0, z], {face: 'happy', bag, ...(w < 1 ? stride(t, c.off) : {}), wave: t > 32.4 ? 28 + 14 * Math.sin(t * 15 + c.off) : undefined}];
}
const CW = {
  rani: {off: 1.1, up: 28.45, a: 30.9, b: 34.1, route: [[-1.25, -5.05], [-0.3, -5.05], [-0.3, -3.5], [-1.05, -2.9], [-1.05, -1.0], [-0.8, 3.0]]},
  budi: {off: 2.2, up: 29.6, a: 31.3, b: 34.3, route: [[1.25, -4.7], [0.3, -4.7], [0.3, -3.6], [1.35, -3.1], [1.35, -1.0], [1.2, 3.0]]},
  wulan: {off: 3.0, up: 30.4, a: 30.6, b: 34.0, route: [[-1.25, -7.0], [-0.3, -7.0], [-0.3, -3.5], [-1.6, -2.9], [-1.6, -1.0], [-1.4, 3.0]]},
};
function bosAt(t) {
  if (t < 3.85) return [BOSP, {face: 'angry', holding: 'none', lean: 1, tilt: 3, blink: blinkAt(t, 0.5, 3.0)}];
  if (t < 5.7) { const pale = ramp(t, 3.85, 4.7); return [BOSP, {face: t < 4.0 ? 'angry' : 'shock', holding: 'none', skin: mixHex('#cf9a6e', '#ebe2d2', pale), sweat: ramp(t, 4.0, 5.4), lean: 3 * Math.sin(t * 20) * pale * 0.5, tilt: 2 * Math.sin(t * 25) * pale}]; }
  if (t < 7.46) return [[BOS_WALK[0][0], 0, BOS_WALK[0][1]], {face: 'angry', holding: 'folder'}];
  if (t < 9.5) { const w = at(t, 7.46, 9.5), [x, z] = route(BOS_WALK, w); return [[x, 0, z], {face: 'angry', holding: 'folder', ...stride(t), lean: 2}]; }
  if (t < 10.85) return [BOSP, {face: t > 10.1 ? 'angry' : 'smirk', holding: 'folder', lean: 2, tilt: 4, blink: blinkAt(t, 0.3, 2.5)}];
  if (t < 18.5) { const down = ramp(t, 10.85, 11.07), back = ramp(t, 11.5, 12.2); return [BOSP, {face: 'angry', lean: 5 * ramp(t, 10.8, 11.1) * (1 - back), tilt: 4, reach: back < 1 ? [lerp(-0.15, -0.12, down), lerp(1.1, 0.8, down), lerp(-1.75, -2.1, down)] : undefined}]; }
  if (t < 19.85) return [BOSP, {face: 'down', tilt: 8 * Math.sin(t * 3.2) * 0.9, lean: 2, blink: blinkAt(t, 0.3, 2.0), sweat: 0.4, skin: '#e3d3bd'}];
  if (t < 25.9) { const scratch = ramp(t, 19.25, 19.5) * (1 - ramp(t, 20.0, 20.2)); return [BOSP, {face: 'shock', tilt: 6 * Math.sin(t * 3.2), lean: 2, sweat: 0.6, skin: '#e3d3bd', reach: t < 20.2 && scratch > 0.02 ? [-0.48 + 0.03 * Math.sin(t * 25), 1.28, -1.65] : undefined}]; }
  if (t < 33.05) return [BOSP, {face: t < 28 ? 'shock' : 'tired', sweat: 0.7, skin: '#e3d3bd', tilt: 3 * Math.sin(t * 1.5)}];
  const rub = ramp(t, 37.4, 37.7) * (1 - ramp(t, 38.4, 38.7));       // in the dark he is at his own desk, under the lamp
  return [[0.1, -0.12, -8.55], {face: t > 38.0 ? 'shock' : 'tired', bob: 80, skin: '#e3d3bd', sweat: ramp(t, 36.5, 38.9), tilt: 5 * Math.sin(t * 1.4), blink: blinkAt(t, 0.5, 2.8), reach: rub > 0.01 ? [0.28 + 0.02 * Math.sin(t * 9), 1.22, -8.4] : [KB.bos[0] - 0.1, 0.81, -7.7], reachL: [KB.bos[0] - 0.3, 0.81, -7.7]}];
}

// =====================================================================================
// take 1: the whole office, one continuous camera move (0 -> 38.9 s). Waypoints follow the narration.
// =====================================================================================
const W1 = [
  {t: 0.0,  p: [0.42, 1.24, -1.98], l: [0.41, 0.74, -2.48]},     // macro: the form, the pen over the signature line
  {t: 2.0,  p: [0.42, 1.18, -1.90], l: [0.41, 0.78, -2.48]},
  {t: 2.9,  p: [0.12, 1.02, -1.05], l: [0.10, 0.95, -3.20]},     // pull up and back: Dimas, calm, holding the form
  {t: 3.7,  p: [-0.05, 1.04, -0.85], l: [0.02, 0.95, -3.10]},
  {t: 4.4,  p: [-0.35, 1.08, -0.20], l: [-0.55, 1.10, -1.70]},   // pan left to Pak Bos
  {t: 5.4,  p: [-0.40, 1.10, -0.15], l: [-0.58, 1.10, -1.70]},   // ...who has gone pale
  {t: 5.8,  p: [-1.10, 1.70, -0.90], l: [-2.70, 2.20, -2.00]},   // keep panning left, away from him, to the clock
  {t: 6.5,  p: [-1.60, 2.00, -1.10], l: [-2.95, 2.30, -2.00]},   // "Jam enam sore": 18:00
  {t: 6.95, p: [-1.60, 2.00, -1.10], l: [-2.95, 2.30, -2.00]},
  {t: 7.5,  p: [-0.90, 1.70, 0.30], l: [0.60, 1.40, -3.00]},     // sweep right across the room
  {t: 8.4,  p: [0.10, 1.40, 1.60], l: [0.00, 1.00, -3.60]},      // wide: Pak Bos walks the length of the office
  {t: 9.5,  p: [0.35, 1.35, 2.10], l: [0.00, 1.00, -3.40]},
  {t: 10.3, p: [-0.20, 1.30, 0.80], l: [-0.58, 1.10, -1.70]},    // in on Pak Bos
  {t: 11.0, p: [-0.45, 1.18, -0.10], l: [-0.58, 1.10, -1.75]},   // the slam
  {t: 11.7, p: [0.00, 1.05, -0.90], l: [-0.10, 0.95, -2.80]},    // slide over to Dimas
  {t: 12.5, p: [0.25, 1.00, -1.20], l: [0.05, 0.95, -3.20]},     // "Lembur ya": tired
  {t: 13.6, p: [0.15, 0.99, -1.40], l: [0.03, 0.94, -3.20]},     // "tersenyum"
  {t: 14.6, p: [0.05, 0.98, -1.55], l: [0.03, 0.94, -3.20]},
  {t: 15.6, p: [-0.10, 1.00, -1.40], l: [0.10, 0.90, -3.20]},    // "Siap, Pak"
  {t: 16.5, p: [0.05, 1.00, -1.55], l: [0.40, 0.78, -2.75]},
  {t: 17.4, p: [0.30, 0.98, -1.75], l: [0.40, 0.76, -2.50]},     // the form slides over: "surat perintah lembur"
  {t: 18.5, p: [-0.40, 1.12, -0.20], l: [-0.60, 1.10, -1.70]},   // Pak Bos: "bingung"
  {t: 20.4, p: [-0.45, 1.13, -0.15], l: [-0.60, 1.10, -1.70]},   // "Surat apa?"
  {t: 21.5, p: [0.30, 1.02, -1.25], l: [0.06, 0.93, -3.20]},     // Dimas explains
  {t: 22.8, p: [0.28, 1.00, -1.40], l: [0.06, 0.92, -3.00]},
  {t: 23.6, p: [0.40, 1.10, -1.95], l: [0.40, 0.76, -2.50]},     // the underline: "wajib dibayar"
  {t: 25.2, p: [0.40, 1.05, -1.95], l: [0.40, 0.75, -2.50]},
  {t: 26.3, p: [0.00, 1.40, -1.00], l: [0.00, 1.10, -5.00]},     // pull up and out: the floor goes quiet
  {t: 27.6, p: [-0.10, 1.45, -1.20], l: [0.00, 1.00, -5.20]},
  {t: 28.6, p: [-0.50, 1.10, -2.00], l: [-1.25, 1.00, -5.00]},   // Rani
  {t: 29.9, p: [0.50, 1.12, -1.90], l: [1.25, 1.00, -4.60]},     // Budi
  {t: 31.2, p: [0.30, 1.12, -1.30], l: [0.02, 1.00, -3.20]},     // Dimas packs up
  {t: 32.4, p: [0.10, 1.30, 0.90], l: [0.00, 1.00, -3.50]},      // everyone walks out toward us
  {t: 33.9, p: [-0.05, 1.30, 1.60], l: [0.00, 1.00, -4.50]},
  {t: 34.8, p: [0.05, 1.30, 1.00], l: [-0.10, 0.95, -7.80]},     // the lights are out; one lamp is left at the far end
  {t: 36.4, p: [0.20, 1.25, -3.80], l: [0.00, 0.95, -8.00]},
  {t: 37.6, p: [0.10, 1.05, -5.80], l: [0.10, 0.92, -8.50]},     // "Di meja... Pak Bos."
  {t: 38.9, p: [0.10, 1.00, -6.40], l: [0.10, 0.92, -8.50]},
];
let curLook = [0, 1, -3];
function take1(t) {
  hideProps();
  const [p, l] = pathAt(W1, t), calm = (t < 2.6 || (t > 23.4 && t < 25.6)) ? 0.5 : 1, sw = sway(t, 0.0035 * calm);
  const s1 = shake(t, 11.05, 0.03, 0.5), s2 = shake(t, 4.62, 0.012, 0.5), s3 = shake(t, 26.06, 0.01, 0.4);
  camera.position.set(p[0] + sw[0] + s1[0] + s2[0] + s3[0], p[1] + sw[1] + s1[1] + s2[1] + s3[1], p[2] + sw[2] + s1[2] + s2[2] + s3[2]);
  camera.lookAt(...l); curLook = l;
  const S = {dimas: dimasAt(t), bos: bosAt(t), rani: coworker('rani', t, CW.rani), budi: coworker('budi', t, CW.budi), wulan: coworker('wulan', t, CW.wulan)};
  // slam: the hand goes down, then the arm comes back and the folder is on the desk
  crowd(t, S);
  if (t < 2.4 || (t > 23.0 && t < 25.6)) {                                         // the pen, held through the signer's eyes
    let tip, d;
    if (t < 2.4) { tip = [PAPER[0] + 0.04 + 0.012 * Math.sin(t * 3.1), PAPER[1] + 0.045 + 0.006 * Math.sin(t * 5.2), PAPER[2] + 0.12 + 0.01 * Math.cos(t * 2.7)]; d = pen(tip); me.hold([PAPER[0] - 0.2, 0.75, PAPER[2] + 0.12], tip.map((v, i) => v + d.getComponent(i) * 0.1)); }
    else {
      const mk = out3(at(t, 23.9, 25.1)), rowW = 0.164, rowX = PAPER[0] + (440 / 1024 - 0.5) * 0.21 + 0.004, rowZ = PAPER[2] + (756 / 1448 - 0.5) * 0.297;
      tip = [rowX + rowW * Math.min(1, mk) + 0.002, PAPER[1] + 0.008, rowZ]; d = pen(tip, [0.3, 0.8, 0.5]); me.hold([PAPER[0] - 0.2, 0.75, PAPER[2] + 0.12], tip.map((v, i) => v + d.getComponent(i) * 0.1)); marker.position.z = rowZ;
    }
  } else if (t > 17.3 && t < 23.0) pen([0.33, 0.752, -2.0], [1, 0.05, 0.2]);
  if (t > 19.85 && t < 25.9) {                                                      // the question mark over Pak Bos's head
    qMark.visible = true; qMark.position.set(-0.4, 1.62 + 0.04 * Math.abs(Math.sin((t - 19.85) * 7)), -1.65); qMark.lookAt(camera.position);
    qMark.scale.setScalar(Math.max(0.01, out3(at(t, 19.85, 20.1)) * (1 - ramp(t, 21.5, 21.9))));
  }
}
// take 2: the street outside, night (38.9 -> 41.0)
function take2(t, k) {
  hideProps(); const sw = sway(t, 0.004);
  camera.position.set(lerp(0.55, 0.2, smooth(k)) + sw[0], lerp(1.0, 1.12, smooth(k)) + sw[1], lerp(59.2, 58.1, smooth(k)) + sw[2]); camera.lookAt(0.0, 1.0, SZ - 2.0); curLook = [0, 1, SZ - 2.0];
  lampGlow.lookAt(camera.position);
  const w = at(t, 38.9, 41.0), [x, z] = route([[0.0, SZ - 3.0], [0.1, SZ - 0.8]], w);
  crowd(t, {dimas: [[x, 0, z], {face: t < 40.2 ? 'smirk' : 'happy', bag: true, ...stride(t), lean: 2, tilt: 4, wave: t > 40.3 ? 28 + 14 * Math.sin((t - 40.3) * 14) : undefined}], rani: [GONE, {}], budi: [GONE, {}], wulan: [GONE, {}], bos: [GONE, {}]});
}
// take 3: back at the desk, the same macro as the first frame: the loop closes
function take3(t, k) {
  hideProps(); const sw = sway(t, 0.002), kk = smooth(0.1 + 0.9 * k);
  const [p, l] = [mix([0.42, 1.24, -1.98], [0.42, 1.18, -1.90], kk), mix([0.41, 0.74, -2.48], [0.41, 0.78, -2.48], kk)];
  camera.position.set(p[0] + sw[0], p[1] + sw[1], p[2] + sw[2]); camera.lookAt(...l); curLook = l;
  const tip = [PAPER[0] + 0.04 + 0.012 * Math.sin(t * 3.1), PAPER[1] + 0.045 + 0.006 * Math.sin(t * 5.2), PAPER[2] + 0.12 + 0.01 * Math.cos(t * 2.7)], d = pen(tip);
  me.hold([PAPER[0] - 0.2, 0.75, PAPER[2] + 0.12], tip.map((v, i) => v + d.getComponent(i) * 0.1));
  crowd(t, {dimas: [GONE, {}], rani: [GONE, {}], budi: [GONE, {}], wulan: [GONE, {}], bos: [GONE, {}]});
}

L.play({
  seconds: DUR, fade: 0.0, captions: CAPS,
  world: t => { world(t); const n = ramp(t, 36, 39); streetLight.intensity = t >= 38.9 && t < 41 ? 3.2 : 0; signLight.intensity = t >= 38.9 && t < 41 ? 1.4 : 0; },
  shots: [
    {from: 0, to: 38.9, fade: 0.0, zoom: {start: 0.9, creep: 0, punches: [...punch(3.85, 0.06, 0.2, 0.6), ...punch(4.62, 0.2, 0.1, 0.5), ...punch(10.1, 0.05, 0.2, 0.6), ...punch(11.0, 0.14, 0.08, 0.45), ...punch(19.88, 0.1, 0.1, 0.5), ...punch(26.06, 0.09, 0.1, 0.5), ...punch(38.04, 0.16, 0.1, 0.6)]},
     focusOn: () => curLook, camera: (t, k) => take1(t)},
    {from: 38.9, to: 41.0, fade: 0.0, zoom: {start: 1.0, creep: 0.1}, focusOn: () => [0.05, 1.0, SZ - 1.6], camera: take2},
    {from: 41.0, to: DUR, fade: 0.0, zoom: {start: 1.0, creep: 0.12}, focusOn: () => [PAPER[0], PAPER[1], PAPER[2] + 0.05], camera: take3},
  ],
});
