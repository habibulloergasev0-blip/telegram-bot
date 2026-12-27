import * as THREE from 'three';

/* ================= Служебное ================= */
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const choice = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const fmt = n => Math.round(n).toLocaleString('ru-RU');
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function wrapAngle(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
function turnToward(cur, target, maxStep) {
  const d = wrapAngle(target - cur);
  return cur + clamp(d, -maxStep, maxStep);
}
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1e-6;
  let t = ((px - ax) * dx + (pz - az) * dz) / len2; t = clamp(t, 0, 1);
  const cx = ax + dx * t, cz = az + dz * t;
  return Math.hypot(px - cx, pz - cz);
}
const distXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/* ================= Карта Таджикистана (сжатая, игровая) ================= */
// Регионы TJ: 01 Душанбе, 02 Согд (Худжанд), 03 Хатлон, 04 ГБАО (Памир), 05 РРП
const TOWNS = [
  { name: 'Душанбе', x: 0, z: 0, region: '01', capital: true, desc: 'столица' },
  { name: 'Худжанд', x: -850, z: -650, region: '02', desc: 'Согд' },
  { name: 'Истаравшан', x: -620, z: -430, region: '02', desc: 'Согд' },
  { name: 'Пенджикент', x: -950, z: -180, region: '02', desc: 'Согд' },
  { name: 'Турсунзаде', x: -520, z: 180, region: '05', desc: 'РРП' },
  { name: 'Варзоб', x: -180, z: -420, region: '05', desc: 'РРП • курорт' },
  { name: 'Бохтар', x: -150, z: 650, region: '03', desc: 'Хатлон' },
  { name: 'Куляб', x: 650, z: 550, region: '03', desc: 'Хатлон' },
  { name: 'Нурек', x: 380, z: 420, region: '03', desc: 'ГЭС на Вахше' },
  { name: 'Хорог', x: 1050, z: -450, region: '04', desc: 'ГБАО • Памир' },
];
const HIGHWAYS = [
  ['Душанбе', 'Варзоб'], ['Варзоб', 'Истаравшан'], ['Истаравшан', 'Худжанд'],
  ['Душанбе', 'Турсунзаде'], ['Турсунзаде', 'Пенджикент'], ['Пенджикент', 'Истаравшан'],
  ['Душанбе', 'Бохтар'], ['Бохтар', 'Куляб'], ['Душанбе', 'Нурек'], ['Нурек', 'Куляб'],
  ['Куляб', 'Хорог'],
];
const townByName = n => TOWNS.find(t => t.name === n);
const DESTINATIONS = [
  { name: 'Парк Рудаки', x: -150, z: -150, icon: '🌳' },
  { name: 'Площадь Сомони', x: 24, z: 30, icon: '👑' },
  { name: 'Базар Корвон', x: 180, z: 260, icon: '🧺' },
  { name: 'Аэропорт Душанбе', x: -380, z: 360, icon: '✈️' },
  { name: 'ТРЦ «Душанбе Молл»', x: 240, z: -190, icon: '🛍️' },
  { name: 'Автосалон TJ Motors', x: 150, z: 150, icon: '🚗' },
  { name: 'Центральный стадион', x: 320, z: 45, icon: '🏟️' },
  { name: 'Национальный музей', x: -95, z: 95, icon: '🏛️' },
  { name: 'Нурекская ГЭС', x: 380, z: 420, icon: '⚡' },
  { name: 'Бохтар', x: -150, z: 650, icon: '🏙️' },
  { name: 'Куляб', x: 650, z: 550, icon: '🏙️' },
  { name: 'Худжанд', x: -850, z: -650, icon: '🏙️' },
  { name: 'Хорог • Памир', x: 1050, z: -450, icon: '🏔️' },
  { name: 'Варзоб', x: -180, z: -420, icon: '🌲' },
  { name: 'Турсунзаде', x: -520, z: 180, icon: '🏙️' },
  { name: 'Пенджикент', x: -950, z: -180, icon: '🏙️' },
];
const CAR_MODELS = [
  { name: 'ВАЗ 2107 «Семёрка»', type: 'sedan', price: 12000, max: 33, colors: [0xd8d8d8, 0x8f1d1d, 0x274b8f] },
  { name: 'Daewoo Nexia', type: 'sedan', price: 18000, max: 37, colors: [0xe8e8e8, 0xb0b8c0, 0x31517d, 0x7d2a2a] },
  { name: 'Chevrolet Cobalt', type: 'sedan', price: 26000, max: 40, colors: [0xf2f2f2, 0xc0c6cc, 0x3a6b35] },
  { name: 'Toyota Camry', type: 'sedan', price: 45000, max: 47, colors: [0xf5f5f5, 0x222226, 0x8a8f96, 0x5d1414] },
  { name: 'Mercedes E-Class', type: 'sedan', price: 68000, max: 50, colors: [0x1c1c1f, 0xc9ccd1, 0x1d3a5f] },
  { name: 'Toyota Land Cruiser', type: 'suv', price: 120000, max: 44, colors: [0xe8e8e8, 0x232323, 0x6b7a5a] },
];
const ONLINE_NAMES = ['Азиз_TJ', 'Мадина20', 'Фирдавс_Куляб', 'Шахзод', 'Нилуфар', 'Джамшед_01', 'Сорбон', 'Зарина_TJ', 'ОлимХуджанд', 'Хуршед', 'Дилноза', 'Бахтиёр', 'Мехрбон', 'Умед_Памир', 'Сайёра', 'Тимур777'];
const CHAT_LINES = [
  'Салом, Душанбе! Кто в центр? 👋', 'Продаю Nexia, регион 01, состояние отличное!',
  'Таксист свободен, езжу по всему городу 🚕', 'Кто на Нурекскую ГЭС? Дорога супер, поехали!',
  'В Хороге на Памире красота, горы в снегу 🏔️', 'Гонка до Бохтара вечером — кто со мной?',
  'Купил Camry с номером 01 A 777 AA, красота!', 'Базар Корвон сегодня битком 🧺',
  'Выполнил доставку Душанбе → Куляб, +3200 сомони 💰', 'Салом алейкум всем из Худжанда! 🇹🇯',
  'Продам Land Cruiser, номера ГБАО 04, не битый', 'Кто в Варзоб на шашлык? 🌲🍖',
  'Новый игрок Сайёра, всем привет!', 'Осторожно, трафик на проспекте Рудаки 🚗🚗',
  'Заработал на автосалон TJ Motors за неделю!', 'Памирский тракт М41 — лучшая дорога в стране 🏔️',
];

/* ================= Состояние ================= */
const state = {
  started: false, driving: false, money: 15000, xp: 0, level: 1,
  nickname: 'Азиз_TJ', shirtColor: 0xd32f2f, online: 847,
  gameHour: 10.5, soundOn: true, missionIdx: -1, mission: null,
  missionTimer: 0, shopOpen: false, mapOpen: false,
};
let scene, camera, renderer, sun, hemi;
let playerChar = null, playerParts = null, playerYaw = 0.3;
let jumpY = 0, jumpVy = 0, walkPhase = 0;
let currentCar = null;
const cars = [], colliders = [], bots = [], flags = [];
let missionMarker = null;
let lampMat = null, headlightMat = null, rearlightMat = null;
let menuCamAngle = 0;
const keys = new Set();
const input = { gas: false, brake: false, steer: 0, handbrake: false };
const joy = { x: 0, y: 0, active: false };
const touch = { gas: false, brake: false, left: false, right: false };
let camYaw = 0.35, camPitch = 0.42, camDist = 8, lastDrag = -10, elapsed = 0;

/* ================= Three.js ================= */
renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);

scene = new THREE.Scene();
scene.background = new THREE.Color(0x87cfee);
scene.fog = new THREE.Fog(0x87cfee, 500, 1900);
camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 4000);
// Адаптация обзора под ширину экрана: в портрете расширяем FOV и отдаляем камеру
let distFactor = 1;
function applyViewport() {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = clamp(62 + (1.4 - camera.aspect) * 22, 58, 86);
  distFactor = camera.aspect < 0.75 ? 1.32 : camera.aspect < 1.1 ? 1.16 : 1;
  camera.updateProjectionMatrix();
}
applyViewport();
hemi = new THREE.HemisphereLight(0xcfe8ff, 0x5a7a4a, 0.9);
scene.add(hemi);
sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -180; sun.shadow.camera.right = 180;
sun.shadow.camera.top = 180; sun.shadow.camera.bottom = -180;
sun.shadow.camera.near = 10; sun.shadow.camera.far = 1000;
sun.shadow.bias = -0.0006;
scene.add(sun); scene.add(sun.target);

