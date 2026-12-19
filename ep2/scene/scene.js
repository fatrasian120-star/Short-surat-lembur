// Episode 2 "Bos Chat Jam 11 Malam": a 71 s 2.5D cartoon Short. Bedroom (night) -> office (morning to evening) -> bedroom.
// Set: an Indonesian open-plan office at golden hour that turns into night. Everything is deterministic from t.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makeLook} from '/cartoon/look.js';

document.fonts.add(await new FontFace('Cap', 'url(/scene/fonts/FiraSans-Black.ttf)').load());
const CAPS = await (await fetch('/scene/captions.json')).json();
const DUR = 71.33;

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
    else if (kind === 'day') { grd.addColorStop(0, '#5aa6ea'); grd.addColorStop(0.7, '#a9d6f7'); grd.addColorStop(1, '#e6f4ff'); }
    else { grd.addColorStop(0, '#060a1c'); grd.addColorStop(1, '#1a2347'); }
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    if (kind === 'sunset') { const r = g.createRadialGradient(780, 360, 10, 780, 360, 160); r.addColorStop(0, 'rgba(255,250,220,1)'); r.addColorStop(0.3, 'rgba(255,220,150,0.8)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
    if (kind === 'night') for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.6})`; g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.5, 1 + rnd() * 2, 0, 7); g.fill(); }
    let x = 0;                                                         // skyline with windows
    while (x < w) {
      const bw = 50 + rnd() * 90, bh = 120 + rnd() * 230;
      g.fillStyle = kind === 'sunset' ? shade('#6b4a6e', -0.05) : kind === 'dusk' ? '#2a2347' : kind === 'day' ? shade('#8ea2bb', (rnd() - 0.5) * 0.12) : '#0b1020'; g.fillRect(x, h - bh, bw, bh);
      if (kind !== 'sunset' && kind !== 'day') for (let wy = h - bh + 14; wy < h - 10; wy += 22) for (let wx = x + 8; wx < x + bw - 10; wx += 18) if (rnd() < (kind === 'night' ? 0.5 : 0.22)) { g.fillStyle = rnd() < 0.8 ? '#ffd97a' : '#aee0ff'; g.fillRect(wx, wy, 8, 11); }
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
const sky = {sunset: skyTex('sunset'), dusk: skyTex('dusk'), night: skyTex('night'), day: skyTex('day')};
const skyMat = {};
for (const k of ['night', 'dusk', 'day', 'sunset']) {
  skyMat[k] = new THREE.MeshBasicMaterial({map: sky[k], toneMapped: false, transparent: k !== 'night', depthWrite: k === 'night', fog: false});
}
const frameMat = paint({color: '#cfd3d8', roughness: 0.5});
WIN.forEach((zc, i) => {
  // the three sky layers sit in the opening; sunset on top fades into dusk, then night
  [['night', 0.2], ['dusk', 0.195], ['day', 0.19], ['sunset', 0.185]].forEach(([k, dx]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(WW, WT - WB), skyMat[k]); m.position.set(X1 + dx - 0.0, (WB + WT) / 2, zc); m.rotation.y = -Math.PI / 2; m.renderOrder = {night: 0, dusk: 1, day: 2, sunset: 3}[k]; scene.add(m);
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
const dimasMug = mug(0.55, 0.74, -2.82, '#e9462f'); stationery(0.45, 0.74, -2.95);  plant(-0.62, 0.74, -2.95, 1.0); papers(-0.3, 0.74, -2.35, 4);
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
const BOSP = [-0.6, 0, -1.7];
const CW = {
  rani: {off: 1.1, up: 28.45, a: 30.9, b: 34.1, route: [[-1.25, -5.05], [-0.3, -5.05], [-0.3, -3.5], [-1.05, -2.9], [-1.05, -1.0], [-0.8, 3.0]]},
  budi: {off: 2.2, up: 29.6, a: 31.3, b: 34.3, route: [[1.25, -4.7], [0.3, -4.7], [0.3, -3.6], [1.35, -3.1], [1.35, -1.0], [1.2, 3.0]]},
  wulan: {off: 3.0, up: 30.4, a: 30.6, b: 34.0, route: [[-1.25, -7.0], [-0.3, -7.0], [-0.3, -3.5], [-1.6, -2.9], [-1.6, -1.0], [-1.4, 3.0]]},
};
// =====================================================================================
// EPISODE 2 — extra props, the bedroom (a second place, built far away), phones, states, takes
// =====================================================================================
const GONE = [0, 0, 40];
const BZ = -60;                                   // the bedroom lives around z = -60
const CUT1 = 23.6, CUT3 = 32.2, CUT2 = 67.4;   // place changes: bedroom -> house front -> office -> bedroom                   // place changes: bedroom -> office -> bedroom
// hide ep.1 props
const ghostProps = () => { paperMesh.visible = false; folderG.visible = false; marker.visible = false; penG.visible = false; qMark.visible = false; };

// ---------- phone screens (canvas drawn each time its state changes) ----------
const reveal = (s, t, a, b) => s.slice(0, Math.max(0, Math.ceil(s.length * out3(at(t, a, b)))));
function makePhone() {
  const g = group(0, 0, 0); g.rotation.order = 'YXZ';
  part(g, rbox(0.074, 0.009, 0.154, 0.007), paint({color: '#15171c', roughness: 0.35, metalness: 0.4}), [0, 0, 0]);
  const cv = document.createElement('canvas'); cv.width = 288; cv.height = 600;
  const ctx = cv.getContext('2d'); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({map, toneMapped: false});
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.067, 0.14), mat); scr.rotation.x = -Math.PI / 2; scr.position.y = 0.0047; g.add(scr);
  part(g, new THREE.CylinderGeometry(0.006, 0.006, 0.002, 12), M.bezel, [0.02, -0.0047, -0.05], [0, 0, 0], false);   // camera bump on the back
  return {g, ctx, map, mat, key: ''};
}
const wrapLines = (g, s, maxW) => { const out = []; let cur = ''; for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; };
function drawPhone(P, s) {
  const key = JSON.stringify(s); if (key === P.key) return; P.key = key;
  const g = P.ctx, w = 288, h = 600; g.clearRect(0, 0, w, h); g.textBaseline = 'middle'; g.lineJoin = 'round';
  const font = (px, wt = 700) => { g.font = `${wt} ${px}px "Cap", "DejaVu Sans", sans-serif`; };
  const rr = (x, y, ww, hh, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, ww, hh, r); g.fill(); };
  P.mat.color.setScalar(s.level ?? 1);
  if (s.mode === 'off') { g.fillStyle = '#05060a'; g.fillRect(0, 0, w, h); P.map.needsUpdate = true; return; }
  if (s.mode === 'lock' || s.mode === 'choice') {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#16275a'); gr.addColorStop(0.6, '#3a2f78'); gr.addColorStop(1, '#7a3f78'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.92)'; font(92, 900); g.textAlign = 'center'; g.fillText(s.time || '23:00', w / 2, 120);
    font(20, 700); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillText('Kamis, 17 Desember', w / 2, 178);
    if (s.pop > 0) {
      const k = s.pop, y0 = 250 - (1 - k) * 60; g.globalAlpha = Math.min(1, k * 1.6);
      rr(14, y0, w - 28, 118, 22, 'rgba(250,250,252,0.94)');
      rr(28, y0 + 16, 34, 34, 10, '#25a366'); g.fillStyle = '#fff'; font(18, 900); g.textAlign = 'center'; g.fillText('P', 45, y0 + 34);
      g.textAlign = 'left'; g.fillStyle = '#222'; font(22, 900); g.fillText('Pak Bos', 74, y0 + 28); font(15, 600); g.fillStyle = '#777'; g.fillText('sekarang', w - 100, y0 + 28);
      g.fillStyle = '#333'; font(20, 600); const lines = wrapLines(g, s.body || '', w - 72); lines.slice(0, 3).forEach((ln, i) => g.fillText(ln, 28, y0 + 70 + i * 26));
      if (s.badge) { g.fillStyle = '#e0392b'; g.beginPath(); g.arc(w - 36, y0 + 74, 15, 0, 7); g.fill(); g.fillStyle = '#fff'; font(18, 900); g.textAlign = 'center'; g.fillText(String(s.badge), w - 36, y0 + 75); }
      g.globalAlpha = 1;
    }
    if (s.mode === 'choice' && s.btn > 0) {
      g.globalAlpha = Math.min(1, s.btn);
      for (const [i, lab, c] of [[0, 'BALAS', '#25a366'], [1, 'TIDUR', '#3a6fd8']]) {
        const x = 18 + i * 130, sel = s.hl === i + 1;
        rr(x, 410 - (sel ? 6 : 0), 122, sel ? 84 : 72, 20, sel ? c : 'rgba(255,255,255,0.18)'); g.fillStyle = '#fff'; font(sel ? 30 : 24, 900); g.textAlign = 'center'; g.fillText(lab, x + 61, 446);
        if (sel) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.roundRect(x, 404, 122, 84, 20); g.stroke(); }
      }
      g.globalAlpha = 1;
    }
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.roundRect(w / 2 - 50, h - 22, 100, 6, 3); g.fill();
  } else {                                           // chat view
    g.fillStyle = '#e8e1d2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f7a4d'; g.fillRect(0, 0, w, 74); if (s.clock) { g.fillStyle = '#fff'; font(15, 900); g.textAlign = 'right'; g.fillText(s.clock, w - 14, 14); g.textAlign = 'left'; } g.fillStyle = '#d9ead6'; g.beginPath(); g.arc(34, 44, 19, 0, 7); g.fill(); g.fillStyle = '#1f7a4d'; font(18, 900); g.textAlign = 'center'; g.fillText('PB', 34, 45);
    g.textAlign = 'left'; g.fillStyle = '#fff'; font(22, 900); g.fillText('Pak Bos', 64, 36); font(14, 600); g.fillStyle = '#cfe8d3'; g.fillText(s.status || 'online', 64, 58);
    g.fillStyle = 'rgba(0,0,0,0.35)'; font(13, 700); g.textAlign = 'center'; rr(w / 2 - 70, 86, 140, 24, 12, 'rgba(255,255,255,0.7)'); g.fillStyle = '#665'; g.fillText(s.day || 'Semalam, 23:04', w / 2, 98);
    let y = 124; g.textAlign = 'left';
    const bubble = (text, mine, ticks) => {
      font(19, 600); const lines = wrapLines(g, text, 170), bw = Math.min(196, Math.max(...lines.map(l => g.measureText(l).width)) + 30), bh = lines.length * 25 + 26, x = mine ? w - bw - 14 : 14;
      rr(x, y, bw, bh, 16, mine ? '#d4f3c8' : '#ffffff'); g.fillStyle = '#222'; lines.forEach((ln, i) => g.fillText(ln, x + 14, y + 25 + i * 25));
      if (ticks) { font(13, 900); g.fillStyle = ticks === 2 ? '#2b8ae6' : '#999'; g.textAlign = 'right'; g.fillText('\u2713\u2713', x + bw - 10, y + bh - 10); g.textAlign = 'left'; }
      y += bh + 10;
    };
    if (s.inc) bubble(s.inc, false);
    if (s.dots) { rr(14, y, 74, 38, 18, '#fff'); g.fillStyle = '#888'; for (let i = 0; i < 3; i++) { g.globalAlpha = 0.4 + 0.6 * Math.max(0, Math.sin(s.dots * 6 - i * 1.0)); g.beginPath(); g.arc(34 + i * 18, y + 19, 6, 0, 7); g.fill(); } g.globalAlpha = 1; y += 48; }
    if (s.out) bubble(s.out, true, s.ticks || 1);
    rr(10, h - 70, w - 20, 54, 27, '#fff'); g.fillStyle = s.typed ? '#222' : '#999'; font(17, 600); g.textAlign = 'left';
    const tl = s.typed ? wrapLines(g, s.typed, w - 110) : ['Ketik pesan'];
    tl.slice(-2).forEach((ln, i, a) => g.fillText(ln, 26, h - 43 + (i - (a.length - 1) / 2) * 20));
    g.fillStyle = '#1f7a4d'; g.beginPath(); g.arc(w - 36, h - 43, 20, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w - 44, h - 52); g.lineTo(w - 24, h - 43); g.lineTo(w - 44, h - 34); g.fill();
  }
  P.map.needsUpdate = true;
}
const bedPhone = makePhone(), offPhone = makePhone();
const BODY = 'Dimas, revisi laporan sekarang ya.';
const PHN = [0.93, 0.5075, BZ - 2.42];             // where the phone lies on the nightstand
const buzz = T => (T > 0.1 && T < 1.1) || (T > 11.4 && T < 13.0) || (T > 67.45 && T < 68.6) || (T > 70.9 && T < 71.3) ? 1 : 0;
function bedPhoneState(T) {
  const lvl = 1;
  if (T < 17.8 || T >= CUT2) {
    let body = 'Pesan baru', pop = out3(at(T < 1 ? T : T - 11.4 + 0.0, 0.1, 0.4));
    if (T >= CUT2) pop = 1;
    if (T >= 13.18 && T < 15.14) body = 'sedang mengetik...';
    if (T >= 15.14 && T < CUT2) body = reveal('Dimas,', T, 15.14, 15.6) + (T >= 15.84 ? ' ' + reveal('revisi laporan sekarang ya.', T, 15.84, 16.92) : '');
    if (T >= 11.4 && T < 13.18) pop = Math.max(0.0, out3(at(T, 11.4, 11.7)));
    if (T >= 13.18 && T < CUT2) pop = 1;
    if (T < 11.4 && T >= 1.2) pop = 1;
    if (T >= CUT2) { const b = at(T, 69.86, 70.1) * (1 - at(T, 71.05, 71.3)); return {mode: 'choice', time: '23:00', body: 'Pesan baru', pop: 1, badge: 1, btn: Math.round(b * 10) / 10, hl: T >= 70.74 && T < 71.05 ? 2 : T >= 69.86 && T < 71.05 ? 1 : 0, level: lvl}; }
    return {mode: 'lock', time: '23:00', body, pop: Math.round(pop * 10) / 10, badge: 1, level: lvl};
  }
  if (T < 19.88) return {mode: 'chat', inc: BODY, status: 'online', day: 'Hari ini, 23:00', typed: '', level: 1};
  return {mode: 'off', level: 1};
}
function offPhoneState(T) {
  if (T < 26.0) return {mode: 'off'};
  const a = reveal('Selamat pagi, Pak.', T, 28.18, 28.98), b = T >= 29.46 ? ' ' + reveal('Pesan Bapak baru saya baca di jam kerja.', T, 29.46, 31.42) : '';
  const sent = T >= 31.55, typed = sent ? '' : (a + b).trim();
  const st = {mode: 'chat', inc: BODY, day: 'Semalam, 23:04', status: 'online', typed, clock: '08:00'};
  if (sent) { st.out = 'Selamat pagi, Pak. Pesan Bapak baru saya baca di jam kerja.'; st.ticks = T >= 33.0 ? 2 : 1; }
  if (T >= 34.0 && T < 36.6) { st.dots = Math.round((T - 34.0) * 6) / 6; st.status = 'sedang mengetik...'; }
  if (T >= 60) return {mode: 'off'};
  return st;
}

// ---------- the bedroom ----------
const BR = {x0: -2.0, x1: 2.0, z0: BZ - 3.0, z1: BZ + 2.4, h: 2.65};
const wallB = paint({map: tex(512, 512, (g, w, h) => { g.fillStyle = '#7f92ad'; g.fillRect(0, 0, w, h); brush(g, w, h, '#93a7c0', 160, 60, 0.25); brush(g, w, h, '#6a7d98', 120, 50, 0.22); g.fillStyle = '#5d6f89'; g.fillRect(0, h * 0.93, w, h * 0.07); }, [2, 1]), roughness: 0.95});
const floorB = paint({map: tex(512, 512, (g, w, h) => { g.fillStyle = '#a77b52'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { line(g, 0, i * h / 8, w, i * h / 8, 3, '#6e4a2e'); for (let j = 0; j < 3; j++) line(g, ((i * 97 + j * 190) % w), i * h / 8, ((i * 97 + j * 190) % w), (i + 1) * h / 8, 3, '#6e4a2e'); } brush(g, w, h, '#c29467', 160, 12, 0.2); brush(g, w, h, '#7d5636', 140, 10, 0.2); }, [2, 2.6]), roughness: 0.42});
add(new THREE.PlaneGeometry(4, 5.4), floorB, [0, 0, BZ - 0.3], [-Math.PI / 2, 0, 0], false);
add(new THREE.PlaneGeometry(4, 5.4), paint({color: '#e9e3d6', roughness: 1}), [0, BR.h, BZ - 0.3], [Math.PI / 2, 0, 0], false);
add(new THREE.PlaneGeometry(4, BR.h), wallB, [0, BR.h / 2, BR.z0], [0, 0, 0], false);
add(new THREE.PlaneGeometry(4, BR.h), wallB, [0, BR.h / 2, BR.z1], [0, Math.PI, 0], false);
add(new THREE.PlaneGeometry(5.4, BR.h), wallB, [BR.x0, BR.h / 2, BZ - 0.3], [0, Math.PI / 2, 0], false);
// right wall with a real window opening (moonlight enters only through it, through half-open blinds)
const BWZ = BZ - 1.95, BWW = 1.3, BWB = 0.95, BWT = 2.05;
{ const wm = paint({color: '#7f92ad', roughness: 0.95}), d = 5.4;
  box(0.2, BWB, d, wm, [BR.x1 + 0.1, BWB / 2, BZ - 0.3], 0.005); box(0.2, BR.h - BWT, d, wm, [BR.x1 + 0.1, (BWT + BR.h) / 2, BZ - 0.3], 0.005);
  const za = BZ - 0.3 - d / 2, zb = BWZ - BWW / 2, zc = BWZ + BWW / 2, zd = BZ - 0.3 + d / 2;
  box(0.2, BWT - BWB, zb - za, wm, [BR.x1 + 0.1, (BWB + BWT) / 2, (za + zb) / 2], 0.005); box(0.2, BWT - BWB, zd - zc, wm, [BR.x1 + 0.1, (BWB + BWT) / 2, (zc + zd) / 2], 0.005);
  add(new THREE.PlaneGeometry(5.4, BR.h), wallB, [BR.x1 - 0.0, BR.h / 2, BZ - 0.3], [0, -Math.PI / 2, 0], false);
  for (const [w2, h2, y2, z2] of [[0.07, 0.06, BWB, BWZ], [0.07, 0.06, BWT, BWZ]]) box(w2, h2, BWW + 0.1, frameMat, [BR.x1 - 0.01, y2, z2], 0.005);
  for (const s of [-1, 1]) box(0.07, BWT - BWB, 0.06, frameMat, [BR.x1 - 0.01, (BWB + BWT) / 2, BWZ + s * BWW / 2], 0.005);
  box(0.26, 0.04, BWW + 0.14, M.white, [BR.x1 - 0.11, BWB + 0.02, BWZ], 0.01);
  for (let s = 0; s < 12; s++) box(0.1, 0.014, BWW - 0.06, paint({color: '#d8d2c4', roughness: 0.6}), [BR.x1 - 0.16, BWT - 0.05 - s * 0.085, BWZ], 0.004, [0, 0, 0.7]);
  const night = new THREE.Mesh(new THREE.PlaneGeometry(BWW + 0.3, BWT - BWB + 0.3), new THREE.MeshBasicMaterial({map: sky.night, toneMapped: false, fog: false})); night.position.set(BR.x1 + 0.3, (BWB + BWT) / 2, BWZ); night.rotation.y = -Math.PI / 2; scene.add(night);
  const moonDisc = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshBasicMaterial({map: tex(128, 128, (g, w, h) => { const r = g.createRadialGradient(64, 64, 6, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(0.28, 'rgba(255,255,235,0.95)'); r.addColorStop(0.32, 'rgba(210,225,255,0.35)'); r.addColorStop(1, 'rgba(160,190,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }), transparent: true, toneMapped: false, depthWrite: false, fog: false}));
  moonDisc.position.set(BR.x1 + 0.28, 1.65, BWZ + 0.15); moonDisc.rotation.y = -Math.PI / 2; scene.add(moonDisc);
}
const curtL = box(0.04, 1.85, 0.3, paint({map: fabric('#c9a0b8'), roughness: 1}), [BR.x1 - 0.2, 1.1, BWZ - BWW / 2 - 0.12], 0.02), curtR = box(0.04, 1.85, 0.3, paint({map: fabric('#c9a0b8'), roughness: 1}), [BR.x1 - 0.2, 1.1, BWZ + BWW / 2 + 0.12], 0.02);
// bed
const blanketMat = paint({map: tex(256, 256, (g, w, h) => { g.fillStyle = '#3d7d8b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)'; g.fillRect(i * w / 8, 0, w / 8, h); } brush(g, w, h, '#5aa0ad', 140, 6, 0.25); brush(g, w, h, '#2b5f6c', 120, 6, 0.25); }, [1.2, 1.2]), roughness: 1});
box(1.6, 0.3, 2.2, M.dark, [0, 0.15, BZ - 1.9], 0.02); box(1.75, 1.0, 0.1, M.dark, [0, 0.7, BZ - 2.97], 0.02);
box(1.5, 0.22, 2.1, paint({color: '#e9e6df', roughness: 1}), [0, 0.41, BZ - 1.9], 0.05);
part(scene, rbox(1.56, 0.16, 1.42, 0.07), blanketMat, [0, 0.605, BZ - 1.55]); part(scene, rbox(1.62, 0.3, 0.4, 0.1), blanketMat, [0, 0.5, BZ - 0.85]);
part(scene, rbox(0.62, 0.15, 0.4, 0.07), paint({color: '#f1eee8', roughness: 1}), [0.3, 0.62, BZ - 2.72], [-0.12, 0, 0.04]); part(scene, rbox(0.55, 0.14, 0.38, 0.07), paint({color: '#d7dbe6', roughness: 1}), [-0.45, 0.6, BZ - 2.75], [-0.1, 0, -0.05]);
add(new THREE.PlaneGeometry(1.5, 1.9), paint({color: '#6b2f3a', roughness: 1}), [0, 0.006, BZ + 0.45], [-Math.PI / 2, 0, 0.2], false);   // rug
// nightstand with phone, alarm clock, glass of water, book, lamp
const NS = [1.05, BZ - 2.55];
box(0.5, 0.5, 0.45, M.dark, [NS[0], 0.25, NS[1]], 0.015); 
bedPhone.g.position.set(...PHN); bedPhone.g.rotation.y = 0.12;
const digitTex = on => tex(256, 128, (g, w, h) => { g.fillStyle = '#12080a'; g.fillRect(0, 0, w, h); g.font = `900 92px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff3b2a'; g.shadowBlur = 24; g.fillStyle = '#ff5a40'; g.fillText(on ? '23:00' : '23 00', w / 2, h / 2 + 4); });
const clkOn = new THREE.MeshBasicMaterial({map: digitTex(true), toneMapped: false}), clkOff = new THREE.MeshBasicMaterial({map: digitTex(false), toneMapped: false});
const CLK = [NS[0] + 0.12, 0.5, BZ - 2.7];
part(scene, rbox(0.17, 0.09, 0.08, 0.02), paint({color: '#2a2c33', roughness: 0.5}), [CLK[0], CLK[1] + 0.045, CLK[2]]);
const clkOnM = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.062), clkOn), clkOffM = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.062), clkOff);
for (const m of [clkOnM, clkOffM]) { m.position.set(CLK[0], CLK[1] + 0.047, CLK[2] + 0.0415); scene.add(m); }
cyl(0.03, 0.026, 0.1, new THREE.MeshStandardMaterial({color: '#cfe6f2', transparent: true, opacity: 0.45, roughness: 0.1}), [NS[0] + 0.2, 0.55, NS[1] + 0.1]);