/* ================= Текстуры (canvas) ================= */
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function flagTexture() {
  return canvasTexture(300, 150, (g, w, h) => {
    g.fillStyle = '#cc0000'; g.fillRect(0, 0, w, h * 2 / 7);
    g.fillStyle = '#ffffff'; g.fillRect(0, h * 2 / 7, w, h * 3 / 7);
    g.fillStyle = '#006600'; g.fillRect(0, h * 5 / 7, w, h * 2 / 7);
    // золотая корона Таджикистана + 7 звёзд
    g.fillStyle = '#f7c117'; g.strokeStyle = '#f7c117';
    const cx = w / 2, cy = h / 2;
    g.beginPath();
    g.moveTo(cx - 34, cy + 10); g.lineTo(cx - 30, cy - 14); g.lineTo(cx - 14, cy - 2);
    g.lineTo(cx, cy - 18); g.lineTo(cx + 14, cy - 2); g.lineTo(cx + 30, cy - 14);
    g.lineTo(cx + 34, cy + 10); g.closePath(); g.fill();
    g.beginPath(); g.arc(cx, cy + 14, 26, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = 4; g.stroke();
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.32, r = 34;
      g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.55 - 4, 3.2, 0, 7); g.fill();
    }
  });
}
const LETTERS = 'ABEKMHOPCTX';
function makePlate(region, fixed) {
  let display, compact;
  if (fixed) { display = fixed; compact = fixed.replace(/[^A-Z0-9]/g, ''); }
  else {
    const l1 = choice(LETTERS.split('')), l2 = choice(LETTERS.split('')), l3 = choice(LETTERS.split(''));
    const num = String(irand(100, 999));
    compact = `${region}${l1}${num}${l2}${l3}`;
    display = `${region} ${l1} ${num} ${l2}${l3}`;
  }
  const tex = canvasTexture(512, 128, (g, w, h) => {
    g.fillStyle = '#f8f8f8'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#111'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    // флаг TJ слева
    g.fillStyle = '#cc0000'; g.fillRect(16, 14, 52, 29);
    g.fillStyle = '#ffffff'; g.fillRect(16, 43, 52, 42);
    g.fillStyle = '#006600'; g.fillRect(16, 85, 52, 29);
    g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(16, 14, 52, 100);
    g.fillStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 56px Arial'; g.fillText(compact, 272, h / 2 + 4);
    g.font = '900 34px Arial'; g.fillText('TJ', 468, 42);
    g.fillStyle = '#cc0000'; g.fillRect(444, 66, 48, 10);
    g.fillStyle = '#ffffff'; g.fillRect(444, 76, 48, 12);
    g.fillStyle = '#006600'; g.fillRect(444, 88, 48, 10);
  });
  return { tex, display };
}
function facadeTexture(base, win) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const cols = 6, rows = 7;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      g.fillStyle = Math.random() < 0.18 ? '#ffe9a3' : win;
      g.fillRect(14 + x * 40, 14 + y * 30, 26, 20);
    }
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, h - 34, w, 34); // цоколь-магазин
    g.fillStyle = 'rgba(160,225,255,.85)';
    for (let x = 0; x < 4; x++) g.fillRect(14 + x * 62, h - 28, 46, 24);
  });
}
function runwayTexture() {
  return canvasTexture(1024, 128, (g, w, h) => {
    g.fillStyle = '#33363a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff';
    for (let x = 10; x < w; x += 90) g.fillRect(x, h / 2 - 4, 55, 8);
    g.fillRect(0, 6, w, 5); g.fillRect(0, h - 11, w, 5);
    g.font = '900 72px Arial'; g.textAlign = 'center';
    g.fillText('01', 90, 92); g.fillText('19', w - 90, 92);
  });
}
function textSignTexture(text, bg, fg) {
  return canvasTexture(512, 96, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = fg; g.font = '900 44px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}
function makeLabel(text, big = false, color = '#ffd700') {
  const tex = canvasTexture(512, 96, (g, w, h) => {
    g.font = '900 40px Arial';
    const tw = Math.min(w - 30, g.measureText(text).width + 36);
    g.fillStyle = 'rgba(5,12,5,.72)';
    g.beginPath(); g.roundRect((w - tw) / 2, 12, tw, 68, 16); g.fill();
    g.strokeStyle = color; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: !big }));
  const s = big ? 46 : 24;
  sp.scale.set(s * 2.4, s * 0.45, 1);
  if (big) sp.renderOrder = 20;
  return sp;
}

/* ================= Земля, горы, река ================= */
const roadSegs = []; // {ax,az,bx,bz,w}
const dashMats = [];
function addRoad(ax, az, bx, bz, w, highway = false) {
  roadSegs.push({ ax, az, bx, bz, w });
  const len = Math.hypot(bx - ax, bz - az);
  const yaw = Math.atan2(bx - ax, bz - az);
  const mid = { x: (ax + bx) / 2, z: (az + bz) / 2 };
  if (highway) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(w + 5, 0.07, len), new THREE.MeshLambertMaterial({ color: 0x9a8a68 }));
    sh.position.set(mid.x, 0.035, mid.z); sh.rotation.y = yaw; sh.receiveShadow = true; scene.add(sh);
  }
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, len), new THREE.MeshLambertMaterial({ color: 0x3a3d40 }));
  m.position.set(mid.x, 0.07, mid.z); m.rotation.y = yaw; m.receiveShadow = true; scene.add(m);
  const step = 10;
  for (let t = step / 2; t < len; t += step) {
    const x = ax + (bx - ax) * t / len, z = az + (bz - az) * t / len;
    if (Math.hypot(x, z) < 52 && Math.abs(ax) < 500 && Math.abs(az) < 500) continue;
    dashMats.push({ x, z, yaw });
  }
}
function buildGround() {
  const geo = new THREE.PlaneGeometry(2400, 2400, 72, 72);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGreen = new THREE.Color(0x5f9e4a), cSand = new THREE.Color(0xb3a06e),
    cRock = new THREE.Color(0x8a7a63), cCity = new THREE.Color(0x7d9a68), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    tmp.copy(cGreen);
    const n = Math.sin(x * 0.045) * Math.cos(z * 0.05) * 0.5 + Math.sin((x + z) * 0.011) * 0.5;
    tmp.offsetHSL(0, 0, n * 0.035);
    if (z > 480) tmp.lerp(cSand, clamp((z - 480) / 420, 0, 0.85));
    if (x > 620) tmp.lerp(cRock, clamp((x - 620) / 380, 0, 0.9));
    if (z < -520) tmp.lerp(cRock, clamp((-520 - z) / 380, 0, 0.8));
    if (Math.abs(x) < 480 && Math.abs(z) < 480) tmp.lerp(cCity, 0.55);
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  ground.receiveShadow = true;
  scene.add(ground);
}
const rockMat = new THREE.MeshStandardMaterial({ color: 0x7d7468, roughness: 1, flatShading: true });
const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9, flatShading: true });
function mountain(x, z, r, h) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
  m.position.set(x, h / 2 - 3, z); m.rotation.y = rand(0, 6.28);
  m.castShadow = true; m.receiveShadow = true; scene.add(m);
  const capH = h * 0.34;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.36, capH, 7), snowMat);
  cap.position.set(x, h - capH / 2 - 3, z); cap.rotation.y = m.rotation.y; scene.add(cap);
}
function nearRoadOrTown(x, z, roadD, townD) {
  for (const t of TOWNS) if (Math.hypot(x - t.x, z - t.z) < townD) return true;
  for (const s of roadSegs) if (segDist(x, z, s.ax, s.az, s.bx, s.bz) < roadD) return true;
  return false;
}
function buildMountains() {
  // Памир вокруг Хорога
  for (let i = 0; i < 14; i++) {
    const a = rand(0, Math.PI * 2), d = rand(280, 460);
    const x = 1050 + Math.cos(a) * d, z = -450 + Math.sin(a) * d;
    if (x > 1170 || z < -1170 || z > 1170 || x < -1170) continue;
    if (nearRoadOrTown(x, z, 130, 240)) continue;
    mountain(x, z, rand(90, 170), rand(110, 210));
  }
  // Север и восток — Гиссарский хребет и Памир
  let placed = 0, tries = 0;
  while (placed < 46 && tries < 400) {
    tries++;
    const side = Math.random();
    let x, z;
    if (side < 0.55) { x = rand(620, 1160); z = rand(-1160, 700); }
    else if (side < 0.85) { x = rand(-1160, 500); z = rand(-1160, -560); }
    else { x = rand(-1160, -700); z = rand(-600, -200); }
    if (nearRoadOrTown(x, z, 150, 260)) continue;
    mountain(x, z, rand(80, 190), rand(70, 190));
    placed++;
  }
  // Холмы на юго-западе
  for (let i = 0; i < 8; i++) {
    const x = rand(-1150, -650), z = rand(500, 1100);
    if (nearRoadOrTown(x, z, 120, 220)) continue;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(rand(90, 160), rand(30, 60), 7),
      new THREE.MeshStandardMaterial({ color: 0x8a955f, roughness: 1, flatShading: true }));
    hill.position.set(x, 14, z); hill.rotation.y = rand(0, 6); hill.receiveShadow = true; scene.add(hill);
  }
}
const RIVER_POINTS = [
  { x: 1160, z: 180 }, { x: 820, z: 260 }, { x: 560, z: 320 }, { x: 400, z: 410 },
  { x: 300, z: 520 }, { x: 180, z: 640 }, { x: 40, z: 860 }, { x: -90, z: 1160 },
];
function buildRiverDam() {
  const waterMat = new THREE.MeshLambertMaterial({ color: 0x2f7fd0 });
  for (let i = 0; i < RIVER_POINTS.length - 1; i++) {
    const a = RIVER_POINTS[i], b = RIVER_POINTS[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const river = new THREE.Mesh(new THREE.PlaneGeometry(30, len), waterMat);
    river.geometry.rotateX(-Math.PI / 2);
    river.position.set((a.x + b.x) / 2, 0.045, (a.z + b.z) / 2);
    river.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    river.receiveShadow = true; scene.add(river);
  }
  // Озеро Нурек
  const lakeGeo = new THREE.CircleGeometry(95, 24); lakeGeo.rotateX(-Math.PI / 2);
  const lake = new THREE.Mesh(lakeGeo, waterMat);
  lake.scale.set(1.5, 1, 0.75); lake.position.set(560, 0.05, 320); lake.rotation.y = 0.5; scene.add(lake);
  // Плотина Нурекской ГЭС
  const dam = new THREE.Mesh(new THREE.BoxGeometry(200, 30, 20),
    new THREE.MeshStandardMaterial({ color: 0xb8b4ac, roughness: 0.9 }));
  dam.position.set(395, 13, 418); dam.rotation.y = Math.atan2(160, -100) + Math.PI / 2;
  dam.castShadow = true; dam.receiveShadow = true; scene.add(dam);
  colliders.push({ x: 395, z: 418, r: 55 });
  const lab = makeLabel('⚡ Нурекская ГЭС — крупнейшая в Таджикистане', true);
  lab.position.set(395, 52, 418); scene.add(lab);
  // Линии электропередач от ГЭС
  const lineMat = new THREE.LineBasicMaterial({ color: 0x222222 });
  const towerPts = [{ x: 330, z: 380 }, { x: 240, z: 480 }, { x: 120, z: 560 }];
  for (const p of towerPts) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 26, 6), new THREE.MeshLambertMaterial({ color: 0x555555 }));
    pole.position.set(p.x, 13, p.z); pole.castShadow = true; scene.add(pole);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(12, 0.6, 0.6), pole.material);
    cross.position.set(p.x, 24, p.z); scene.add(cross);
  }
  const pts = [];
  towerPts.forEach((p, i) => {
    if (!towerPts[i + 1]) return;
    const q = towerPts[i + 1];
    for (let t = 0; t <= 1.001; t += 0.1) pts.push(new THREE.Vector3(lerp(p.x, q.x, t), 24 - Math.sin(t * Math.PI) * 4, lerp(p.z, q.z, t)));
    pts.push(new THREE.Vector3(q.x, 24, q.z));
  });
  scene.add(new THREE.Line(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lineMat)));
  // Мост через Вахш на дороге Бохтар—Куляб
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(18, 2.2, 64),
    new THREE.MeshStandardMaterial({ color: 0xa9a49a, roughness: 0.9 }));
  bridge.position.set(185, 0.7, 618); bridge.rotation.y = Math.atan2(800, -100);
  bridge.castShadow = true; scene.add(bridge);
}

/* ================= Дороги ================= */
function buildRoads() {
  // Город Душанбе: сетка улиц + главные проспекты
  const grid = [-420, -280, -140, 0, 140, 280, 420];
  for (const x of grid) addRoad(x, -460, x, 460, x === 0 ? 22 : 12);
  for (const z of grid) addRoad(-460, z, 460, z, z === 0 ? 22 : 12);
  // Аэропорт
  addRoad(-140, 280, -380, 360, 12);
  // Трассы между городами
  const hw = (a, b) => { const A = townByName(a), B = townByName(b); addRoad(A.x, A.z, B.x, B.z, 15, true); };
  HIGHWAYS.forEach(([a, b]) => hw(a, b));
  addRoad(650, 550, 820, 140, 14, true); // Куляб → Памирский тракт
  addRoad(820, 140, 1050, -450, 14, true);
  addRoad(-380, 360, -520, 180, 12, true); // аэропорт → Турсунзаде
  // Разметка (инстансинг)
  const dashGeo = new THREE.PlaneGeometry(0.3, 2.4); dashGeo.rotateX(-Math.PI / 2);
  const dashes = new THREE.InstancedMesh(dashGeo, new THREE.MeshBasicMaterial({ color: 0xf5f5f5 }), dashMats.length);
  const dummy = new THREE.Object3D();
  dashMats.forEach((d, i) => {
    dummy.position.set(d.x, 0.16, d.z); dummy.rotation.set(0, d.yaw, 0); dummy.updateMatrix();
    dashes.setMatrixAt(i, dummy.matrix);
  });
  scene.add(dashes);
}

/* ================= Здания и достопримечательности ================= */
const facadeMats = [];
function buildFacades() {
  const variants = [['#d8c9a3', '#33506b'], ['#b9c6cf', '#2b4356'], ['#e3bb90', '#4a3a2c'], ['#ccd6c2', '#3a4a3a'], ['#cbb7d9', '#3d3350']];
  for (const [b, w] of variants) {
    const side = new THREE.MeshStandardMaterial({ map: facadeTexture(b, w), roughness: 0.9 });
    facadeMats.push(side);
  }
}
const roofMat = new THREE.MeshStandardMaterial({ color: 0x6b6f73, roughness: 1 });
function addBuilding(x, z, w, d, h, mat, yaw = 0, colliderR = null) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
    [mat || choice(facadeMats), mat || choice(facadeMats), roofMat, roofMat, mat || choice(facadeMats), mat || choice(facadeMats)]);
  m.position.set(x, h / 2, z); m.rotation.y = yaw;
  m.castShadow = true; m.receiveShadow = true; scene.add(m);
  colliders.push({ x, z, r: colliderR ?? Math.max(w, d) * 0.60 });
  return m;
}
function addHouse(x, z, yaw) {
  const g = new THREE.Group();
  const colors = [0xf0e2c4, 0xe8c9a8, 0xd9c9b8, 0xcfe0d8, 0xe8b8a8];
  const body = new THREE.Mesh(new THREE.BoxGeometry(11, 5.5, 9),
    new THREE.MeshStandardMaterial({ color: choice(colors), roughness: 0.95 }));
  body.position.y = 2.75; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.4, 3.6, 4),
    new THREE.MeshStandardMaterial({ color: choice([0x9c4a3a, 0x5a7a5a, 0x7a6248]), roughness: 1, flatShading: true }));
  roof.position.y = 7.3; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.78); roof.castShadow = true; g.add(roof);
  const win = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 0.15), new THREE.MeshStandardMaterial({ color: 0x2e4a63, roughness: 0.3 }));
  win.position.set(-2.4, 3.1, 4.55); g.add(win);
  const win2 = win.clone(); win2.position.x = 2.4; g.add(win2);
  g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g);
  colliders.push({ x, z, r: 7.5 });
}
const landmarkLabel = (text, x, y, z, big = true) => {
  const l = makeLabel(text, big); l.position.set(x, y, z); scene.add(l); return l;
};
function flagPole(x, z, hgt = 22, flagW = 9) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, hgt, 8),
    new THREE.MeshStandardMaterial({ color: 0xd9d9d9, metalness: 0.7, roughness: 0.4 }));
  pole.position.set(x, hgt / 2, z); pole.castShadow = true; scene.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(flagW, flagW / 2),
    new THREE.MeshBasicMaterial({ map: flagTexture(), side: THREE.DoubleSide }));
  flag.position.set(x + flagW / 2 + 0.2, hgt - flagW / 4 - 0.4, z);
  scene.add(flag); flags.push(flag);
  colliders.push({ x, z, r: 1.2 });
  return flag;
}
function buildCity() {
  buildFacades();
  const noBuildZones = [
    { x: 0, z: 0, r: 95 }, { x: -150, z: -150, r: 105 }, { x: 180, z: 260, r: 85 },
    { x: 240, z: -190, r: 80 }, { x: 150, z: 150, r: 65 }, { x: -95, z: 95, r: 45 },
    { x: 320, z: 45, r: 70 }, { x: 0, z: -120, r: 60 },
  ];
  for (let gx = -3; gx <= 3; gx++) for (let gz = -3; gz <= 3; gz++) {
    const cx = gx * 140 + 70, cz = gz * 140 + 70;
    const n = irand(2, 4);
    for (let i = 0; i < n; i++) {
      const x = cx + rand(-38, 38), z = cz + rand(-38, 38);
      if (noBuildZones.some(zn => Math.hypot(x - zn.x, z - zn.z) < zn.r)) continue;
      if (Math.abs(x) < 480 && Math.abs(z) < 480 && Math.random() < 0.12) continue; // редкие пустые кварталы
      const dCenter = Math.hypot(x, z);
      const h = rand(11, 22) + Math.max(0, 42 - dCenter * 0.07) * rand(0.5, 1.1);
      addBuilding(x, z, rand(18, 34), rand(18, 32), h, null, Math.random() < 0.5 ? 0 : Math.PI / 2);
    }
  }
  /* --- Площадь Сомони --- */
  const plazaGeo = new THREE.CircleGeometry(58, 36); plazaGeo.rotateX(-Math.PI / 2);
  const plaza = new THREE.Mesh(plazaGeo, new THREE.MeshLambertMaterial({ color: 0xd8cdb4 }));
  plaza.position.set(0, 0.19, 0); plaza.receiveShadow = true; scene.add(plaza);
  const stone = new THREE.MeshStandardMaterial({ color: 0xbfb49c, roughness: 0.85 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.85, roughness: 0.3 });
  const ped1 = new THREE.Mesh(new THREE.BoxGeometry(18, 2.2, 18), stone); ped1.position.y = 1.1; ped1.castShadow = true; scene.add(ped1);
  const ped2 = new THREE.Mesh(new THREE.BoxGeometry(10, 3.4, 10), stone); ped2.position.y = 3.9; ped2.castShadow = true; scene.add(ped2);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 7, 10), stone);
  column.position.y = 9.1; column.castShadow = true; scene.add(column);
  const figure = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.3, 4.2, 8), gold);
  figure.position.y = 14.6; scene.add(figure);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), gold); head.position.y = 17.3; scene.add(head);
  const crown = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.55, 10, 24), gold);
  crown.position.set(0, 20.2, 0.6); scene.add(crown);
  for (let i = 0; i < 7; i++) {
    const a = (i / 6 - 0.5) * 2.1;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.2, 6), gold);
    spike.position.set(Math.sin(a) * 3.6, 20.2 + Math.cos(a) * 3.6 + 0.7, 0.6);
    spike.rotation.z = -a; scene.add(spike);
  }
  colliders.push({ x: 0, z: 0, r: 11 });
  landmarkLabel('👑 Площадь Сомони', 0, 30, 0);
  flagPole(-26, -22, 30, 13); flagPole(26, -22, 30, 13);
  // Здание Администрации за площадью (смещено с проспекта Рудаки)
  addBuilding(78, -108, 95, 26, 26, null, 0, 28);
  landmarkLabel('🏛️ Администрация столицы', 78, 36, -108);
  /* --- Парк Рудаки --- */
  const parkGeo = new THREE.CircleGeometry(88, 28); parkGeo.rotateX(-Math.PI / 2);
  const park = new THREE.Mesh(parkGeo, new THREE.MeshLambertMaterial({ color: 0x3f8a35 }));
  park.position.set(-150, 0.055, -150); park.receiveShadow = true; scene.add(park);
  const statuePed = new THREE.Mesh(new THREE.BoxGeometry(5, 3.4, 5), stone);
  statuePed.position.set(-150, 1.7, -150); statuePed.castShadow = true; scene.add(statuePed);
  const bronze = new THREE.MeshStandardMaterial({ color: 0x8a6b3d, metalness: 0.6, roughness: 0.45 });
  const rBody = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.25, 3.8, 8), bronze);
  rBody.position.set(-150, 5.3, -150); scene.add(rBody);
  const rHead = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), bronze);
  rHead.position.set(-150, 7.7, -150); scene.add(rHead);
  const book = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.35, 1.2), bronze);
  book.position.set(-149.1, 6.1, -148.6); book.rotation.z = 0.4; scene.add(book);
  colliders.push({ x: -150, z: -150, r: 4.5 });
  landmarkLabel('🌳 Парк Рудаки', -150, 14, -150);
  /* --- Базар Корвон --- */
  const bazarGround = new THREE.Mesh(new THREE.PlaneGeometry(130, 110), new THREE.MeshLambertMaterial({ color: 0xc9b083 }));
  bazarGround.geometry.rotateX(-Math.PI / 2);
  bazarGround.position.set(180, 0.05, 260); bazarGround.receiveShadow = true; scene.add(bazarGround);
  const roofColors = [0xd32f2f, 0x2e7d32, 0x1565c0, 0xf9a825, 0x6a1b9a];
  let ri = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const x = 180 + i * 38, z = 260 + j * 34;
    const stall = new THREE.Mesh(new THREE.BoxGeometry(13, 3.2, 9),
      new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.95 }));
    stall.position.set(x, 1.6, z); stall.castShadow = true; scene.add(stall);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(9.5, 3.4, 4),
      new THREE.MeshStandardMaterial({ color: roofColors[ri++ % roofColors.length], roughness: 0.9, flatShading: true }));
    rf.position.set(x, 4.9, z); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.72); rf.castShadow = true; scene.add(rf);
    for (let k = 0; k < 3; k++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1, 1.8),
        new THREE.MeshStandardMaterial({ color: choice([0xff8c1a, 0x7ac74f, 0xd32f2f, 0xffe14d]), roughness: 1 }));
      crate.position.set(x + rand(-4, 4), 0.5, z + rand(5.5, 7.5)); scene.add(crate);
    }
    colliders.push({ x, z, r: 8 });
  }
  landmarkLabel('🧺 Базар Корвон', 180, 13, 260);
  flagPole(180, 205, 14, 7);
  /* --- ТРЦ Душанбе Молл --- */
  const mallMat = new THREE.MeshStandardMaterial({ color: 0x7fc4e8, roughness: 0.25, metalness: 0.3 });
  addBuilding(240, -195, 62, 40, 20, mallMat, 0, 36);
  const mallSign = new THREE.Mesh(new THREE.PlaneGeometry(34, 6.4),
    new THREE.MeshBasicMaterial({ map: textSignTexture('ДУШАНБЕ МОЛЛ', '#0d2c4d', '#ffd700') }));
  mallSign.position.set(240, 17.5, -174.8); scene.add(mallSign);
  landmarkLabel('🛍️ ТРЦ «Душанбе Молл»', 240, 27, -195);
  /* --- Автосалон TJ Motors --- */
  const showMat = new THREE.MeshStandardMaterial({ color: 0x9fd4ee, roughness: 0.2, metalness: 0.2 });
  addBuilding(155, 122, 54, 26, 9, showMat, 0, 30);
  const shopSign = new THREE.Mesh(new THREE.PlaneGeometry(38, 7),
    new THREE.MeshBasicMaterial({ map: textSignTexture('TJ MOTORS 🇹🇯', '#7a0000', '#ffd700') }));
  shopSign.position.set(155, 10.5, 135.4); scene.add(shopSign);
  landmarkLabel('🚗 Автосалон TJ Motors', 155, 16, 122);
  /* --- Национальный музей --- */
  addBuilding(-95, 88, 44, 22, 15, null, 0, 26);
  for (let i = -2; i <= 2; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 11, 8), stone);
    col.position.set(-95 + i * 8, 5.5, 100); col.castShadow = true; scene.add(col);
  }
  landmarkLabel('🏛️ Национальный музей', -95, 22, 88);
  /* --- Центральный стадион --- */
  const stad = new THREE.Mesh(new THREE.CylinderGeometry(50, 55, 13, 24), new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.9 }));
  stad.position.set(320, 6.5, 45); stad.castShadow = true; stad.receiveShadow = true; scene.add(stad);
  const fieldGeo = new THREE.CircleGeometry(42, 24); fieldGeo.rotateX(-Math.PI / 2);
  const field = new THREE.Mesh(fieldGeo, new THREE.MeshLambertMaterial({ color: 0x4da33d }));
  field.position.set(320, 13.1, 45); scene.add(field);
  colliders.push({ x: 320, z: 45, r: 52 });
  landmarkLabel('🏟️ Центральный стадион', 320, 24, 45);
  /* --- Больница и Университет --- */
  addBuilding(-250, 185, 40, 24, 20, null, Math.PI / 2, 24);
  const crossSign = new THREE.Mesh(new THREE.PlaneGeometry(8, 8),
    new THREE.MeshBasicMaterial({ map: canvasTexture(128, 128, (g) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#d32f2f';
      g.fillRect(50, 18, 28, 92); g.fillRect(18, 50, 92, 28);
    }) }));
  crossSign.position.set(-237.8, 16, 185); crossSign.rotation.y = Math.PI / 2; scene.add(crossSign);
  landmarkLabel('🏥 Больница', -250, 27, 185);
  addBuilding(-255, -60, 58, 24, 17, null, Math.PI / 2, 32);
  landmarkLabel('🎓 Университет', -255, 24, -60);
  landmarkLabel('🚓 ГУВД Душанбе', 250, 20, 57, false);
  addBuilding(252, 55, 34, 20, 14, null, 0, 20);
}
function buildAirport() {
  const rwGeo = new THREE.PlaneGeometry(240, 28); rwGeo.rotateX(-Math.PI / 2);
  const runway = new THREE.Mesh(rwGeo, new THREE.MeshBasicMaterial({ map: runwayTexture() }));
  runway.position.set(-430, 0.09, 395); runway.rotation.y = 0.55; runway.receiveShadow = true; scene.add(runway);
  addBuilding(-330, 300, 52, 20, 11, null, 0.55, 30);
  landmarkLabel('✈️ Аэропорт Душанбе (DYU)', -360, 20, 330);
  flagPole(-300, 322, 16, 8);
  // Самолёт Somon Air (упрощённо)
  const plane = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.4, metalness: 0.2 });
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 20, 12), white);
  fus.geometry.rotateX(Math.PI / 2); fus.castShadow = true; plane.add(fus);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.9, 12, 10), white);
  nose.position.z = 10; nose.scale.set(1, 1, 1.5); plane.add(nose);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(19, 0.3, 3), white);
  wing.position.set(0, 0.2, 0.5); plane.add(wing);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.6, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x1d7a3a, roughness: 0.5 }));
  tailFin.position.set(0, 2.8, -9.4); plane.add(tailFin);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.93, 1.93, 2.2, 12, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xcc2222, roughness: 0.5 }));
  stripe.geometry.rotateX(Math.PI / 2); stripe.position.z = 6.5; plane.add(stripe);
  const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 3, 8), white);
  eng.geometry.rotateX(Math.PI / 2); eng.position.set(-4.5, -1.2, 1.5); plane.add(eng);
  const eng2 = eng.clone(); eng2.position.x = 4.5; plane.add(eng2);
  plane.position.set(-395, 3.4, 348); plane.rotation.y = 0.9; scene.add(plane);
  colliders.push({ x: -395, z: 348, r: 12 });
}
function buildTown(town) {
  const isPamir = town.region === '04';
  const n = town.capital ? 0 : irand(12, 18);
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), d = rand(34, 120);
    const x = town.x + Math.cos(a) * d, z = town.z + Math.sin(a) * d;
    let bad = false;
    for (const s of roadSegs) if (segDist(x, z, s.ax, s.az, s.bx, s.bz) < 17) { bad = true; break; }
    if (bad) continue;
    if (Math.random() < 0.16) addBuilding(x, z, rand(16, 26), rand(14, 22), rand(9, 17), null, rand(-0.3, 0.3));
    else addHouse(x, z, rand(0, Math.PI * 2));
  }
  // Центральная площадь городка
  const sqGeo = new THREE.CircleGeometry(17, 20); sqGeo.rotateX(-Math.PI / 2);
  const sq = new THREE.Mesh(sqGeo, new THREE.MeshLambertMaterial({ color: 0xd8cdb4 }));
  sq.position.set(town.x, 0.13, town.z); sq.receiveShadow = true; scene.add(sq);
  if (!town.capital) flagPole(town.x - 9, town.z - 7, 15, 7.5);
  const lab = makeLabel(`🏙️ ${town.name}${isPamir ? ' • Памир 2100 м' : ''}`, true, town.capital ? '#ffd700' : '#ffffff');
  lab.position.set(town.x, town.capital ? 0 : 26, town.z);
  if (!town.capital) scene.add(lab);
  if (town.name === 'Нурек') landmarkLabel('⚡ ГЭС Нурек', town.x, 20, town.z, false);
  if (town.name === 'Варзоб') landmarkLabel('🌲 Варзоб — курорт', town.x, 18, town.z, false);
}
function buildNature() {
  const positions = [];
  // Парк Рудаки и аллеи вдоль проспекта Рудаки
  for (let i = 0; i < 42; i++) {
    const a = rand(0, Math.PI * 2), d = rand(14, 80);
    positions.push({ x: -150 + Math.cos(a) * d, z: -150 + Math.sin(a) * d });
  }
  for (let z = -430; z <= 430; z += 26) { positions.push({ x: -13.5, z }, { x: 13.5, z: z + 13 }); }
  for (let x = -430; x <= 430; x += 30) { if (Math.abs(x) > 60) positions.push({ x, z: -13.5 }); }
  let tries = 0;
  while (positions.length < 380 && tries < 5000) {
    tries++;
    const x = rand(-1120, 1120), z = rand(-1120, 1120);
    let bad = false;
    for (const s of roadSegs) if (segDist(x, z, s.ax, s.az, s.bx, s.bz) < 10) { bad = true; break; }
    if (bad) continue;
    for (const c of colliders) if (Math.hypot(x - c.x, z - c.z) < c.r + 4) { bad = true; break; }
    if (!bad) positions.push({ x, z });
  }
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.3, 2.4, 6);
  const canopyGeo = new THREE.IcosahedronGeometry(1.9, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x6b4a2c }), positions.length);
  const canopies = new THREE.InstancedMesh(canopyGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), positions.length);
  const dummy = new THREE.Object3D(); const col = new THREE.Color();
  positions.forEach((p, i) => {
    const s = rand(0.8, 1.5);
    dummy.position.set(p.x, 1.2 * s, p.z); dummy.scale.setScalar(s); dummy.rotation.set(0, rand(0, 6), 0); dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.x, (2.4 + 1.5) * s, p.z); dummy.scale.set(s, s * 0.85, s); dummy.updateMatrix();
    canopies.setMatrixAt(i, dummy.matrix);
    canopies.setColorAt(i, col.setHSL(0.29 + rand(-0.03, 0.04), rand(0.45, 0.65), rand(0.26, 0.4)));
  });
  trunks.castShadow = true; canopies.castShadow = true;
  scene.add(trunks); scene.add(canopies);
  // Фонари вдоль главных проспектов
  const lampPos = [];
  for (let z = -420; z <= 420; z += 42) { lampPos.push({ x: -12, z }, { x: 12, z: z + 21 }); }
  for (let x = -420; x <= 420; x += 42) { if (Math.abs(x) > 40) lampPos.push({ x, z: -12 }); }
  const poleGeo = new THREE.CylinderGeometry(0.09, 0.14, 5.2, 6);
  const poles = new THREE.InstancedMesh(poleGeo, new THREE.MeshLambertMaterial({ color: 0x3a4148 }), lampPos.length);
  lampMat = new THREE.MeshStandardMaterial({ color: 0xfff2c4, emissive: 0xffdf8a, emissiveIntensity: 0.15 });
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 8, 6), lampMat, lampPos.length);
  lampPos.forEach((p, i) => {
    dummy.position.set(p.x, 2.6, p.z); dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.x, 5.3, p.z); dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);
  });
  scene.add(poles); scene.add(heads);
}