{ const lg = group(NS[0] + 0.1, 0.5, NS[1] - 0.0, 0); lg.position.set(NS[0] - 0.14, 0.5, NS[1] - 0.12); lg.scale.setScalar(0.8);
  part(lg, new THREE.CylinderGeometry(0.06, 0.07, 0.02, 18), M.bezel, [0, 0.01, 0]); part(lg, new THREE.CylinderGeometry(0.008, 0.008, 0.2, 8), M.metal, [0, 0.12, 0]);
  part(lg, new THREE.ConeGeometry(0.1, 0.12, 20, 1, true), paint({color: '#b9945e', side: THREE.DoubleSide, roughness: 0.9}), [0, 0.24, 0]); }
// wardrobe with the office shirt and ID card hanging on the door
box(0.6, 2.1, 1.5, M.dark, [BR.x0 + 0.32, 1.05, BZ - 0.6], 0.02); for (let i = 0; i < 2; i++) box(0.02, 1.9, 0.7, M.wood, [BR.x0 + 0.64, 1.05, BZ - 0.95 + i * 0.72], 0.01); box(0.03, 0.2, 0.03, M.metal, [BR.x0 + 0.65, 1.0, BZ - 0.64], 0.005);
{ const shirt = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshStandardMaterial({map: tex(256, 320, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#a9cdec'; g.beginPath(); g.moveTo(80, 30); g.lineTo(30, 70); g.lineTo(10, 140); g.lineTo(52, 160); g.lineTo(60, 120); g.lineTo(60, 300); g.lineTo(200, 300); g.lineTo(200, 120); g.lineTo(208, 160); g.lineTo(250, 140); g.lineTo(230, 70); g.lineTo(180, 30); g.lineTo(128, 70); g.closePath(); g.fill(); g.strokeStyle = '#7fa8d0'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(80, 30); g.lineTo(128, 70); g.lineTo(100, 90); g.closePath(); g.fill(); g.beginPath(); g.moveTo(180, 30); g.lineTo(128, 70); g.lineTo(156, 90); g.closePath(); g.fill(); g.strokeStyle = '#d4382c'; g.lineWidth = 9; g.beginPath(); g.moveTo(112, 60); g.lineTo(122, 190); g.moveTo(144, 60); g.lineTo(134, 190); g.stroke(); g.fillStyle = '#fff'; g.fillRect(104, 190, 40, 52); g.strokeStyle = '#333'; g.lineWidth = 4; g.strokeRect(104, 190, 40, 52); }), transparent: true, roughness: 1, alphaTest: 0.1})); shirt.position.set(BR.x0 + 0.655, 1.5, BZ - 0.64); shirt.rotation.y = Math.PI / 2; scene.add(shirt); }
// desk + laptop (closed), plant, shelf, posters, bag
box(1.0, 0.04, 0.5, M.wood, [BR.x0 + 0.3, 0.74, BZ + 1.7], 0.01); for (const dz of [-0.2, 0.2]) box(0.04, 0.72, 0.04, M.metal, [BR.x0 + 0.3 - 0.45, 0.36, BZ + 1.7 + dz], 0.005), box(0.04, 0.72, 0.04, M.metal, [BR.x0 + 0.3 + 0.45, 0.36, BZ + 1.7 + dz], 0.005);
box(0.34, 0.02, 0.24, M.grey, [BR.x0 + 0.3, 0.77, BZ + 1.7], 0.008); plant(BR.x0 + 0.65, 0.76, BZ + 1.82, 1.1);
const bag = group(BR.x0 + 0.55, 0, BZ + 1.15, 0.5); part(bag, rbox(0.32, 0.38, 0.14, 0.05), paint({color: '#3b4a6b', roughness: 0.9}), [0, 0.19, 0]); part(bag, rbox(0.26, 0.12, 0.02, 0.01), paint({color: '#2b3550'}), [0, 0.24, 0.08]);

add(new THREE.PlaneGeometry(0.4, 0.28), paint({map: tex(256, 180, (g, w, h) => { g.fillStyle = '#f3e9d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#7fb0d8'; g.fillRect(14, 14, w - 28, 90); g.fillStyle = '#4c9a5a'; g.beginPath(); g.moveTo(14, 104); g.lineTo(90, 50); g.lineTo(150, 104); g.fill(); g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(190, 40, 20, 0, 7); g.fill(); txt(g, 'LIBUR!', w / 2, 140, 44, '#c0392b', 'center'); })}), [-1.0, 1.7, BR.z0 + 0.012], [0, 0, 0], false);
// ceiling fan
const fanG = group(0, BR.h - 0.12, BZ - 0.6); part(fanG, new THREE.CylinderGeometry(0.1, 0.1, 0.1, 20), M.metal, [0, 0, 0]);
const fanRot = new THREE.Group(); fanG.add(fanRot); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; part(fanRot, rbox(0.55, 0.012, 0.11, 0.004), paint({color: '#cdbda0', roughness: 0.7}), [Math.cos(a) * 0.38, -0.04, Math.sin(a) * 0.38], [0, -a, 0.04]); }
// bedroom lights
const moonB = new THREE.DirectionalLight('#9db8ff', 0.0); moonB.position.set(8, 5.2, BWZ - 0.8); moonB.target.position.set(0.1, 0.4, BWZ - 0.2); moonB.castShadow = true;
moonB.shadow.mapSize.set(2048, 2048); Object.assign(moonB.shadow.camera, {left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30}); moonB.shadow.bias = -0.001; moonB.shadow.radius = 2.5; scene.add(moonB, moonB.target);
const phoneLight = new THREE.PointLight('#9fc8ff', 0, 2.6, 1.7); scene.add(phoneLight);
const clockLight = new THREE.PointLight('#ff3b2a', 0.35, 1.3, 1.8); clockLight.position.set(CLK[0], CLK[1] + 0.1, CLK[2] + 0.12); scene.add(clockLight);
const moonDust = L.dust(60, [-1.6, 0.4, BZ - 2.9], [1.8, 2.4, BZ + 1.6], '#b9ccff', 0.012, 0.35);
const bedBeam = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 3.0), new THREE.MeshBasicMaterial({map: tex(64, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(170,200,255,0.8)'); gr.addColorStop(1, 'rgba(170,200,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = v; g.fillRect(0, 0, w, h); }), transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false}));
bedBeam.layers.set(L.AIR); bedBeam.position.set(1.25, 1.35, BWZ); bedBeam.rotation.set(0, 0, 0.95); scene.add(bedBeam);


// ---------- the house front: a third place, far away on +z ----------
const HZ = 80, PY = 0.12;
const stucco = paint({map: tex(512, 512, (g, w, h) => { g.fillStyle = '#f0e3c4'; g.fillRect(0, 0, w, h); brush(g, w, h, '#f8efd6', 200, 40, 0.25); brush(g, w, h, '#d9c9a4', 160, 30, 0.2); g.fillStyle = '#b9a37a'; g.fillRect(0, h * 0.88, w, h * 0.12); }, [3, 1]), roughness: 0.95});
const roofMat = paint({map: tex(512, 256, (g, w, h) => { g.fillStyle = '#b5523a'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 17; c++) { g.fillStyle = ((r + c) % 2) ? '#c0614a' : '#a8452f'; g.fillRect(c * 32 + (r % 2) * 16 - 16, r * 32, 30, 30); } brush(g, w, h, '#8f3a28', 120, 10, 0.25); }, [3, 1]), roughness: 0.8});
const tileMat = paint({map: tex(512, 512, (g, w, h) => { g.fillStyle = '#d9d2c3'; g.fillRect(0, 0, w, h); for (let i = 0; i <= 4; i++) { line(g, i * w / 4, 0, i * w / 4, h, 3, '#a69f90'); line(g, 0, i * h / 4, w, i * h / 4, 3, '#a69f90'); } brush(g, w, h, '#c5beaf', 160, 14, 0.25); }, [3, 2]), roughness: 0.6});
const grassMat = paint({map: tex(512, 512, (g, w, h) => { g.fillStyle = '#6fa24c'; g.fillRect(0, 0, w, h); brush(g, w, h, '#85b85c', 300, 8, 0.35); brush(g, w, h, '#4f8038', 260, 8, 0.35); }, [4, 4]), roughness: 1});
const roadMat = paint({map: tex(512, 256, (g, w, h) => { g.fillStyle = '#4a4d55'; g.fillRect(0, 0, w, h); brush(g, w, h, '#5b5f68', 200, 8, 0.3); brush(g, w, h, '#383a41', 160, 10, 0.3); g.fillStyle = '#e8e0b8'; for (let i = 0; i < 4; i++) g.fillRect(i * 130 + 10, h / 2 - 4, 70, 8); }, [3, 1]), roughness: 0.85});
const woodDoor = paint({map: tex(256, 512, (g, w, h) => { g.fillStyle = '#7a4a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 30; i++) { g.strokeStyle = `rgba(40,20,10,${0.1 + rnd() * 0.2})`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); g.moveTo(0, rnd() * h); g.lineTo(w, rnd() * h); g.stroke(); } g.strokeStyle = 'rgba(30,15,8,0.6)'; g.lineWidth = 5; g.strokeRect(24, 24, w - 48, h * 0.4); g.strokeRect(24, h * 0.5, w - 48, h * 0.42); }), roughness: 0.6});
add(new THREE.PlaneGeometry(16, 13), grassMat, [0, 0, HZ + 1.5], [-Math.PI / 2, 0, 0], false);
add(new THREE.PlaneGeometry(18, 5), roadMat, [0, 0.004, HZ + 8.0], [-Math.PI / 2, 0, 0], false);
box(18, 0.12, 1.1, tileMat, [0, 0.06, HZ + 5.0], 0.01);                                                    // pavement
box(8.6, PY, 2.1, tileMat, [0, PY / 2, HZ - 2.0], 0.01); box(1.6, PY / 2, 0.5, tileMat, [0, PY / 4, HZ - 0.7], 0.01);
box(1.3, 0.025, 4.4, tileMat, [0, 0.0125, HZ + 1.7], 0.005);
box(8.8, 3.1, 0.25, stucco, [0, 1.55, HZ - 3.12], 0.01);                                                    // the facade
box(9.4, 0.14, 2.7, roofMat, [0, 3.0, HZ - 1.9], 0.02, [0.07, 0, 0]); box(9.6, 0.5, 3.6, roofMat, [0, 3.45, HZ - 3.8], 0.02, [-0.3, 0, 0]);
for (const x of [-3.7, 3.7]) { cyl(0.09, 0.09, 2.85, paint({color: '#efe6d0', roughness: 0.8}), [x, PY + 1.4, HZ - 1.05]); box(0.26, 0.1, 0.26, paint({color: '#cfc3a6'}), [x, PY + 0.05, HZ - 1.05], 0.01); }
const doorPivot = group(-1.72, PY, HZ - 2.98);
part(doorPivot, new THREE.BoxGeometry(1.0, 2.15, 0.07), woodDoor, [0.5, 1.075, 0]); part(doorPivot, new THREE.SphereGeometry(0.03, 12, 8), M.metal, [0.88, 1.0, 0.06]);
box(1.2, 2.3, 0.12, paint({color: '#e9dcc0', roughness: 0.8}), [-1.2, PY + 1.15, HZ - 3.02], 0.01);
add(new THREE.PlaneGeometry(1.0, 2.15), paint({color: '#2a2018', roughness: 1}), [-1.2, PY + 1.075, HZ - 2.93], [0, 0, 0], false);   // the dark hall behind the door
add(new THREE.PlaneGeometry(0.9, 0.55), paint({map: tex(256, 160, (g, w, h) => { g.fillStyle = '#efe6d0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a4a2c'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); txt(g, 'No. 17', w / 2, h / 2 + 4, 66, '#2b3a55', 'center'); })}), [-3.0, 1.75, HZ - 2.985], [0, 0, 0], false);
add(new THREE.PlaneGeometry(0.9, 0.6), paint({color: '#8a4b3a', roughness: 1}), [-1.2, PY + 0.006, HZ - 2.35], [-Math.PI / 2, 0, 0], false);       // doormat
// window with grille, curtain
box(1.5, 1.3, 0.1, paint({color: '#e9dcc0'}), [1.9, 1.7, HZ - 2.98], 0.01); add(new THREE.PlaneGeometry(1.3, 1.1), new THREE.MeshStandardMaterial({color: '#9fc9e6', metalness: 0.5, roughness: 0.12}), [1.9, 1.7, HZ - 2.92], [0, 0, 0], false);
add(new THREE.PlaneGeometry(0.4, 1.1), paint({map: fabric('#e8b7c9'), roughness: 1}), [1.45, 1.7, HZ - 2.9], [0, 0, 0], false);
for (let i = -2; i <= 2; i++) box(0.025, 1.12, 0.03, M.metal, [1.9 + i * 0.26, 1.7, HZ - 2.88], 0.004); box(1.3, 0.025, 0.03, M.metal, [1.9, 1.7, HZ - 2.88], 0.004);
// pots, shoe rack, bike, fence, tree, neighbours
for (const [x, z, s] of [[-3.3, HZ - 1.7, 1.1], [3.1, HZ - 1.8, 1.0], [0.9, HZ - 2.6, 0.8], [-2.55, HZ - 2.6, 0.9]]) { cyl(0.2 * s, 0.15 * s, 0.34 * s, M.plantPot, [x, PY + 0.17 * s, z]); for (let i = 0; i < 9; i++) { const a = i * 0.7, lf = add(new THREE.SphereGeometry(0.13 * s, 10, 8), M.leaf, [x + Math.cos(a) * 0.12 * s, PY + (0.45 + (i % 3) * 0.17) * s, z + Math.sin(a) * 0.12 * s], [0.5, a, 0.9]); lf.scale.set(0.35, 1.3, 0.12); } }
box(0.9, 0.5, 0.3, M.dark, [-2.55, PY + 0.25, HZ - 2.2], 0.01); for (const [dx, c] of [[-0.2, '#c0392b'], [0.1, '#2f6db5'], [0.3, '#3a3d44']]) box(0.17, 0.07, 0.3, paint({color: c}), [-2.55 + dx, PY + 0.54, HZ - 2.2], 0.03);
const bike = group(2.9, 0, HZ + 0.9, -0.5);
for (const z of [-0.55, 0.55]) part(bike, new THREE.CylinderGeometry(0.28, 0.28, 0.1, 24), M.bezel, [0, 0.28, z], [0, 0, Math.PI / 2]);
part(bike, rbox(0.26, 0.24, 0.95, 0.06), paint({color: '#c0392b', roughness: 0.4}), [0, 0.52, 0]); part(bike, rbox(0.24, 0.08, 0.5, 0.03), M.leather, [0, 0.68, -0.12]); part(bike, rbox(0.62, 0.04, 0.04, 0.01), M.metal, [0, 0.92, 0.5]);
box(16, 0.9, 0.15, stucco, [-8.4, 0.45, HZ + 3.8], 0.01); box(16, 0.9, 0.15, stucco, [8.4, 0.45, HZ + 3.8], 0.01);
for (const s of [-1, 1]) { const g = group(s * 0.95, 0, HZ + 3.8, s * -1.0); for (let i = 0; i < 6; i++) part(g, new THREE.BoxGeometry(0.03, 1.1, 0.03), M.metal, [-s * (0.1 + i * 0.15), 0.6, 0]); part(g, new THREE.BoxGeometry(0.95, 0.03, 0.03), M.metal, [-s * 0.45, 0.9, 0]); }
cyl(0.14, 0.2, 2.2, paint({color: '#6b4a2e', roughness: 1}), [-4.8, 1.1, HZ + 1.2]); for (const [dx, dy, dz, r] of [[0, 2.6, 0, 1.1], [0.8, 2.3, 0.3, 0.8], [-0.7, 2.4, -0.2, 0.85]]) add(new THREE.SphereGeometry(r, 16, 12), paint({color: '#4a9a50', roughness: 1}), [-4.8 + dx, dy, HZ + 1.2 + dz]);
box(7, 3.4, 0.3, stucco, [-10.7, 1.7, HZ - 3.2], 0.01); box(7, 0.4, 3.0, roofMat, [-10.7, 3.5, HZ - 3.8], 0.02, [-0.3, 0, 0]); box(7, 3.4, 0.3, paint({color: '#cfe0d4', roughness: 0.95}), [10.7, 1.7, HZ - 3.2], 0.01); box(7, 0.4, 3.0, roofMat, [10.7, 3.5, HZ - 3.8], 0.02, [-0.3, 0, 0]);
const houseSky = new THREE.Mesh(new THREE.PlaneGeometry(70, 30), new THREE.MeshBasicMaterial({map: sky.day, toneMapped: false, fog: false})); houseSky.position.set(0, 10, HZ - 16); scene.add(houseSky);
// the cat on the fence post: tail swishes
const cat = group(-3.2, 0.9, HZ + 3.8, 0.3); part(cat, new THREE.SphereGeometry(0.13, 14, 10), paint({color: '#e39a4b', roughness: 1}), [0, 0.12, 0]); part(cat, new THREE.SphereGeometry(0.085, 12, 8), paint({color: '#e39a4b', roughness: 1}), [0.1, 0.27, 0.0]);
for (const z of [-0.04, 0.04]) part(cat, new THREE.ConeGeometry(0.03, 0.06, 8), paint({color: '#c97a33'}), [0.1, 0.35, z]);
const catTail = new THREE.Group(); catTail.position.set(-0.1, 0.1, 0); cat.add(catTail); part(catTail, new THREE.CylinderGeometry(0.02, 0.025, 0.28, 8), paint({color: '#e39a4b', roughness: 1}), [-0.12, 0.05, 0], [0, 0, 1.1]);
const leaves = L.dust(40, [-5, 0.5, HZ - 1], [5, 3.2, HZ + 3], '#cfe89a', 0.03, 0.55);

// ---------- office additions: the notice Pak Bos posts, steam of anger, bubbles in the water galon ----------
const notice = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshStandardMaterial({map: tex(512, 368, (g, w, h) => { g.fillStyle = '#fff6c9'; g.fillRect(0, 0, w, h); brush(g, w, h, '#f1e6a8', 60, 40, 0.25); g.strokeStyle = '#c0392b'; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); txt(g, 'PENGUMUMAN', w / 2, 62, 62, '#c0392b', 'center'); txt(g, 'Jam kerja 08.00 - 18.00', w / 2, 146, 38, '#2b211c', 'center'); txt(g, 'Tidak ada chat bos', w / 2, 214, 46, '#2b211c', 'center'); txt(g, 'lewat jam 18.00', w / 2, 272, 46, '#2b211c', 'center'); txt(g, '- Pak Bos', w - 60, 330, 30, '#555', 'right'); }), roughness: 0.9}));
notice.position.set(X0 + 0.06, 1.62, -3.75); notice.rotation.y = Math.PI / 2; notice.visible = false; scene.add(notice);
const tape = box(0.02, 0.07, 0.12, paint({color: '#e8d9a8', roughness: 0.6}), [X0 + 0.07, 1.82, -3.75], 0.004); tape.visible = false;
const angerSteam = L.dust(16, [-0.28, 0, -0.05], [0.28, 0.5, 0.05], '#ffe9e2', 0.09, 0.0);
const bubbles = L.dust(14, [X0 + 0.32, 1.05, -3.45], [X0 + 0.48, 1.45, -3.35], '#ffffff', 0.025, 0.5);
const offPh = offPhone.g; offPh.visible = false;

// ---------- who is where ----------
const ARR = {e1: 0};
const bedLook = {top: '#7f8fc4', topShade: '#5f6ca0', collar: false, lanyard: null, buttons: false, bag: false};
const BOSSEAT = [0.1, -0.12, -8.55];
const BOSROUTE = [[0.1, -8.3], [0.05, -6.4], [-0.25, -4.2], [-1.0, -3.3], [-0.6, -1.7]];
const PH2 = [-0.25, 0.775, -2.9];
function dimasBed(T) {
  const sit = ramp(T, 17.8, 18.4) * (1 - ramp(T, 20.8, 21.8));                 // he sits up for the phone, then lies down
  const x = 0.32, y = lerp(-0.36, -0.16, sit), z = BZ - 2.46;
  const awake = ramp(T, 17.5, 17.9) * (1 - ramp(T, 21.8, 22.4));
  const breathe = Math.sin(T * 1.7) * 3 * (1 - sit);
  const phoneHeld = T >= 18.3 && T < 20.1, pk = ramp(T, 18.0, 18.7) * (1 - ramp(T, 19.88, 20.5));
  let reach;
  if (T >= 17.6 && T < 20.8) { const toPhone = [PHN[0] - 0.02, PHN[1] + 0.03, PHN[2]], toFace = [0.62, 0.66, BZ - 2.0]; reach = mix(toPhone, toFace, pk); }
  const pose = {...bedLook, face: awake > 0.5 ? 'tired' : 'tired', blink: awake < 0.5 || (T > 22.0) || ((T + 0.4) % 3.4) < 0.1, bob: 85 + breathe, lean: -3 * (1 - sit), tilt: lerp(12, 3, sit) + (awake < 0.5 ? 1.5 * Math.sin(T * 0.9) : 0), reach};
  return [[x, y, z], pose];
}

function dimasHouse(T) {
  const exitT0 = 24.15, exitT1 = 26.0, door = ramp(T, 23.75, 24.2) * (1 - ramp(T, 25.2, 25.8));
  if (T < exitT0) return [GONE, {}];
  if (T < exitT1) { const w = at(T, exitT0, exitT1), [x, z] = route([[-1.2, HZ - 2.75], [-0.6, HZ - 1.6], [0.03, HZ - 0.5]], w); return [[x, z < HZ - 0.95 ? PY : 0, z], {face: 'smirk', bag: true, ...stride(T), lean: 2, tilt: 3}]; }
  if (T < 31.55) { const j = Math.sin(T * 17) * 0.008, k = Math.sin(T * 13 + 1) * 0.008, up = ramp(T, 26.0, 26.5); return [[0.03, 0, HZ - 0.5], {face: 'smirk', bag: true, bob: 0, lean: 3, tilt: 2 * Math.sin(T * 1.6), reach: [0.09 + j, lerp(0.6, 0.78, up), HZ - 0.36 + k], reachL: [-0.03 + k, lerp(0.6, 0.78, up), HZ - 0.36 + j], blink: blinkAt(T, 0.4, 2.6)}]; }
  return [[0.03, 0, HZ - 0.5], {face: 'happy', bag: true, bob: 0, lean: 2, tilt: 4, blink: blinkAt(T, 0.3, 2.4)}];
}
function dimasOffice(T) {
  const seat = SEAT.dimas;
  if (T < 36.6) return [seat, {...typing('dimas', T, 0.3), face: 'smirk', tilt: 3 * Math.sin(T * 1.1)}];
  if (T < 31.6) { const j = Math.sin(T * 17) * 0.01, k = Math.sin(T * 13 + 1) * 0.01; return [seat, {face: 'smirk', bob: 85, lean: 2, tilt: 3, reach: [PH2[0] + 0.03 + j, PH2[1] + 0.02, PH2[2] + 0.04 + k], reachL: [PH2[0] - 0.03 + k, PH2[1] + 0.02, PH2[2] + 0.04 + j], blink: blinkAt(T, 0.4, 2.6)}]; }
  if (T < 36.6) return [seat, {face: 'smirk', bob: 85, lean: 1 + 2 * ramp(T, 33.4, 34.2), tilt: 3 + 2 * Math.sin(T * 2), blink: blinkAt(T, 0.7, 2.4)}];
  if (T < 39.0) return [seat, {face: 'smirk', bob: 85, lean: 1, tilt: 2, blink: blinkAt(T, 0.2, 2.4)}];
  if (T < 42.4) return [seat, {face: 'happy', bob: 85, lean: 2, tilt: 4 + 3 * Math.sin(T * 2.4), reach: (T > 40.3 && T < 42.0) ? [0.2 + 0.03 * Math.sin(T * 9), 1.18, -2.8] : undefined, blink: blinkAt(T, 0.5, 2.2)}];
  if (T < 47.0) return [seat, {face: 'smirk', holding: 'paper', bob: 85, lean: 2, tilt: 4 * Math.sin((T - 42.4) * 2.2), blink: blinkAt(T, 0.1, 2.4)}];
  if (T < 62.8) return [seat, {face: 'smirk', bob: 85, lean: 1, tilt: 3 * Math.sin(T * 0.8), reach: (T > 49.0 && T < 51.8) ? [0.5, 0.82 + 0.05 * Math.sin((T - 49) * 2), -2.82] : undefined, blink: blinkAt(T, 0.6, 2.3)}];
  const A = 64.4, B = 67.4, up = ramp(T, 63.3, 63.8);
  if (T < A) return [[seat[0], lerp(seat[1], 0, up), seat[2]], {face: 'happy', bag: T > 63.55, bob: lerp(85, 0, up), lean: 2, tilt: 5, blink: blinkAt(T, 0.3, 1.9)}];
  const w = at(T, A, B), [x, z] = route([[0.02, -3.2], [0.95, -3.15], [0.95, -1.0], [0.6, 3.0]], w);
  return [[x, 0, z], {face: 'happy', bag: true, ...stride(T), wave: T > 65.6 ? 28 + 14 * Math.sin(T * 15) : undefined}];
}
function bosOffice(T) {
  const redK = ramp(T, 32.38, 33.7) * (1 - ramp(T, 44, 53));
  const skin = mixHex('#cf9a6e', '#e04a34', redK);
  if (T < 31.55) return [BOSSEAT, {holding: 'none', face: 'tired', bob: 80, skin, blink: blinkAt(T, 0.5, 2.8), tilt: 2 * Math.sin(T * 0.8), reach: [KB.bos[0] - 0.1, 0.81, -7.7], reachL: [KB.bos[0] - 0.3, 0.81, -7.7]}];
  if (T < 32.9) return [BOSSEAT, {holding: 'none', face: T < 32.38 ? 'down' : 'angry', bob: 80, skin, tilt: 4 * Math.sin(T * 22) * ramp(T, 32.38, 33.0), lean: 3 * ramp(T, 32.38, 32.9), sweat: 0.2}];
  if (T < 33.1) { const up = ramp(T, 32.9, 33.1); return [[BOSSEAT[0], lerp(BOSSEAT[1], 0, up), BOSSEAT[2]], {holding: 'none', face: 'angry', bob: lerp(80, 0, up), skin, holding: 'none', lean: 4}]; }
  if (T < 35.0) { const w = at(T, 33.1, 35.0), [x, z] = route(BOSROUTE, w); return [[x, 0, z], {holding: 'none', face: 'angry', skin, ...stride(T), lean: 4, tilt: 3 * Math.sin(T * 18)}]; }
  if (T < 47.0) { const stam = (T > 34.9 && T < 37.9) ? Math.sin(T * 24) * 3 : 0; return [BOSP, {holding: 'none', face: T < 36.4 ? 'angry' : 'angry', skin, lean: 3 + stam * 0.3, tilt: 3 * Math.sin(T * 3) + stam, blink: blinkAt(T, 0.3, 2.2), sweat: 0.2 + 0.5 * ramp(T, 39, 46), reach: (T > 36.5 && T < 38.2) ? [-0.2 + 0.03 * Math.sin(T * 14), 1.35, -2.1] : undefined}]; }
  if (T < 50.1) return [BOSP, {holding: 'none', face: 'shock', skin, sweat: 0.7, tilt: 2 * Math.sin(T * 2.5), lean: 1}];
  if (T < 52.28) return [BOSP, {holding: 'none', face: 'shock', skin, sweat: 0.7, bob: -6 * Math.abs(Math.sin((T - 50.1) * 6)), tilt: 3 * Math.sin(T * 7)}];
  if (T < 54.9) return [BOSP, {holding: 'none', face: 'down', skin, sweat: 0.8, tilt: 5 + 2 * Math.sin(T * 2), lean: 2}];
  if (T < 59.0) { const n = (T - 54.9); return [BOSP, {holding: 'none', face: 'tired', skin, sweat: 0.4, bob: -(n < 1.4 ? 16 * Math.abs(Math.sin(n * 3.4)) : 0), tilt: 6 + 4 * Math.sin(n * 3.4) * (n < 1.4 ? 1 : 0.2), blink: blinkAt(T, 0.1, 2.6)}]; }
  if (T < 65.4) return [BOSP, {holding: 'none', face: T < 62.8 ? 'tired' : 'happy', skin, tilt: 3 * Math.sin(T * 1.4), blink: blinkAt(T, 0.3, 2.4), reach: (T > 60.0 && T < 61.4) ? [-0.8, 1.35, -2.3 - 0.4 * (T - 60.0)] : undefined}];
  return [BOSP, {holding: 'none', face: 'happy', skin, wave: 28 + 14 * Math.sin(T * 15), tilt: 3}];
}
function coworkerB(name, T, c) {
  const seat = SEAT[name];
  if (T < 47.34) return [seat, typing(name, T, c.off)];
  if (T < 54.0) { const peek = ramp(T, 47.34, 47.7) * (1 - ramp(T, 53.0, 54.0)); return [seat, {face: 'shock', bob: 85 + 20 * peek, lean: -2 * peek, tilt: 2 * Math.sin(T * 9 + c.off) * peek, blink: false}]; }
  if (T < c.up) return [seat, {...typing(name, T, c.off), face: 'happy'}];
  const stand = ramp(T, c.up, c.up + 0.45), bag = T > c.up + 0.2;
  if (T < c.a) return [[seat[0], lerp(seat[1], 0, stand), seat[2]], {face: 'happy', bag, bob: lerp(85, 0, stand), lean: 2 + 2 * Math.sin(T * 4 + c.off), tilt: 4, blink: blinkAt(T, c.off, 1.8)}];
  const w = at(T, c.a, c.b), [x, z] = route(c.route, w);
  return [[x, 0, z], {face: 'happy', bag, ...(w < 1 ? stride(T, c.off) : {}), wave: T > 65.6 ? 28 + 14 * Math.sin(T * 15 + c.off) : undefined}];
}
const CWB = {
  rani: {off: 1.1, up: 63.2, a: 64.0, b: 67.2, route: CW.rani.route}, budi: {off: 2.2, up: 63.5, a: 64.3, b: 67.3, route: CW.budi.route}, wulan: {off: 3.0, up: 63.3, a: 63.9, b: 67.1, route: CW.wulan.route},
};

// ---------- the world: lights, props, clock — all functions of T ----------
function world(T) {
  ghostProps();
  const inOffice = T >= CUT3 && T < CUT2, inHouse = T >= CUT1 && T < CUT3, t = T;
  const buz = buzz(T), phonePos = new THREE.Vector3();
  // phones
  drawPhone(bedPhone, bedPhoneState(T)); drawPhone(offPhone, offPhoneState(T));
  const held = T >= 18.3 && T < 20.4, pk = ramp(T, 18.0, 18.7) * (1 - ramp(T, 19.88, 20.5));
  const jit = buz * (0.0022 * Math.sin(T * 95) + 0.0015 * Math.sin(T * 61));
  if (T >= 17.6 && T < 20.8) {
    const a = mix(PHN, [0.6, 0.64, BZ - 1.98], pk); bedPhone.g.position.set(a[0], a[1], a[2]); bedPhone.g.rotation.set(pk * Math.PI / 2, lerp(0.12, Math.PI, pk), 0);
  } else { bedPhone.g.position.set(PHN[0] + jit * 2, PHN[1], PHN[2] + jit); bedPhone.g.rotation.set(0, 0.12 + buz * 0.02 * Math.sin(T * 70), 0); if (T >= 20.8 && T < CUT1) bedPhone.g.rotation.x = Math.PI; }
  if (T >= 20.8 && T < CUT1) bedPhone.g.position.y = PHN[1] + 0.003;
  bedPhone.g.getWorldPosition(phonePos);
  const scrOn = (bedPhone.key.includes('"mode":"off"')) ? 0 : 1;
  offPh.visible = inHouse && T >= 26.0;
  if (offPh.visible) { const j = Math.sin(T * 17) * 0.004; offPh.position.set(0.03, 0.78 + j, HZ - 0.34); offPh.rotation.set(Math.PI / 2, 0, 0); }
  if (inHouse) {
    sun.target.position.set(0, 0, HZ - 2); sun.position.set(3.5, 5.2, HZ + 8); sun.intensity = 2.3; sun.color.set('#ffe9c4'); moon.intensity = 0; moonB.intensity = 0; phoneLight.intensity = 0; clockLight.intensity = 0; bedBeam.material.opacity = 0; moonDust.material.opacity = 0;
    hemi.intensity = 1.0; hemi.color.set('#dcecff'); hemi.groundColor.set('#8aa870'); scene.fog.color.set('#d6e6f2'); scene.fog.density = 0.006; L.renderer.toneMappingExposure = 1.0;
    ROWS.forEach((z, i) => { rowMat[i].color.setScalar(0.04); rowLight[i].intensity = 0; }); lampLight.intensity = 0; screenGlow.intensity = 0; doorGlow.intensity = 0; beams.forEach(m => { m.material.opacity = 0; });
    ALL.forEach(p => { p.userData.lit.emissiveIntensity = 0.3; });
    doorPivot.rotation.y = -1.45 * (ramp(T, 23.75, 24.2) * (1 - ramp(T, 25.2, 25.8))); catTail.rotation.z = 0.5 * Math.sin(T * 2.4); cat.rotation.y = 0.3 + 0.15 * Math.sin(T * 0.7);
    leaves.position.set(Math.sin(T * 0.4) * 0.5, ((T * 0.08) % 0.6) * -1 + 0.3, Math.cos(T * 0.3) * 0.3); notice.visible = false; tape.visible = false; angerSteam.material.opacity = 0; return;
  }
  sun.target.position.set(0, 0, -3);
  if (!inOffice) {
    sun.intensity = 0; moon.intensity = 0; hemi.intensity = 0.5; hemi.color.set('#8fa3e8'); hemi.groundColor.set('#232a44'); moonB.intensity = 1.9;
    scene.fog.color.set('#0b1124'); scene.fog.density = 0.018; L.renderer.toneMappingExposure = 1.35;
    ROWS.forEach((z, i) => { rowMat[i].color.setScalar(0.04); rowLight[i].intensity = 0; }); lampLight.intensity = 0; screenGlow.intensity = 0; doorGlow.intensity = 0; beams.forEach(m => { m.material.opacity = 0; });
    phoneLight.intensity = (0.42 + 0.25 * buz) * scrOn; phoneLight.position.set(phonePos.x, phonePos.y + (T >= 17.6 && T < 20.8 ? 0.0 : 0.22), phonePos.z + (T >= 17.6 && T < 20.8 ? -0.12 : 0.0));
    clkOnM.visible = (Math.floor(T * 1.0) % 2) === 0; clkOffM.visible = !clkOnM.visible;
    const dayL = T < CUT1 ? 1 : 1; ALL.forEach(p => { p.userData.lit.emissiveIntensity = 0.32; });
    fanRot.rotation.y = T * 2.4; curtL.rotation.z = Math.sin(T * 0.9) * 0.035; curtR.rotation.z = Math.sin(T * 0.8 + 1) * 0.035;
    moonDust.position.set(Math.sin(T * 0.21) * 0.06, Math.sin(T * 0.17) * 0.05, 0); bedBeam.material.opacity = 0.085 + 0.015 * Math.sin(T * 0.6);
    if (T >= 20.8 && T < CUT1) { const dark = ramp(T, 21.8, 22.9); hemi.intensity = lerp(0.5, 0.38, dark); }
    notice.visible = false; tape.visible = false; angerSteam.material.opacity = 0; return;
  }
  // ---- the office, morning to evening ----
  moonB.intensity = 0; phoneLight.intensity = 0; clockLight.intensity = 0; bedBeam.material.opacity = 0; moonDust.material.opacity = 0;
  const tl = ramp(t, 62.78, 66.9);
  sun.position.set(9, lerp(6.4, 2.9, tl), -0.6); sun.intensity = lerp(2.3, 1.9, tl); sun.color.set(mixHex('#fff3df', '#ffb676', tl)); moon.intensity = 0;
  hemi.intensity = lerp(1.0, 0.85, tl); hemi.color.set(mixHex('#eaf3ff', '#ffe0bc', tl)); hemi.groundColor.set(mixHex('#8d9098', '#6d5f55', tl));
  scene.fog.color.set(mixHex('#dbe8f3', '#eccaa0', tl)); scene.fog.density = lerp(0.011, 0.013, tl); L.renderer.toneMappingExposure = 1.0;
  skyMat.day.opacity = 1; skyMat.sunset.opacity = tl; skyMat.dusk.opacity = 0;
  ROWS.forEach((z, i) => { rowMat[i].color.setScalar(1.25); rowLight[i].intensity = 1.1; });
  lampLight.intensity = 0; bulb.material.color.setScalar(0.12); screenGlow.intensity = 0; doorGlow.intensity = 0.2; exitMat.color.setScalar(1.1);
  screenMats.forEach(m => m.color.setScalar(0.92)); SC.sheet2.color.setScalar(0.92);
  beams.forEach((m, i) => { m.material.opacity = (0.045 + 0.04 * tl) * (0.8 + 0.2 * Math.sin(t * 0.7 + i)); });
  ALL.forEach(p => { p.userData.lit.emissiveIntensity = 0.3; });
  dust1.position.set(Math.sin(t * 0.21) * 0.08, Math.sin(t * 0.17) * 0.06, 0); dust1.rotation.y = t * 0.012; dust1.material.opacity = 0.5;
  // clock: 08:00 -> 18:00 time-lapse after "Dan hari itu,"
  const k = at(T, 62.78, 66.9), kk = smooth(k);
  hands.h.rotation.z = lerp(-4 * Math.PI / 3, -3 * Math.PI, kk); hands.m.rotation.z = -kk * 20 * Math.PI;
  hands.s.rotation.z = T > 62.78 && T < 66.9 ? -kk * 400 * Math.PI : -Math.floor(t) * Math.PI / 30 - ((t % 1) < 0.1 ? Math.sin((t % 1) * 31.4) * 0.05 : 0);
  // coffee steam, anger steam, galon bubbles
  steam.position.set(0.55, 0.84, -2.82); steam.material.opacity = 0.3;
  const hp = bos.position; angerSteam.position.set(hp.x, hp.y + bos.userData.half * 0 + 0.62, hp.z); angerSteam.material.opacity = 0.55 * ramp(T, 32.5, 33.4) * (1 - ramp(T, 38.5, 40)) + 0.0; angerSteam.position.y += ((T * 0.5) % 0.25);
  bubbles.position.y = (T * 0.15) % 0.3 - 0.15;
  // the notice
  const nk = out3(at(T, 60.9, 61.3)); notice.visible = nk > 0; tape.visible = nk > 0.5; notice.scale.setScalar(Math.max(0.01, nk * (1 + 0.08 * Math.sin(nk * 6))));
  if (T > 61.3) notice.rotation.z = 0.02 * Math.sin(T * 3) * 0 + 0.0;
  curtL.rotation.z = 0; curtR.rotation.z = 0;
}

// ---------- camera ----------
const punch = (t, a, over = 0.12, back = 0.5) => [[t, a, over], [t + back, -a, 0.4]];
const W_A = [
  {t: 0.0,  p: [0.95, 0.74, BZ - 2.12], l: [0.93, 0.52, BZ - 2.42]},
  {t: 2.5,  p: [0.96, 0.72, BZ - 2.08], l: [0.93, 0.52, BZ - 2.42]},
  {t: 4.3,  p: [0.95, 0.74, BZ - 2.0],  l: [0.93, 0.54, BZ - 2.45]},
  {t: 5.8,  p: [0.55, 1.2, BZ - 0.55],  l: [0.35, 0.85, BZ - 2.4]},      // pull back: the sleeping Dimas
  {t: 7.2,  p: [0.15, 1.5, BZ + 1.1],   l: [0.2, 0.85, BZ - 2.3]},
  {t: 8.8,  p: [0.2, 1.45, BZ + 0.9],   l: [0.45, 0.85, BZ - 2.35]},
  {t: 9.7,  p: [1.02, 0.77, BZ - 1.75], l: [1.14, 0.56, BZ - 2.66]},
  {t: 11.0, p: [1.13, 0.72, BZ - 2.12], l: [1.15, 0.55, BZ - 2.67]},     // "23:00" on the alarm clock
  {t: 11.5, p: [0.95, 0.72, BZ - 2.08], l: [0.93, 0.52, BZ - 2.42]},     // the phone buzzes
  {t: 13.2, p: [0.94, 0.68, BZ - 2.16], l: [0.93, 0.52, BZ - 2.44]},
  {t: 15.0, p: [0.94, 0.64, BZ - 2.2],  l: [0.93, 0.52, BZ - 2.42]},
  {t: 16.9, p: [0.94, 0.62, BZ - 2.22], l: [0.93, 0.52, BZ - 2.42]},
  {t: 17.9, p: [0.8, 1.0, BZ - 1.2],   l: [0.4, 0.98, BZ - 2.4]},      // Dimas sits up
  {t: 19.0, p: [0.5, 1.12, BZ - 0.95],  l: [0.35, 1.05, BZ - 2.4]},
  {t: 19.9, p: [0.55, 1.1, BZ - 0.95],  l: [0.4, 1.0, BZ - 2.4]},
  {t: 21.5, p: [0.4, 1.2, BZ - 0.3],    l: [0.3, 0.9, BZ - 2.4]},
  {t: 23.6, p: [0.2, 1.35, BZ + 0.5],   l: [0.2, 0.8, BZ - 2.4]},
];
const W_H = [
  {t: 23.6, p: [1.7, 1.25, HZ + 3.4],  l: [-0.3, 1.5, HZ - 3.0]},          // the house in the morning sun
  {t: 25.0, p: [1.3, 1.3, HZ + 2.7],   l: [-0.4, 1.2, HZ - 2.0]},          // follows Dimas out of the door
  {t: 26.3, p: [0.5, 1.35, HZ + 2.0],  l: [0.0, 1.2, HZ - 0.5]},
  {t: 28.0, p: [0.12, 0.9, HZ + 0.3],  l: [0.03, 0.8, HZ - 0.38]},         // macro: the reply on the phone
  {t: 29.5, p: [0.1, 0.87, HZ + 0.1],  l: [0.03, 0.8, HZ - 0.38]},
  {t: 31.4, p: [0.1, 0.87, HZ + 0.1],  l: [0.03, 0.8, HZ - 0.38]},
  {t: 32.2, p: [0.3, 1.3, HZ + 1.8],   l: [0.0, 1.2, HZ - 0.5]},
];
const W_B = [
  {t: 32.2, p: [0.0, 1.7, -2.9],     l: [0.1, 1.15, -8.5]},                // far: Pak Bos turns red
  {t: 33.2, p: [0.05, 1.65, -2.95],  l: [0.1, 1.15, -8.4]},
  {t: 34.0, p: [-0.15, 1.45, -1.5],  l: [-0.25, 1.15, -4.5]},              // backs away as he storms over
  {t: 35.0, p: [-0.4, 1.14, -0.2],   l: [-0.6, 1.1, -1.7]},
  {t: 37.8, p: [-0.45, 1.13, -0.15], l: [-0.6, 1.1, -1.7]},
  {t: 38.9, p: [-0.1, 1.0, -0.9],    l: [0.0, 0.95, -3.1]},
  {t: 40.5, p: [0.25, 1.0, -1.25],   l: [0.05, 0.95, -3.2]},
  {t: 42.4, p: [0.15, 1.0, -1.4],    l: [0.03, 0.97, -3.2]},
  {t: 46.3, p: [0.1, 1.0, -1.5],     l: [0.03, 0.97, -3.2]},
  {t: 47.5, p: [0.0, 1.45, -0.9],    l: [0.0, 1.0, -5.2]},                 // the office holds its breath
  {t: 49.6, p: [-0.1, 1.5, -1.1],    l: [-0.3, 1.0, -4.5]},
  {t: 50.3, p: [-0.45, 1.14, -0.2],  l: [-0.6, 1.1, -1.7]},
  {t: 53.5, p: [-0.42, 1.12, -0.25], l: [-0.6, 1.1, -1.7]},
  {t: 55.0, p: [-0.8, 1.15, -0.6],   l: [-0.58, 1.1, -1.7]},
  {t: 57.0, p: [-1.0, 1.2, -0.9],    l: [-0.58, 1.1, -1.7]},
  {t: 59.2, p: [-0.9, 1.25, -0.8],   l: [-0.6, 1.15, -1.7]},
  {t: 60.6, p: [-1.4, 1.5, -1.5],    l: [-2.95, 1.65, -3.7]},             // the notice
  {t: 61.8, p: [-1.6, 1.6, -2.3],    l: [-2.95, 1.68, -3.75]},
  {t: 62.8, p: [-0.7, 1.6, -0.8],    l: [0.0, 1.2, -3.5]},
  {t: 64.0, p: [0.1, 1.45, 0.9],     l: [0.0, 1.0, -3.6]},
  {t: 65.8, p: [0.05, 1.4, 2.0],     l: [0.0, 1.0, -3.4]},
  {t: 67.4, p: [0.0, 1.4, 2.3],      l: [0.0, 1.0, -3.0]},
];
const W_C = [
  {t: 67.4, p: [0.95, 0.74, BZ - 2.12], l: [0.93, 0.52, BZ - 2.42]},
  {t: 69.0, p: [0.95, 0.73, BZ - 2.1],  l: [0.93, 0.52, BZ - 2.42]},
  {t: 71.33, p: [0.95, 0.74, BZ - 2.12], l: [0.93, 0.52, BZ - 2.42]},
];
let curLook = [0, 1, -3];
function camTake(W, t, calm, shakes) {
  const [p, l] = pathAt(W, t), sw = sway(t, 0.0035 * calm); let s = [0, 0, 0];
  for (const [t0, a, len] of shakes) { const q = shake(t, t0, a, len); s = s.map((v, i) => v + q[i]); }
  camera.position.set(p[0] + sw[0] + s[0], p[1] + sw[1] + s[1], p[2] + sw[2] + s[2]); camera.lookAt(...l); curLook = l;
}
function takeA(T) {
  hideProps();
  camTake(W_A, T, (T < 4.3 || (T > 11 && T < 17)) ? 0.5 : 1, [[11.4, 0.006, 0.8], [0.15, 0.005, 0.6]]);
  crowd(T, {dimas: dimasBed(T), rani: [GONE, {}], budi: [GONE, {}], wulan: [GONE, {}], bos: [GONE, {}]});
}
function takeH(T) {
  hideProps();
  camTake(W_H, T, (T < 26 || T > 27) ? 0.5 : 1, []);
  crowd(T, {dimas: dimasHouse(T), rani: [GONE, {}], budi: [GONE, {}], wulan: [GONE, {}], bos: [GONE, {}]});
}
function takeB(T) {
  hideProps();
  camTake(W_B, T, 1, [[32.38, 0.012, 0.5], [34.92, 0.02, 0.5], [47.34, 0.008, 0.6], [50.1, 0.012, 0.5]]);
  crowd(T, {dimas: dimasOffice(T), bos: bosOffice(T), rani: coworkerB('rani', T, CWB.rani), budi: coworkerB('budi', T, CWB.budi), wulan: coworkerB('wulan', T, CWB.wulan)});
}
function takeC(T) {
  hideProps();
  camTake(W_C, T, 0.5, []);
  crowd(T, {dimas: [[0.32, -0.36, BZ - 2.46], {...bedLook, face: 'tired', blink: true, bob: 85 + Math.sin(T * 1.7) * 3, tilt: 12}], rani: [GONE, {}], budi: [GONE, {}], wulan: [GONE, {}], bos: [GONE, {}]});
}

L.play({
  seconds: DUR, fade: 0.0, captions: CAPS, world,
  shots: [
    {from: 0, to: CUT1, fade: 0.0, zoom: {start: 0.95, creep: 0, punches: [...punch(4.3, 0.06, 0.2, 0.7), ...punch(11.4, 0.08, 0.1, 0.5), ...punch(17.82, 0.07, 0.15, 0.6), ...punch(22.4, 0.05, 0.4, 0.8)]}, focusOn: () => curLook, camera: (t, k) => takeA(t)},
    {from: CUT1, to: CUT3, fade: 0.0, zoom: {start: 0.95, creep: 0.03, punches: [...punch(24.15, 0.04, 0.2, 0.6), ...punch(28.18, 0.05, 0.15, 0.5)]}, focusOn: () => curLook, camera: (t, k) => takeH(t)},
    {from: CUT3, to: CUT2, fade: 0.0, zoom: {start: 0.9, creep: 0, punches: [...punch(32.38, 0.1, 0.15, 0.6), ...punch(34.92, 0.16, 0.08, 0.5), ...punch(39.04, 0.05, 0.2, 0.6), ...punch(47.34, -0.06, 0.3, 1.0), ...punch(50.1, 0.12, 0.1, 0.5), ...punch(54.9, 0.05, 0.3, 0.8), ...punch(62.78, 0.06, 0.2, 0.8)]}, focusOn: () => curLook, camera: (t, k) => takeB(t)},
    {from: CUT2, to: DUR, fade: 0.0, zoom: {start: 0.95, creep: 0.05, punches: [...punch(69.86, 0.05, 0.1, 0.4)]}, focusOn: () => curLook, camera: (t, k) => takeC(t)},
  ],
});