/* ================= Персонаж ================= */
const skinTones = [0xf2c89b, 0xe0ac82, 0xc68863, 0x9c6644];
function makeCharacter(shirtColor, skin, pantsColor) {
  const g = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.9 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.95 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.8 });
  const mkLimb = (x, y, w, len, mat) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, 0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, w), mat);
    m.position.y = -len / 2; m.castShadow = true; pivot.add(m); g.add(pivot);
    return pivot;
  };
  const legL = mkLimb(-0.15, 0.88, 0.23, 0.88, pantsMat);
  const legR = mkLimb(0.15, 0.88, 0.23, 0.88, pantsMat);
  const armL = mkLimb(-0.42, 1.52, 0.19, 0.72, shirtMat);
  const armR = mkLimb(0.42, 1.52, 0.19, 0.72, shirtMat);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.72, 0.32), shirtMat);
  torso.position.y = 1.24; torso.castShadow = true; g.add(torso);
  const head = new THREE.Group(); head.position.y = 1.86;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), skinMat);
  skull.castShadow = true; head.add(skull);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.275, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 1 }));
  hair.position.y = 0.03; head.add(hair);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.22), new THREE.MeshStandardMaterial({ color: 0x222222 }));
  brim.position.set(0, 0.1, 0.3); head.add(brim);
  g.add(head);
  scene.add(g);
  return { group: g, legL, legR, armL, armR, head };
}
function animWalk(parts, phase, amount) {
  const s = Math.sin(phase) * 0.75 * amount;
  parts.legL.rotation.x = s; parts.legR.rotation.x = -s;
  parts.armL.rotation.x = -s * 0.8; parts.armR.rotation.x = s * 0.8;
}
function buildPlayer() {
  playerParts = makeCharacter(state.shirtColor, skinTones[0], 0x26324a);
  playerChar = playerParts.group;
  playerChar.position.set(12, 0, 48);
  playerChar.rotation.y = playerYaw;
}

/* ================= Машины ================= */
const bodyMatCache = new Map();
function bodyMat(color) {
  if (!bodyMatCache.has(color)) bodyMatCache.set(color, new THREE.MeshStandardMaterial({ color, metalness: 0.45, roughness: 0.4 }));
  return bodyMatCache.get(color);
}
const glassCarMat = new THREE.MeshStandardMaterial({ color: 0x18242e, metalness: 0.4, roughness: 0.25 });
const tireMat = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.95 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x232528, roughness: 0.8 });
const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14); wheelGeo.rotateZ(Math.PI / 2);
function makeCar(model, color, region, fixedPlate) {
  const isSuv = model.type === 'suv';
  const L = isSuv ? 4.9 : 4.5, W = isSuv ? 2.0 : 1.82;
  const g = new THREE.Group();
  const mat = bodyMat(color);
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, 0.62, L), mat);
  body.position.y = 0.58; body.castShadow = true; g.add(body);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(W * 0.96, 0.2, L * 0.26), mat);
  hood.position.set(0, 0.88, L * 0.3); hood.rotation.x = 0.1; g.add(hood);
  const cabinH = isSuv ? 0.72 : 0.56;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, cabinH, L * (isSuv ? 0.62 : 0.48)), glassCarMat);
  cabin.position.set(0, 0.9 + cabinH / 2, isSuv ? -0.2 : -0.25); cabin.castShadow = true; g.add(cabin);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W * 0.88, 0.09, L * (isSuv ? 0.64 : 0.5)), mat);
  roof.position.set(0, 0.95 + cabinH, cabin.position.z); g.add(roof);
  if (!headlightMat) {
    headlightMat = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff2b8, emissiveIntensity: 0.4 });
    rearlightMat = new THREE.MeshStandardMaterial({ color: 0xa01010, emissive: 0xff2222, emissiveIntensity: 0.35 });
  }
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.08), headlightMat);
    hl.position.set(sx * W * 0.3, 0.68, L / 2 + 0.01); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.08), rearlightMat);
    tl.position.set(sx * W * 0.3, 0.7, -L / 2 - 0.01); g.add(tl);
  }
  const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.5, 0.22, 0.06), darkMat);
  grille.position.set(0, 0.55, L / 2 + 0.01); g.add(grille);
  const plate = makePlate(region || '01', fixedPlate);
  const plateMat = new THREE.MeshBasicMaterial({ map: plate.tex });
  const pf = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.62, W * 0.62 * 0.25), plateMat);
  pf.position.set(0, 0.42, L / 2 + 0.045); g.add(pf);
  const pb = pf.clone(); pb.position.z = -L / 2 - 0.045; pb.rotation.y = Math.PI; g.add(pb);
  const wheels = [], frontPivots = [];
  const r = isSuv ? 0.42 : 0.36;
  for (const [sx, sz, front] of [[-1, 0.33, 1], [1, 0.33, 1], [-1, -0.33, 0], [1, -0.33, 0]]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * (W / 2 - 0.05), r, sz * L);
    const wm = new THREE.Mesh(wheelGeo, tireMat);
    wm.scale.setScalar(r / 0.36); wm.castShadow = true;
    pivot.add(wm); g.add(pivot); wheels.push(wm);
    if (front) frontPivots.push(pivot);
  }
  scene.add(g);
  const wrapper = {
    group: g, model: model.name, type: model.type, maxSpeed: model.max,
    plate: plate.display, wheels, frontPivots, speed: 0, mode: 'parked',
    path: null, pathIdx: 1, pathDir: 1, cruise: rand(10, 16), phase: rand(0, 6),
  };
  cars.push(wrapper);
  return wrapper;
}
function spawnCar(modelIdx, color, region, x, z, yaw, fixedPlate) {
  const model = CAR_MODELS[modelIdx % CAR_MODELS.length];
  const car = makeCar(model, color ?? choice(model.colors), region, fixedPlate);
  car.group.position.set(x, 0, z); car.group.rotation.y = yaw;
  return car;
}
function pointAlongPath(path, t) {
  // t: 0..1 по всей длине (для кольцевых — замкнут)
  let total = 0; const lens = [];
  for (let i = 0; i < path.length - 1; i++) { const l = Math.hypot(path[i + 1].x - path[i].x, path[i + 1].z - path[i].z); lens.push(l); total += l; }
  let d = t * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const f = lens[i] ? clamp(d / lens[i], 0, 1) : 0;
      return { x: lerp(path[i].x, path[i + 1].x, f), z: lerp(path[i].z, path[i + 1].z, f), seg: i, f };
    }
    d -= lens[i];
  }
  return { ...path[0], seg: 0, f: 0 };
}
function rectPath(half, flip) {
  const pts = [{ x: -half, z: -half }, { x: half, z: -half }, { x: half, z: half }, { x: -half, z: half }];
  if (flip) pts.reverse();
  pts.push({ ...pts[0] });
  return pts;
}
function toPath(names) { return names.map(n => { const t = townByName(n); return { x: t.x, z: t.z }; }); }
function buildCars() {
  // Первая машина игрока — Toyota Camry с красивым номером 01 A 777 AA
  spawnCar(3, 0xf5f5f5, '01', 19, 60, 0.12, '01 A 777 AA');
  // Припаркованные по Душанбе
  const parked = [
    [1, 0xe8e8e8, '01', 8, 110, 0], [0, 0x8f1d1d, '01', -8, -170, Math.PI],
    [2, 0xf2f2f2, '05', 132, 60, Math.PI / 2], [0, 0xd8d8d8, '01', -132, -60, -Math.PI / 2],
    [1, 0x31517d, '01', 152, 215, 0], [3, 0x222226, '01', -60, 152, -Math.PI / 2],
    [4, 0x1c1c1f, '01', 272, -100, 0], [5, 0xe8e8e8, '01', 160, 178, Math.PI / 2],
    [2, 0x3a6b35, '03', -158, 640, 0.4], [1, 0xb0b8c0, '02', -830, -620, 0.8],
    [3, 0x8a8f96, '03', 630, 530, -0.7], [5, 0x6b7a5a, '04', 1020, -420, 2.2],
    [0, 0x274b8f, '01', -266, 150, 0], [1, 0x7d2a2a, '01', 210, -132, Math.PI / 2],
  ];
  for (const [m, c, r, x, z, y] of parked) spawnCar(m, c, r, x, z, y);
  // Витрина автосалона
  spawnCar(2, 0xf9a825, '01', 128, 152, Math.PI);
  spawnCar(4, 0xc9ccd1, '01', 178, 152, Math.PI);
  // Трафик: кольцевые маршруты по Душанбе
  const paths = [
    { pts: rectPath(140, false), loop: true, region: '01', n: 3 },
    { pts: rectPath(280, true), loop: true, region: '01', n: 3 },
    { pts: toPath(['Душанбе', 'Варзоб', 'Истаравшан', 'Худжанд']), loop: false, region: '02', n: 2 },
    { pts: toPath(['Душанбе', 'Бохтар', 'Куляб']), loop: false, region: '03', n: 2 },
    { pts: toPath(['Душанбе', 'Нурек', 'Куляб']), loop: false, region: '03', n: 2 },
    { pts: toPath(['Душанбе', 'Турсунзаде', 'Пенджикент']), loop: false, region: '02', n: 2 },
    { pts: [{ x: 650, z: 550 }, { x: 820, z: 140 }, { x: 1050, z: -450 }], loop: false, region: '04', n: 1 },
    { pts: rectPath(420, false), loop: true, region: '01', n: 2 },
  ];
  let nameIdx = 0;
  for (const p of paths) {
    for (let i = 0; i < p.n; i++) {
      const mi = irand(0, 4);
      const car = makeCar(CAR_MODELS[mi], null, p.region);
      car.mode = 'traffic'; car.path = p.pts; car.loop = p.loop;
      car.cruise = rand(10, 17);
      const t = (i + rand(0.15, 0.85)) / p.n;
      const pos = pointAlongPath(p.pts, t);
      car.group.position.set(pos.x, 0, pos.z);
      const nxt = p.pts[Math.min(pos.seg + 1, p.pts.length - 1)];
      car.group.rotation.y = Math.atan2(nxt.x - pos.x, nxt.z - pos.z);
      car.pathIdx = Math.min(pos.seg + 1, p.pts.length - 1);
      car.pathDir = 1;
      // Подпись онлайн-игрока над некоторыми машинами
      if (nameIdx < 6) {
        const lab = makeLabel(ONLINE_NAMES[nameIdx], false, '#7ec8f7');
        lab.scale.set(13, 2.4, 1); lab.position.y = 3.4;
        car.group.add(lab); nameIdx++;
      }
    }
  }
}
function updateTraffic(dt) {
  const playerPos = state.driving && currentCar ? currentCar.group.position : playerChar.position;
  for (const car of cars) {
    if (car.mode !== 'traffic') continue;
    const g = car.group;
    const target = car.path[car.pathIdx];
    if (!target) continue;
    const dx = target.x - g.position.x, dz = target.z - g.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 11) {
      car.pathIdx += car.pathDir;
      if (car.loop) {
        if (car.pathIdx >= car.path.length) car.pathIdx = 1;
        if (car.pathIdx < 1) car.pathIdx = car.path.length - 1;
      } else if (car.pathIdx >= car.path.length - 1) { car.pathIdx = car.path.length - 2; car.pathDir = -1; }
      else if (car.pathIdx < 0) { car.pathIdx = 0; car.pathDir = 1; }
      continue;
    }
    const segLen = dist || 1;
    const nx = dx / segLen, nz = dz / segLen;
    // Ехать по правой полосе
    const wantX = target.x - nz * 2.4, wantZ = target.z + nx * 2.4;
    const wdx = wantX - g.position.x, wdz = wantZ - g.position.z;
    const wantYaw = Math.atan2(wdx, wdz);
    g.rotation.y = turnToward(g.rotation.y, wantYaw, 1.4 * dt);
    let targetSpeed = car.cruise;
    const angDiff = Math.abs(wrapAngle(wantYaw - g.rotation.y));
    if (angDiff > 0.5) targetSpeed = Math.min(targetSpeed, 7);
    // Тормозить перед машиной игрока
    const toPlayer = { x: playerPos.x - g.position.x, z: playerPos.z - g.position.z };
    const pd = Math.hypot(toPlayer.x, toPlayer.z);
    if (pd < 15) {
      const fx = Math.sin(g.rotation.y), fz = Math.cos(g.rotation.y);
      if ((toPlayer.x * fx + toPlayer.z * fz) / (pd || 1) > 0.5) targetSpeed = pd < 7 ? 0 : 4;
    }
    car.speed = lerp(car.speed, targetSpeed, clamp(dt * (targetSpeed > car.speed ? 0.9 : 2.2), 0, 1));
    g.position.x += Math.sin(g.rotation.y) * car.speed * dt;
    g.position.z += Math.cos(g.rotation.y) * car.speed * dt;
    const spin = car.speed * dt / 0.36;
    car.wheels.forEach(w => w.rotation.x += spin);
    car.frontPivots.forEach(p => p.rotation.y = clamp(wrapAngle(wantYaw - g.rotation.y), -0.4, 0.4));
  }
}

/* ================= Боты-пешеходы ================= */
function buildBots() {
  const loops = [
    { cx: 0, cz: 0, r: 44, n: 3 },       // вокруг площади Сомони
    { cx: -150, cz: -150, r: 52, n: 3 }, // парк Рудаки
    { cx: 180, cz: 260, r: 46, n: 2 },   // базар
    { cx: 155, cz: 165, r: 34, n: 2 },   // автосалон
  ];
  let bi = 0;
  for (const L of loops) {
    for (let i = 0; i < L.n; i++) {
      const parts = makeCharacter(choice([0x1565c0, 0x2e7d32, 0xf9a825, 0xffffff, 0x6a1b9a, 0xd32f2f]),
        choice(skinTones), choice([0x26324a, 0x3a3a3a, 0x5a4632]));
      const bot = { parts, type: 'circle', cx: L.cx, cz: L.cz, r: L.r, a: rand(0, 6.28), speed: rand(0.03, 0.055) * (Math.random() < 0.5 ? 1 : -1), phase: rand(0, 6) };
      bots.push(bot);
      if (bi < 4) {
        const lab = makeLabel(ONLINE_NAMES[6 + bi], false, '#7ec8f7');
        lab.scale.set(11, 2.1, 1); lab.position.y = 3.1; parts.group.add(lab); bi++;
      }
    }
  }
  // Гуляющие по проспекту Рудаки
  for (let i = 0; i < 4; i++) {
    const parts = makeCharacter(choice([0x00897b, 0xad1457, 0x3949ab, 0xfb8c00]), choice(skinTones), 0x333333);
    const side = i % 2 === 0 ? -13.5 : 13.5;
    bots.push({ parts, type: 'avenue', x: side, z: rand(-320, 320), dir: Math.random() < 0.5 ? 1 : -1, speed: rand(3.2, 4.4), phase: rand(0, 6) });
  }
}
function updateBots(dt) {
  for (const b of bots) {
    const g = b.parts.group;
    if (b.type === 'circle') {
      b.a += b.speed * dt;
      const x = b.cx + Math.cos(b.a) * b.r, z = b.cz + Math.sin(b.a) * b.r;
      const dirx = -Math.sin(b.a) * Math.sign(b.speed), dirz = Math.cos(b.a) * Math.sign(b.speed);
      g.position.set(x, 0, z);
      g.rotation.y = Math.atan2(dirx, dirz);
      b.phase += dt * 6;
      animWalk(b.parts, b.phase, 0.8);
    } else {
      b.z += b.dir * b.speed * dt;
      if (b.z > 360) b.dir = -1; if (b.z < -360) b.dir = 1;
      g.position.set(b.x, 0, b.z);
      g.rotation.y = b.dir > 0 ? 0 : Math.PI;
      b.phase += dt * 7;
      animWalk(b.parts, b.phase, 0.9);
    }
  }
}

/* ================= Коллизии ================= */
function resolveColliders(pos, radius) {
  for (const c of colliders) {
    const dx = pos.x - c.x, dz = pos.z - c.z;
    const d = Math.hypot(dx, dz), min = c.r + radius;
    if (d > 0.001 && d < min) {
      pos.x = c.x + dx / d * min;
      pos.z = c.z + dz / d * min;
    } else if (d <= 0.001) pos.x = c.x + min;
  }
}

/* ================= Игрок: ходьба и машина ================= */
function readInput() {
  const left = keys.has('KeyA') || keys.has('ArrowLeft') || touch.left;
  const right = keys.has('KeyD') || keys.has('ArrowRight') || touch.right;
  const fwd = keys.has('KeyW') || keys.has('ArrowUp');
  const back = keys.has('KeyS') || keys.has('ArrowDown');
  input.gas = touch.gas || fwd;
  input.brake = touch.brake || back;
  input.handbrake = keys.has('Space');
  input.steer = (joy.active ? joy.x : 0) + (right ? 1 : 0) - (left ? 1 : 0);
  input.moveX = clamp((joy.active ? joy.x : 0) + (right ? 1 : 0) - (left ? 1 : 0), -1, 1);
  input.moveY = clamp((joy.active ? joy.y : 0) + (back ? 1 : 0) - (fwd ? 1 : 0), -1, 1);
}
function updatePlayer(dt) {
  if (!state.driving) {
    const g = playerChar;
    const dir = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw));
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0));
    const move = new THREE.Vector3()
      .addScaledVector(dir, -input.moveY)
      .addScaledVector(right, input.moveX);
    const mag = clamp(move.length(), 0, 1);
    if (mag > 0.08) {
      move.normalize();
      const speed = mag > 0.92 ? 9.2 : 6.4;
      g.position.addScaledVector(move, speed * mag * dt);
      const targetYaw = Math.atan2(move.x, move.z);
      g.rotation.y = turnToward(g.rotation.y, targetYaw, dt * 10);
      walkPhase += dt * (mag > 0.92 ? 11 : 8);
      animWalk(playerParts, walkPhase, 0.55 + mag * 0.5);
    } else animWalk(playerParts, walkPhase, 0);
    // Прыжок
    if (jumpY > 0 || jumpVy > 0) {
      jumpVy -= 15 * dt; jumpY += jumpVy * dt;
      if (jumpY <= 0) { jumpY = 0; jumpVy = 0; }
    }
    g.position.y = jumpY;
    g.position.x = clamp(g.position.x, -1160, 1160);
    g.position.z = clamp(g.position.z, -1160, 1160);
    resolveColliders(g.position, 0.6);
    // Машины мягко отталкивают пешехода
    for (const car of cars) {
      const p = car.group.position;
      const d = Math.hypot(g.position.x - p.x, g.position.z - p.z);
      if (d > 0.01 && d < 2.7) {
        g.position.x = p.x + (g.position.x - p.x) / d * 2.7;
        g.position.z = p.z + (g.position.z - p.z) / d * 2.7;
      }
    }
    playerYaw = g.rotation.y;
  } else if (currentCar) {
    const car = currentCar, g = car.group;
    const maxSpeed = car.maxSpeed;
    if (input.gas) car.speed += 13 * dt * (1 - Math.max(0, car.speed) / (maxSpeed * 1.35));
    if (input.brake) {
      if (car.speed > 0.4) car.speed -= 24 * dt;
      else car.speed -= 8 * dt; // задний ход
    }
    if (input.handbrake) car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), 26 * dt);
    car.speed -= car.speed * 0.32 * dt; // сопротивление воздуха
    if (!input.gas && !input.brake && Math.abs(car.speed) < 0.25) car.speed = 0;
    car.speed = clamp(car.speed, -12, maxSpeed);
    const steer = clamp(input.steer, -1, 1);
    const speedFactor = clamp(Math.abs(car.speed) / 7, 0, 1);
    const turnRate = (input.handbrake ? 2.6 : 1.75) * speedFactor * (1 - Math.abs(car.speed) / maxSpeed * 0.42);
    if (car.speed !== 0) g.rotation.y -= steer * turnRate * dt * Math.sign(car.speed);
    car.frontPivots.forEach(p => p.rotation.y = -steer * 0.42);
    const fx = Math.sin(g.rotation.y), fz = Math.cos(g.rotation.y);
    g.position.x += fx * car.speed * dt;
    g.position.z += fz * car.speed * dt;
    g.position.x = clamp(g.position.x, -1160, 1160);
    g.position.z = clamp(g.position.z, -1160, 1160);
    const beforeX = g.position.x, beforeZ = g.position.z;
    resolveColliders(g.position, 2.1);
    if (Math.hypot(g.position.x - beforeX, g.position.z - beforeZ) > 0.4) car.speed *= 0.35;
    for (const other of cars) {
      if (other === car) continue;
      const p = other.group.position;
      const dx = g.position.x - p.x, dz = g.position.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.01 && d < 3.6) {
        g.position.x = p.x + dx / d * 3.6;
        g.position.z = p.z + dz / d * 3.6;
        car.speed *= 0.3;
      }
    }
    const spin = car.speed * dt / 0.36;
    car.wheels.forEach(w => w.rotation.x += spin);
    // Автовыравнивание камеры за машиной
    if (elapsed - lastDrag > 3.5 && Math.abs(car.speed) > 3) {
      camYaw = turnToward(camYaw, g.rotation.y, dt * 1.1);
    }
    playerYaw = g.rotation.y;
    updateEngineSound();
  }
}
function playerPos() {
  return state.driving && currentCar ? currentCar.group.position : playerChar.position;
}
function nearestCar(maxDist) {
  let best = null, bd = maxDist;
  for (const car of cars) {
    if (car === currentCar) continue;
    const p = car.group.position;
    const d = Math.hypot(playerChar.position.x - p.x, playerChar.position.z - p.z);
    if (d < bd) { bd = d; best = car; }
  }
  return best;
}
function toggleCar() {
  initAudio();
  if (!state.driving) {
    const car = nearestCar(6.5);
    if (!car) {
      jumpVy = 5.4; // прыжок, если рядом нет машины
      playBlip(520, 0.06);
      return;
    }
    currentCar = car;
    car.mode = 'player'; car.speed = 0;
    state.driving = true;
    document.body.classList.add('driving');
    playerChar.visible = false;
    camDist = 13.5; camPitch = 0.34;
    camYaw = car.group.rotation.y;
    $('carName').textContent = car.model;
    $('carPlate').textContent = car.plate + ' • TJ';
    $('speedo').classList.remove('hidden');
    $('prompt').textContent = '🅿 E — выйти из машины';
    $('prompt').classList.remove('hidden');
    showToast(`🚗 ${car.model}<br><span style="font-size:13px">${car.plate} • TJ 🇹🇯</span>`);
    playBlip(300, 0.08);
  } else {
    const car = currentCar;
    const side = new THREE.Vector3(Math.cos(car.group.rotation.y), 0, -Math.sin(car.group.rotation.y));
    playerChar.position.set(
      car.group.position.x - side.x * 2.6,
      0,
      car.group.position.z - side.z * 2.6);
    playerChar.rotation.y = car.group.rotation.y;
    playerChar.visible = true;
    car.mode = 'parked'; car.speed = 0;
    currentCar = null;
    state.driving = false;
    document.body.classList.remove('driving');
    camDist = 8; camPitch = 0.42;
    $('speedo').classList.add('hidden');
    $('prompt').classList.add('hidden');
    if (engineOsc) { engineGain.gain.value = 0; }
    playBlip(240, 0.08);
  }
}

/* ================= Камера ================= */
const camTargetPos = new THREE.Vector3();
function updateCamera(dt) {
  const p = playerPos();
  const dist = (state.driving ? camDist : Math.min(camDist, 9)) * distFactor;
  const cx = p.x - Math.sin(camYaw) * Math.cos(camPitch) * dist;
  const cz = p.z - Math.cos(camYaw) * Math.cos(camPitch) * dist;
  const cy = Math.max(1.4, p.y + 1.8 + Math.sin(camPitch) * dist);
  camTargetPos.set(cx, cy, cz);
  const k = 1 - Math.exp(-dt * 7);
  camera.position.lerp(camTargetPos, k);
  if (camera.position.distanceTo(camTargetPos) > 60) camera.position.copy(camTargetPos);
  camera.lookAt(p.x, (p.y || 0) + 1.7, p.z);
}
function resetCameraBehind() {
  const p = playerPos();
  camYaw = state.driving && currentCar ? currentCar.group.rotation.y : playerChar.rotation.y;
  camPitch = state.driving ? 0.34 : 0.42;
  lastDrag = elapsed;
}

/* ================= Небо и время ================= */
const skyDay = new THREE.Color(0x87cfee), skyNight = new THREE.Color(0x0a1026),
  skyDawn = new THREE.Color(0xff9a5c), _sky = new THREE.Color();
function updateSky(dt) {
  if (state.started) state.gameHour = (state.gameHour + dt / 140) % 24;
  const h = state.gameHour;
  const t = (h - 6) / 12; // 0 рассвет … 1 закат
  const dayF = (h > 5.5 && h < 19) ? clamp(Math.sin(t * Math.PI), 0, 1) : 0;
  if (h < 5.5 || h > 19.5) _sky.copy(skyNight);
  else if (h < 8 || h > 16.5) _sky.lerpColors(skyDawn, skyDay, dayF * 1.6 - 0.15);
  else _sky.copy(skyDay);
  if (h >= 19.5 && h < 21) _sky.lerpColors(skyDawn, skyNight, (h - 19.5) / 1.5);
  if (h >= 4.5 && h < 5.5) _sky.lerpColors(skyNight, skyDawn, h - 4.5);
  scene.background.copy(_sky);
  scene.fog.color.copy(_sky);
  const p = playerPos();
  const sunX = Math.cos(t * Math.PI) * 420, sunY = Math.max(26, Math.sin(t * Math.PI) * 430);
  sun.position.set(p.x + sunX, sunY, p.z + 190);
  sun.target.position.set(p.x, 0, p.z);
  sun.target.updateMatrixWorld();
  sun.intensity = 0.12 + dayF * 1.55;
  sun.color.setHSL(0.1, dayF < 0.35 && dayF > 0 ? 0.7 : 0.15, 0.96);
  hemi.intensity = 0.32 + dayF * 0.65;
  const night = 1 - dayF;
  if (lampMat) lampMat.emissiveIntensity = 0.15 + night * 2.2;
  if (headlightMat) headlightMat.emissiveIntensity = 0.4 + night * 2.4;
  if (rearlightMat) rearlightMat.emissiveIntensity = 0.35 + night * 1.4;
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  $('clockVal').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  $('timeBtn').textContent = dayF > 0.25 ? '🌙' : '☀️';
}

/* ================= Работа / задания ================= */
const JOB_TYPES = ['🚕 Такси', '📦 Доставка', '🤝 Встреча', '🗺️ Экскурсия', '🚗 Перегон авто'];
function buildMissionMarker() {
  missionMarker = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 46, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.y = 23; missionMarker.add(beam);
  const ringGeo = new THREE.TorusGeometry(4.4, 0.35, 8, 28); ringGeo.rotateX(Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffd700 }));
  ring.position.y = 0.5; missionMarker.add(ring);
  missionMarker.userData.ring = ring;
  missionMarker.userData.beam = beam;
  scene.add(missionMarker);
}
function newMission() {
  state.missionIdx++;
  const p = playerPos();
  let dest = null;
  for (let tries = 0; tries < 30; tries++) {
    const cand = state.missionIdx < 9 ? DESTINATIONS[state.missionIdx % DESTINATIONS.length] : choice(DESTINATIONS);
    if (Math.hypot(cand.x - p.x, cand.z - p.z) > 90) { dest = cand; break; }
    if (tries === 29) dest = cand;
  }
  const d = Math.hypot(dest.x - p.x, dest.z - p.z);
  const reward = Math.round((250 + d * 1.6) / 10) * 10;
  state.mission = {
    dest, type: JOB_TYPES[state.missionIdx % JOB_TYPES.length],
    reward, totalDist: d,
  };
  missionMarker.position.set(dest.x, 0, dest.z);
  missionMarker.visible = true;
  missionMarker.children.forEach(c => { if (c.isSprite) missionMarker.remove(c); });
  const lab = makeLabel(`${dest.icon || '📍'} ${dest.name}`, true);
  lab.scale.set(30, 5.6, 1); lab.position.y = 12;
  missionMarker.add(lab);
  $('missionTitle').textContent = '💼 Работа: ' + state.mission.type;
  $('missionDest').textContent = `${dest.icon || '📍'} ${dest.name}`;
  $('missionReward').textContent = '+' + fmt(reward) + ' сомони';
  addChat('', `🚕 Новая работа: ${state.mission.type} → ${dest.name}. Награда ${fmt(reward)} сомони`, true);
}
function updateMission(dt) {
  if (!state.mission || !missionMarker.visible) return;
  const p = playerPos();
  const d = Math.hypot(state.mission.dest.x - p.x, state.mission.dest.z - p.z);
  $('missionDist').textContent = d >= 1000 ? (d / 1000).toFixed(1) + ' км' : Math.round(d) + ' м';
  missionMarker.userData.ring.scale.setScalar(1 + Math.sin(elapsed * 4) * 0.13);
  missionMarker.userData.beam.material.opacity = 0.26 + Math.sin(elapsed * 3) * 0.08;
  if (d < 15) {
    const reward = state.mission.reward;
    state.money += reward;
    state.xp += Math.max(20, Math.round(reward / 12));
    missionMarker.visible = false;
    state.mission = null;
    showToast(`✅ Работа выполнена!<br>+${fmt(reward)} сомони 💰`);
    addChat('', `💰 ${state.nickname} заработал(а) ${fmt(reward)} сомони на работе`, true);
    playCoin();
    updateMoneyHUD();
    setTimeout(() => { if (state.started) newMission(); }, 2600);
  }
}

/* ================= Карта (миникарта + большая) ================= */
function worldToMap(x, z, W) { return [(x + 1200) / 2400 * W, (z + 1200) / 2400 * W]; }
function drawMap(ctx, W, big) {
  ctx.clearRect(0, 0, W, W);
  const grad = ctx.createLinearGradient(0, 0, W, W);
  grad.addColorStop(0, '#6da653'); grad.addColorStop(0.55, '#7fa65e'); grad.addColorStop(1, '#a08b57');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, W);
  // Горы на востоке и севере
  ctx.fillStyle = 'rgba(138,122,99,.75)';
  for (let i = 0; i < 26; i++) {
    const a = -1.35 + i * 0.11;
    const x = W * 0.5 + Math.cos(a) * W * 0.47, y = W * 0.5 + Math.sin(a) * W * 0.47;
    ctx.beginPath(); ctx.moveTo(x - W * 0.035, y + W * 0.02); ctx.lineTo(x, y - W * 0.05); ctx.lineTo(x + W * 0.035, y + W * 0.02); ctx.closePath(); ctx.fill();
  }
  // Река Вахш
  ctx.strokeStyle = '#3a8fd9'; ctx.lineWidth = Math.max(2, W * 0.009);
  ctx.beginPath();
  RIVER_POINTS.forEach((p, i) => { const [x, y] = worldToMap(p.x, p.z, W); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.stroke();
  // Дороги-трассы
  ctx.strokeStyle = 'rgba(245,245,245,.85)'; ctx.lineWidth = Math.max(1.4, W * 0.006);
  ctx.beginPath();
  for (const s of roadSegs) {
    if (Math.abs(s.ax) > 500 && Math.abs(s.az) > 500 && Math.abs(s.bx) > 500) { /* трассы ниже */ }
    const [x1, y1] = worldToMap(s.ax, s.az, W), [x2, y2] = worldToMap(s.bx, s.bz, W);
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  }
  ctx.stroke();
  // Города
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const t of TOWNS) {
    const [x, y] = worldToMap(t.x, t.z, W);
    if (t.capital) {
      ctx.fillStyle = '#ffd700'; ctx.beginPath(); ctx.arc(x, y, Math.max(5, W * 0.016), 0, 7); ctx.fill();
      ctx.strokeStyle = '#7a0000'; ctx.lineWidth = 2; ctx.stroke();
    } else {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, Math.max(3.5, W * 0.010), 0, 7); ctx.fill();
      ctx.strokeStyle = '#c62828'; ctx.lineWidth = 2; ctx.stroke();
    }
    if (big || W > 140) {
      ctx.font = `900 ${Math.max(9, W * 0.024)}px Arial`;
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.fillText(t.name, x + 1, y - W * 0.028 + 1);
      ctx.fillStyle = '#fff';
      ctx.fillText(t.name, x, y - W * 0.028);
    }
  }
  // Достопримечательности столицы (только большая карта)
  if (big) {
    ctx.font = `700 ${W * 0.019}px Arial`;
    for (const d of DESTINATIONS.slice(0, 8)) {
      const [x, y] = worldToMap(d.x, d.z, W);
      ctx.fillStyle = '#4fc3f7'; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(d.name.split(' ')[0], x, y + 13);
    }
  }
  // Цель задания — звезда
  if (state.mission) {
    const [x, y] = worldToMap(state.mission.dest.x, state.mission.dest.z, W);
    const r = (Math.max(7, W * 0.02)) * (1 + Math.sin(elapsed * 5) * 0.18);
    ctx.fillStyle = '#ffd700'; ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // Игрок — стрелка по курсу
  const p = playerPos();
  const [px, py] = worldToMap(p.x, p.z, W);
  const yaw = state.driving && currentCar ? currentCar.group.rotation.y : playerChar.rotation.y;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const ang = Math.atan2(fx, -fz);
  ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
  ctx.fillStyle = '#2962ff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -Math.max(8, W * 0.026)); ctx.lineTo(Math.max(5, W * 0.016), Math.max(6, W * 0.02)); ctx.lineTo(-Math.max(5, W * 0.016), Math.max(6, W * 0.02)); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
  // Север
  ctx.fillStyle = 'rgba(204,0,0,.9)';
  ctx.beginPath(); ctx.arc(W - W * 0.055, W * 0.055, Math.max(9, W * 0.026), 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.max(10, W * 0.028)}px Arial`;
  ctx.fillText('С', W - W * 0.055, W * 0.055 + 1);
}

/* ================= HUD, тосты, чат ================= */
function updateMoneyHUD() {
  $('moneyVal').textContent = fmt(state.money);
  const lvl = Math.floor(state.xp / 500) + 1;
  state.level = lvl;
  $('levelVal').textContent = 'Ур. ' + lvl;
  $('xpBar').style.width = (5 + (state.xp % 500) / 500 * 95) + '%';
  $('shopMoney').textContent = fmt(state.money);
}
let toastTimer = null;
function showToast(html) {
  const t = $('toast');
  t.innerHTML = html; t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 3200);
}
function addChat(name, text, system = false) {
  const list = $('chatList');
  const div = document.createElement('div');
  if (system) { div.className = 'sys'; div.textContent = text; }
  else div.innerHTML = `<span class="nm">${esc(name)}:</span> ${esc(text)}`;
  list.appendChild(div);
  while (list.children.length > 40) list.removeChild(list.firstChild);
  list.scrollTop = list.scrollHeight;
}
function scheduleBotChat() {
  setTimeout(() => {
    if (state.started) {
      const name = choice(ONLINE_NAMES);
      addChat(name, choice(CHAT_LINES));
      if (Math.random() < 0.3) {
        setTimeout(() => state.started && addChat(choice(ONLINE_NAMES), choice(['Согласен! 👍', 'Поехали вместе 🚕', 'Круто! 🇹🇯', 'Я уже в пути!', 'Салом! 👋'])), 2200);
      }
    }
    scheduleBotChat();
  }, rand(6500, 13000));
}
function renderUsers() {
  const list = $('usersList');
  const myPlate = (currentCar ? currentCar.plate : '01 A 777 AA');
  let html = `<div>🟢 <b>${esc(state.nickname)} (вы)</b> — Ур. ${state.level} • <span class="u-plate">${myPlate} TJ</span></div>`;
  for (let i = 0; i < 12; i++) {
    const name = ONLINE_NAMES[i % ONLINE_NAMES.length];
    const plate = makePlate(['01', '02', '03', '04', '05'][i % 5]).display;
    html += `<div>🟢 ${esc(name)} — Ур. ${irand(2, 28)} • <span class="u-plate">${plate} TJ</span> • ${choice(['🚕 такси', '📦 доставка', '🚗 свободно', '🏠 дома'])} • ${irand(12, 90)} мс</div>`;
  }
  list.innerHTML = html;
}

/* ================= Автосалон ================= */
const SHOP_MODELS = [0, 1, 2, 3, 5]; // индексы в CAR_MODELS
let shopSlot = 0;
function renderShop() {
  const wrap = $('shopCars');
  wrap.innerHTML = '';
  $('shopMoney').textContent = fmt(state.money);
  for (const mi of SHOP_MODELS) {
    const m = CAR_MODELS[mi];
    const row = document.createElement('div');
    row.className = 'shop-car';
    row.innerHTML = `
      <div class="car-emoji">${m.type === 'suv' ? '🚙' : '🚗'}</div>
      <div class="car-info">
        <div class="car-name">${m.name}</div>
        <div class="car-desc">Макс. скорость ${Math.round(m.max * 3.6)} км/ч • Номера TJ, регион 01</div>
      </div>
      <button class="buy-btn" ${state.money < m.price ? 'disabled' : ''}>${fmt(m.price)} сомони</button>`;
    row.querySelector('.buy-btn').addEventListener('click', () => buyCar(mi));
    wrap.appendChild(row);
  }
}
function buyCar(mi) {
  const m = CAR_MODELS[mi];
  if (state.money < m.price) { showToast('💸 Не хватает сомони! Выполняйте работы — такси и доставка.'); return; }
  initAudio();
  state.money -= m.price;
  shopSlot++;
  const x = 128 + (shopSlot % 4) * 17, z = 152 + Math.floor(shopSlot / 4) * 12;
  const car = spawnCar(mi, null, '01', x, z, Math.PI);
  updateMoneyHUD(); renderShop(); renderUsers();
  showToast(`🎉 Вы купили ${m.name}!<br><span style="font-size:13px">Номер: ${car.plate} • TJ 🇹🇯<br>Машина стоит рядом с салоном</span>`);
  addChat('', `🚗 ${state.nickname} купил(а) ${m.name} (${car.plate} TJ) в TJ Motors!`, true);
  playCoin();
}
function openShop() {
  state.shopOpen = true;
  renderShop();
  $('shopPanel').classList.remove('hidden');
}
function closeShop() {
  state.shopOpen = false;
  $('shopPanel').classList.add('hidden');
}

/* ================= Большая карта и телепорт ================= */
function teleportCost(x, z) {
  const p = playerPos();
  const d = Math.hypot(x - p.x, z - p.z);
  return Math.round(clamp(d * 0.5, 120, 2200) / 10) * 10;
}
function doTeleport(x, z, label) {
  const cost = teleportCost(x, z);
  if (state.money < cost) { showToast(`💸 Телепорт стоит ${fmt(cost)} сомони — не хватает денег`); return false; }
  state.money -= cost;
  updateMoneyHUD();
  const tx = clamp(x, -1150, 1150), tz = clamp(z, -1150, 1150);
  if (state.driving && currentCar) {
    currentCar.group.position.set(tx, 0, tz);
    camYaw = currentCar.group.rotation.y;
  } else {
    playerChar.position.set(tx, 0, tz);
    camYaw = playerChar.rotation.y;
  }
  resolveColliders(playerPos(), state.driving ? 2.1 : 0.6);
  showToast(`🗺️ Телепорт: ${label}<br><span style="font-size:13px">-${fmt(cost)} сомони</span>`);
  playBlip(700, 0.12);
  return true;
}
function renderTownChips() {
  const wrap = $('townChips');
  wrap.innerHTML = '';
  for (const t of TOWNS) {
    const b = document.createElement('button');
    b.className = 'town-chip';
    b.textContent = `${t.name} • ${fmt(teleportCost(t.x, t.z))} сом.`;
    b.addEventListener('click', () => { if (doTeleport(t.x, t.z, t.name)) closeMap(); });
    wrap.appendChild(b);
  }
}
function openMap() {
  state.mapOpen = true;
  $('mapOverlay').classList.remove('hidden');
  renderTownChips();
  drawMap($('bigMap').getContext('2d'), 640, true);
}
function closeMap() {
  state.mapOpen = false;
  $('mapOverlay').classList.add('hidden');
}

/* ================= Звук ================= */
let audioCtx = null, engineOsc = null, engineGain = null;
function initAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = audioCtx.createOscillator();
    engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 55;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = audioCtx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(audioCtx.destination);
    engineOsc.start();
  } catch (e) { /* звук недоступен */ }
}
function updateEngineSound() {
  if (!engineOsc || !state.soundOn || !state.driving || !currentCar) {
    if (engineGain) engineGain.gain.value = 0;
    return;
  }
  const sp = Math.abs(currentCar.speed);
  engineOsc.frequency.value = 52 + sp * 4.2 + (input.gas ? 16 : 0);
  engineGain.gain.value = 0.045 + clamp(sp / currentCar.maxSpeed, 0, 1) * 0.05;
}
function playBlip(freq, dur) {
  if (!audioCtx || !state.soundOn) return;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.14, audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
}
function playCoin() {
  playBlip(880, 0.12);
  setTimeout(() => playBlip(1320, 0.2), 110);
}

/* ================= Управление (мобильное + клавиатура) ================= */
function bindHold(el, set) {
  const on = e => { e.preventDefault(); initAudio(); set(true); el.classList.add('pressed'); };
  const off = e => { e.preventDefault(); set(false); el.classList.remove('pressed'); };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointerleave', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('contextmenu', e => e.preventDefault());
}
function bindControls() {
  bindHold($('pedalGas'), v => touch.gas = v);
  bindHold($('pedalBrake'), v => touch.brake = v);
  bindHold($('steerLeft'), v => touch.left = v);
  bindHold($('steerRight'), v => touch.right = v);
  $('actionBtn').addEventListener('pointerdown', e => {
    e.preventDefault(); initAudio();
    if (state.started && !state.shopOpen && !state.mapOpen) toggleCar();
  });
  // Джойстик
  const joyEl = $('joystick'), knob = $('joyKnob');
  let joyId = null;
  const joyMove = e => {
    const r = joyEl.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy), max = 46;
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    joy.x = dx / max; joy.y = dy / max; joy.active = true;
  };
  const joyReset = () => {
    joyId = null; joy.x = 0; joy.y = 0; joy.active = false;
    knob.style.transform = 'translate(-50%,-50%)';
  };
  joyEl.addEventListener('pointerdown', e => {
    e.preventDefault(); initAudio();
    joyId = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e);
  });
  joyEl.addEventListener('pointermove', e => { if (e.pointerId === joyId) joyMove(e); });
  joyEl.addEventListener('pointerup', joyReset);
  joyEl.addEventListener('pointercancel', joyReset);
  // Камера: свайп по холсту / мышь
  let dragId = null, lastX = 0, lastY = 0;
  const dom = renderer.domElement;
  dom.addEventListener('pointerdown', e => {
    dragId = e.pointerId; lastX = e.clientX; lastY = e.clientY; initAudio();
  });
  dom.addEventListener('pointermove', e => {
    if (e.pointerId !== dragId) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    camYaw += dx * 0.0052;
    camPitch = clamp(camPitch + dy * 0.004, 0.06, 1.15);
    lastDrag = elapsed;
  });
  const endDrag = e => { if (e.pointerId === dragId) dragId = null; };
  dom.addEventListener('pointerup', endDrag);
  dom.addEventListener('pointercancel', endDrag);
  dom.addEventListener('wheel', e => {
    camDist = clamp(camDist + Math.sign(e.deltaY) * 1.6, 5, 30);
  }, { passive: true });
  // Клавиатура
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    initAudio();
    if (e.code === 'KeyE' && state.started && !state.shopOpen) toggleCar();
    if (e.code === 'KeyC') resetCameraBehind();
    if (e.code === 'KeyM') state.mapOpen ? closeMap() : openMap();
    if (e.code === 'Space' && !state.driving && state.started && jumpY === 0) jumpVy = 5.4;
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  document.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight);
    applyViewport();
  });
  addEventListener('orientationchange', () => setTimeout(() => {
    renderer.setSize(innerWidth, innerHeight);
    applyViewport();
  }, 60));
}
function bindUI() {
  document.querySelectorAll('.color-dot').forEach(d => {
    d.addEventListener('click', () => {
      document.querySelectorAll('.color-dot').forEach(x => x.classList.remove('selected'));
      d.classList.add('selected');
      state.shirtColor = parseInt(d.dataset.color);
      if (playerParts) {
        playerParts.group.children.forEach(() => {});
      }
    });
  });
  $('camBtn').addEventListener('click', resetCameraBehind);
  $('mapBtn').addEventListener('click', () => state.mapOpen ? closeMap() : openMap());
  $('closeMapBtn').addEventListener('click', closeMap);
  $('usersBtn').addEventListener('click', () => { renderUsers(); $('usersPanel').classList.toggle('hidden'); });
  $('chatBtn').addEventListener('click', () => $('chatPanel').classList.toggle('hidden'));
  $('helpBtn').addEventListener('click', () => $('helpOverlay').classList.remove('hidden'));
  $('closeHelpBtn').addEventListener('click', () => $('helpOverlay').classList.add('hidden'));
  $('helpOkBtn').addEventListener('click', () => $('helpOverlay').classList.add('hidden'));
  $('soundBtn').addEventListener('click', () => {
    state.soundOn = !state.soundOn;
    $('soundBtn').textContent = state.soundOn ? '🔊' : '🔇';
    if (!state.soundOn && engineGain) engineGain.gain.value = 0;
    initAudio();
  });
  $('timeBtn').addEventListener('click', () => {
    const h = state.gameHour;
    state.gameHour = (h > 6 && h < 19) ? 21.6 : 10.5;
    showToast(state.gameHour > 19 ? '🌙 Ночь в Таджикистане' : '☀️ Утро в Душанбе');
  });
  document.querySelectorAll('[data-close]').forEach(b => {
    b.addEventListener('click', () => $(b.dataset.close).classList.add('hidden'));
  });
  $('shopBtn').addEventListener('click', () => { initAudio(); openShop(); });
  $('closeShopBtn').addEventListener('click', closeShop);
  $('chatForm').addEventListener('submit', e => {
    e.preventDefault();
    const inp = $('chatInput');
    const text = inp.value.trim();
    if (!text) return;
    addChat(state.nickname, text);
    inp.value = '';
    if (/салом|привет|здравств/i.test(text)) {
      setTimeout(() => state.started && addChat(choice(ONLINE_NAMES), choice(['Салом! 👋', 'Салом алейкум! 🇹🇯', 'Привет! Как дела?'])), 1400);
    }
  });
  // Клик по большой карте — телепорт в точку
  $('bigMap').addEventListener('click', e => {
    const canvas = $('bigMap');
    const r = canvas.getBoundingClientRect();
    const wx = ((e.clientX - r.left) / r.width - 0.5) * 2400;
    const wz = ((e.clientY - r.top) / r.height - 0.5) * 2400;
    if (doTeleport(wx, wz, 'выбранная точка')) closeMap();
  });
  $('playBtn').addEventListener('click', startGame);
}
function startGame() {
  if (state.started) return;
  initAudio();
  const nick = $('nicknameInput').value.trim().replace(/\s+/g, '_');
  state.nickname = nick || 'Player_TJ';
  // Перекрашиваем торс персонажа в выбранный цвет
  if (playerParts) {
    const shirtMat = playerParts.armL.children[0].material;
    shirtMat.color.setHex(state.shirtColor);
    playerParts.armR.children[0].material = shirtMat;
    playerParts.group.children.forEach(ch => {
      if (ch.geometry && ch.geometry.type === 'BoxGeometry' && ch.material === shirtMat) { /* торс уже перекрашен */ }
    });
  }
  $('menuScreen').classList.add('hidden');
  const loading = $('loadingScreen');
  loading.classList.remove('hidden');
  const steps = [
    'Загрузка карты Душанбе…', 'Расстановка машин с номерами TJ…',
    'Подключение к серверу «Таджикистан #1»…', 'Загрузка Памира и Нурекской ГЭС…', 'Готово! Салом, Душанбе! 🇹🇯',
  ];
  let p = 0;
  const iv = setInterval(() => {
    p = Math.min(100, p + rand(14, 30));
    $('loadBar').style.width = p + '%';
    $('loadText').textContent = steps[Math.min(steps.length - 1, Math.floor(p / 25))];
    if (p >= 100) {
      clearInterval(iv);
      loading.classList.add('hidden');
      $('hud').classList.remove('hidden');
      state.started = true;
      resetCameraBehind();
      updateMoneyHUD();
      renderUsers();
      newMission();
      showToast(`🇹🇯 Салом, ${esc(state.nickname)}!<br><span style="font-size:13px">Подойдите к белой Camry (01 A 777 AA) и нажмите E</span>`);
      addChat('', `🟢 ${state.nickname} зашёл на сервер Таджикистан #1`, true);
      setTimeout(() => state.started && addChat('Азиз_TJ', 'Салом! Добро пожаловать в Таджикистан 🇹🇯'), 1800);
      setTimeout(() => state.started && $('chatPanel').classList.remove('hidden'), 400);
      scheduleBotChat();
    }
  }, 240);
}

/* ================= Главный цикл ================= */
let mapTimer = 0, hudTimer = 0, onlineTimer = 0, shopCheckTimer = 0;
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  readInput();
  if (!state.shopOpen && !state.mapOpen) updatePlayer(dt);
  else if (engineGain) engineGain.gain.value = 0;
  updateTraffic(dt);
  updateBots(dt);
  updateMission(dt);
  // Флаги Таджикистана развеваются
  flags.forEach((f, i) => { f.rotation.y = Math.sin(elapsed * 1.6 + i * 1.3) * 0.16; });
  updateSky(dt);
  if (state.started) {
    updateCamera(dt);
    // Подсказка сесть в машину / магазин
    shopCheckTimer += dt;
    if (shopCheckTimer > 0.15) {
      shopCheckTimer = 0;
      const p = playerPos();
      const nearShop = Math.hypot(p.x - 185, p.z - 150) < 32;
      $('shopBtn').classList.toggle('hidden', !nearShop);
      if (!state.driving) {
        const car = nearestCar(6.5);
        if (car) {
          $('prompt').textContent = `🚗 E — сесть: ${car.model} • ${car.plate} TJ`;
          $('prompt').classList.remove('hidden');
          $('actionBtn').textContent = '🚗';
        } else {
          $('prompt').classList.add('hidden');
          $('actionBtn').textContent = '⬆';
        }
      }
      if (state.driving) { $('actionBtn').textContent = '🅿'; }
    }
    if (state.driving && currentCar) {
      $('speedVal').textContent = Math.round(Math.abs(currentCar.speed) * 3.6);
    }
    mapTimer += dt;
    if (mapTimer > 0.12) {
      mapTimer = 0;
      drawMap($('minimap').getContext('2d'), 170, false);
      if (state.mapOpen) drawMap($('bigMap').getContext('2d'), 640, true);
    }
    hudTimer += dt;
    if (hudTimer > 0.4) {
      hudTimer = 0;
      $('onlineVal').textContent = state.online;
      $('menuOnline').textContent = state.online;
    }
  } else {
    // Кинематографичная камера над площадью Сомони в меню
    menuCamAngle += dt * 0.07;
    camera.position.set(Math.cos(menuCamAngle) * 210, 62, Math.sin(menuCamAngle) * 210);
    camera.lookAt(0, 8, 0);
  }
  onlineTimer += dt;
  if (onlineTimer > 4) {
    onlineTimer = 0;
    state.online = clamp(state.online + irand(-14, 16), 760, 975);
  }
  renderer.render(scene, camera);
}

/* ================= Сборка мира ================= */
buildGround();
buildRoads();
buildCity();
buildAirport();
for (const t of TOWNS) if (!t.capital) buildTown(t);
buildRiverDam();
buildMountains();
buildNature();
buildCars();
buildPlayer();
buildBots();
buildMissionMarker();
missionMarker.visible = false;
bindControls();
bindUI();
updateMoneyHUD();
drawMap($('minimap').getContext('2d'), 170, false);
animate();
