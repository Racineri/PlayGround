(() => {
'use strict';
const T = THREE;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const dampAngle = (a, b, l, dt) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return a + d * (1 - Math.exp(-l * dt));
};
const V = (x, y, z) => new T.Vector3(x, y, z);

window.addEventListener('error', e => {
  const el = document.createElement('div');
  el.className = 'err';
  el.textContent = 'ERROR: ' + e.message;
  document.body.appendChild(el);
});

/* ---------- renderer ---------- */
const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;
$('game').appendChild(renderer.domElement);

const scene = new T.Scene();
scene.background = new T.Color(0x070a0e);
scene.fog = new T.Fog(0x070a0e, 27, 58);

const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 6.9, 13.2);
camera.lookAt(0, 1.15, -2.4);

/* ---------- lights ---------- */
const hemi = new T.HemisphereLight(0x9db4cf, 0x1b120c, 0.42);
scene.add(hemi);

const key = new T.DirectionalLight(0xffe1bc, 2.25);
key.position.set(-6.5, 12, 8);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -13; key.shadow.camera.right = 13;
key.shadow.camera.top = 13; key.shadow.camera.bottom = -13;
key.shadow.camera.near = 1; key.shadow.camera.far = 42;
key.shadow.bias = -0.0006;
scene.add(key);

const fill = new T.DirectionalLight(0x93b6e0, 1.35);
fill.position.set(7, 8, -7);
scene.add(fill);

const warm = new T.PointLight(0xffd9a8, 12, 16, 2);
warm.position.set(0, 7.5, -2);
scene.add(warm);

const cool = new T.PointLight(0x7fb2ff, 18, 15, 2);
cool.position.set(-7, 5.5, 4);
scene.add(cool);

const spot = new T.SpotLight(0xfff3da, 19, 20, 0.65, 0.55, 1.4);
spot.position.set(0, 9.5, -3.5);
spot.target.position.set(0, 0, -4.5);
scene.add(spot, spot.target);

/* ---------- materials ---------- */
const mat = (c, r = 0.6, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });

function woodTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#241a13'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 64; i++) {
    x.fillStyle = i % 2 ? '#2a1f17' : '#261b14';
    x.fillRect(0, i * 8, 512, 8);
    x.fillStyle = 'rgba(0,0,0,.22)';
    x.fillRect(0, i * 8 + 7, 512, 1);
  }
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * 512;
    const a = 0.02 + Math.random() * 0.055;
    x.strokeStyle = `rgba(${90 + Math.random() * 45 | 0},${60 + Math.random() * 26 | 0},${36 + Math.random() * 18 | 0},${a})`;
    x.lineWidth = 0.6 + Math.random() * 1.5;
    x.beginPath();
    x.moveTo(Math.random() * 512, y);
    x.bezierCurveTo(Math.random() * 512, y + Math.random() * 4, Math.random() * 512, y + Math.random() * 3, Math.random() * 512, y + Math.random() * 2);
    x.stroke();
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(2.6, 2.6);
  t.anisotropy = 8;
  if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace;
  return t;
}

function logoTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 512, 512);
  x.strokeStyle = 'rgba(215,250,86,.4)';
  x.lineWidth = 3;
  x.beginPath(); x.arc(256, 256, 205, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.arc(256, 256, 168, 0, Math.PI * 2); x.stroke();
  x.fillStyle = 'rgba(235,232,220,.62)';
  x.font = '800 76px "Barlow Condensed", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('ISOLATION', 256, 244);
  x.font = '600 25px "Barlow Condensed", sans-serif';
  x.fillStyle = 'rgba(215,250,86,.75)';
  x.fillText('ONE ON ONE', 256, 310);
  const t = new T.CanvasTexture(c);
  t.anisotropy = 8;
  if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace;
  return t;
}

const floorMat = new T.MeshStandardMaterial({ map: woodTexture(), color: 0x9c8f7d, roughness: 0.33, metalness: 0.06 });
const lineMat = new T.MeshStandardMaterial({ color: 0xd6c7a8, roughness: 0.5, metalness: 0.02 });
const paintMat = new T.MeshStandardMaterial({ color: 0x17100c, roughness: 0.44, metalness: 0.03 });
const darkMetal = mat(0x2a3036, 0.35, 0.65);
const orangeM = mat(0xd65a24, 0.38, 0.12);
const whiteM = mat(0xe8e6dc, 0.42, 0.05);
const blackM = mat(0x0a0d10, 0.55, 0.2);

/* ---------- court ---------- */
const floor = new T.Mesh(new T.PlaneGeometry(18, 19), floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.set(0, 0, -0.25);
floor.receiveShadow = true;
scene.add(floor);

const paint = new T.Mesh(new T.PlaneGeometry(4.9, 5.0), paintMat);
paint.rotation.x = -Math.PI / 2;
paint.position.set(0, 0.006, -5.5);
paint.receiveShadow = true;
scene.add(paint);

function line(x1, z1, x2, z2, w = 0.05) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  if (len < 0.001) return;
  const m = new T.Mesh(new T.BoxGeometry(w, 0.012, len), lineMat);
  m.position.set((x1 + x2) / 2, 0.012, (z1 + z2) / 2);
  m.rotation.y = Math.atan2(x2 - x1, z2 - z1);
  m.receiveShadow = true;
  scene.add(m);
}
function arc(cx, cz, r, a0, a1, w = 0.05, seg = 56) {
  for (let i = 0; i < seg; i++) {
    const b0 = a0 + (a1 - a0) * i / seg;
    const b1 = a0 + (a1 - a0) * (i + 1) / seg;
    line(cx + Math.cos(b0) * r, cz + Math.sin(b0) * r, cx + Math.cos(b1) * r, cz + Math.sin(b1) * r, w);
  }
}

const HOOP = V(0, 3.05, -7.18);
const ARC = 6.75;
const BOUND = { minX: -7.15, maxX: 7.15, minZ: -6.9, maxZ: 6.9 };

// boundary
line(-7.5, -8, 7.5, -8, 0.07);
line(-7.5, 7.5, 7.5, 7.5, 0.07);
line(-7.5, -8, -7.5, 7.5, 0.07);
line(7.5, -8, 7.5, 7.5, 0.07);
// lane
line(-2.45, -8, -2.45, -3.0, 0.06);
line(2.45, -8, 2.45, -3.0, 0.06);
line(-2.45, -3.0, 2.45, -3.0, 0.06);
line(-2.45, -5.8, 2.45, -5.8, 0.05);
// free throw circle
arc(0, -3.0, 1.8, 0, Math.PI, 0.05);
arc(0, -3.0, 1.8, Math.PI, Math.PI * 2, 0.035, 28);
// three point line
line(-6.6, -8, -6.6, -5.77, 0.06);
line(6.6, -8, 6.6, -5.77, 0.06);
arc(0, -7.18, ARC, 0.2105, Math.PI - 0.2105, 0.06);
// restricted area
arc(0, -7.18, 1.25, 0.12, Math.PI - 0.12, 0.04, 28);
// hashes
line(-2.75, -4.6, -2.45, -4.6, 0.05);
line(2.45, -4.6, 2.75, -4.6, 0.05);

const logo = new T.Mesh(new T.PlaneGeometry(4.6, 4.6), new T.MeshBasicMaterial({ map: logoTexture(), transparent: true, opacity: 0.3, depthWrite: false }));
logo.rotation.x = -Math.PI / 2;
logo.position.set(0, 0.02, 3.7);
scene.add(logo);

/* ---------- arena ---------- */
const backWall = new T.Mesh(new T.BoxGeometry(30, 7.2, 0.5), mat(0x10161d, 0.85));
backWall.position.set(0, 3.6, -12.2);
backWall.receiveShadow = true;
scene.add(backWall);

const sideWallMat = mat(0x0d1319, 0.9);
for (const s of [-1, 1]) {
  const wall = new T.Mesh(new T.BoxGeometry(0.5, 7, 26), sideWallMat);
  wall.position.set(s * 11.2, 3.5, -2);
  wall.receiveShadow = true;
  scene.add(wall);
}

const ledPanel = new T.Mesh(new T.PlaneGeometry(25, 0.5), new T.MeshBasicMaterial({ color: 0x070b0f, transparent: true, opacity: 0.88 }));
ledPanel.position.set(0, 5.05, -11.94);
scene.add(ledPanel);
const ledLine = new T.Mesh(new T.PlaneGeometry(25, 0.032), new T.MeshBasicMaterial({ color: 0x8fae3a, transparent: true, opacity: 0.5 }));
ledLine.position.set(0, 5.05, -11.92);
scene.add(ledLine);

for (let i = -5; i <= 5; i++) {
  const bar = new T.Mesh(new T.BoxGeometry(0.035, 5.2, 0.05), new T.MeshBasicMaterial({ color: i % 2 ? 0x2e3a46 : 0x1c252e }));
  bar.position.set(i * 2.2, 3.2, -11.93);
  scene.add(bar);
}

// ceiling light strips
for (const z of [-6, 0, 6]) {
  for (const x of [-5.5, 0, 5.5]) {
    const strip = new T.Mesh(new T.BoxGeometry(2.4, 0.05, 0.16), new T.MeshBasicMaterial({ color: 0xfff4dc }));
    strip.position.set(x, 8.6, z);
    scene.add(strip);
  }
}

/* ---------- hoop ---------- */
const pole = new T.Mesh(new T.CylinderGeometry(0.12, 0.16, 4.3, 12), darkMetal);
pole.position.set(0, 2.15, -8.55);
pole.castShadow = true;
scene.add(pole);

const arm = new T.Mesh(new T.BoxGeometry(0.12, 0.12, 0.75), darkMetal);
arm.position.set(0, 3.62, -8.2);
arm.castShadow = true;
scene.add(arm);

const boardMat = new T.MeshPhysicalMaterial({ color: 0xdfe8e8, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.05 });
const board = new T.Mesh(new T.BoxGeometry(1.9, 1.15, 0.055), boardMat);
board.position.set(0, 3.6, -7.94);
board.castShadow = true;
scene.add(board);

const boardEdge = new T.Mesh(new T.BoxGeometry(1.96, 1.21, 0.03), new T.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.45 }));
boardEdge.position.set(0, 3.6, -7.97);
scene.add(boardEdge);

const target = new T.Mesh(new T.BoxGeometry(0.62, 0.45, 0.012), new T.MeshBasicMaterial({ color: 0xd65a24 }));
target.position.set(0, 3.4, -7.905);
scene.add(target);

const rim = new T.Mesh(new T.TorusGeometry(0.46, 0.035, 10, 36), orangeM);
rim.rotation.x = Math.PI / 2;
rim.position.copy(HOOP);
rim.castShadow = true;
scene.add(rim);

const rimNeck = new T.Mesh(new T.BoxGeometry(0.12, 0.1, 0.36), orangeM);
rimNeck.position.set(0, 3.05, -7.55);
scene.add(rimNeck);

function buildNet() {
  const pts = [];
  const seg = 12, rings = 4;
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2;
    for (let r = 0; r < rings; r++) {
      const y0 = -r / rings * 0.6, y1 = -(r + 1) / rings * 0.6;
      const rad0 = 0.4 - (r / rings) * 0.15;
      const rad1 = 0.4 - ((r + 1) / rings) * 0.15;
      pts.push(V(Math.cos(a) * rad0, y0, Math.sin(a) * rad0), V(Math.cos(a + 0.22) * rad1, y1, Math.sin(a + 0.22) * rad1));
    }
  }
  for (let r = 1; r < rings; r++) {
    const y = -r / rings * 0.6;
    const rad = 0.4 - (r / rings) * 0.15;
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      pts.push(V(Math.cos(a0) * rad, y, Math.sin(a0) * rad), V(Math.cos(a1) * rad, y, Math.sin(a1) * rad));
    }
  }
  const g = new T.BufferGeometry().setFromPoints(pts);
  const n = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xf0ece0, transparent: true, opacity: 0.62 }));
  n.position.copy(HOOP);
  return n;
}
const net = buildNet();
scene.add(net);

/* ---------- backboard shot clock ---------- */
const shotCanvas = document.createElement('canvas');
shotCanvas.width = 256; shotCanvas.height = 128;
const shotTex = new T.CanvasTexture(shotCanvas);
const shotBoard = new T.Mesh(new T.PlaneGeometry(0.92, 0.46), new T.MeshBasicMaterial({ map: shotTex }));
shotBoard.position.set(0, 4.42, -7.9);
scene.add(shotBoard);
const shotBoardBack = new T.Mesh(new T.BoxGeometry(1.02, 0.56, 0.08), blackM);
shotBoardBack.position.set(0, 4.42, -7.95);
scene.add(shotBoardBack);
function drawShotBoard(n) {
  const x = shotCanvas.getContext('2d');
  x.fillStyle = '#05080b'; x.fillRect(0, 0, 256, 128);
  x.strokeStyle = '#1f2933'; x.lineWidth = 6; x.strokeRect(4, 4, 248, 120);
  x.fillStyle = n <= 5 ? '#ff5f3c' : '#d7fa56';
  x.font = '800 86px "Barlow Condensed", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(n).padStart(2, '0'), 128, 66);
  shotTex.needsUpdate = true;
}
drawShotBoard(20);

/* ---------- players ---------- */
function numberTexture(n, color) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 128, 128);
  x.fillStyle = color;
  x.font = '800 94px "Barlow Condensed", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(String(n), 64, 68);
  const t = new T.CanvasTexture(c);
  if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace;
  return t;
}

function makePlayer(isHero) {
  const root = new T.Group();
  const skinC = isHero ? 0x8d5a3e : 0x6b4630;
  const jerseyC = isHero ? 0xd7fa56 : 0x2e4b69;
  const shortsC = isHero ? 0xbfe23f : 0x21384d;
  const trimC = isHero ? 0x12160b : 0xd5dde2;
  const shoeC = isHero ? 0xf2efe2 : 0x0d1013;
  const skinM = mat(skinC, 0.58);
  const jerseyM = mat(jerseyC, 0.5);
  const shortsM = mat(shortsC, 0.52);
  const trimM = mat(trimC, 0.45);
  const shoeM = mat(shoeC, 0.4);

  const hips = new T.Group();
  hips.position.y = 1.02;
  root.add(hips);

  const torso = new T.Mesh(new T.CapsuleGeometry(0.34, 0.56, 4, 12), jerseyM);
  torso.position.y = 0.42;
  torso.castShadow = true;
  hips.add(torso);

  const stripe = new T.Mesh(new T.BoxGeometry(0.62, 0.055, 0.36), trimM);
  stripe.position.y = 0.22;
  hips.add(stripe);

  const shorts = new T.Mesh(new T.BoxGeometry(0.64, 0.34, 0.42), shortsM);
  shorts.position.y = -0.08;
  shorts.castShadow = true;
  hips.add(shorts);

  const num = new T.Mesh(new T.PlaneGeometry(0.24, 0.3), new T.MeshBasicMaterial({ map: numberTexture(isHero ? 1 : 3, isHero ? '#12160b' : '#d5dde2'), transparent: true, depthWrite: false }));
  num.position.set(0, 0.44, 0.348);
  hips.add(num);
  const numBack = new T.Mesh(new T.PlaneGeometry(0.3, 0.36), new T.MeshBasicMaterial({ map: numberTexture(isHero ? 1 : 3, isHero ? '#12160b' : '#d5dde2'), transparent: true, depthWrite: false }));
  numBack.position.set(0, 0.44, -0.348);
  numBack.rotation.y = Math.PI;
  hips.add(numBack);

  const headG = new T.Group();
  headG.position.y = 1.02;
  hips.add(headG);
  const head = new T.Mesh(new T.SphereGeometry(0.2, 18, 14), skinM);
  head.castShadow = true;
  headG.add(head);
  const hair = new T.Mesh(new T.SphereGeometry(0.205, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), new T.MeshStandardMaterial({ color: isHero ? 0x151311 : 0x201b17, roughness: 0.9 }));
  hair.position.y = 0.02;
  headG.add(hair);

  function arm(side) {
    const g = new T.Group();
    g.position.set(side * 0.43, 0.68, 0);
    hips.add(g);
    const upper = new T.Mesh(new T.CapsuleGeometry(0.1, 0.3, 4, 10), skinM);
    upper.position.y = -0.2;
    upper.castShadow = true;
    g.add(upper);
    const fore = new T.Mesh(new T.CapsuleGeometry(0.085, 0.28, 4, 10), skinM);
    fore.position.y = -0.48;
    fore.castShadow = true;
    g.add(fore);
    const hand = new T.Mesh(new T.SphereGeometry(0.09, 10, 8), skinM);
    hand.position.y = -0.66;
    g.add(hand);
    return g;
  }
  const armL = arm(-1);
  const armR = arm(1);

  function leg(side) {
    const g = new T.Group();
    g.position.set(side * 0.17, 1.02, 0);
    root.add(g);
    const thigh = new T.Mesh(new T.CapsuleGeometry(0.125, 0.28, 4, 10), skinM);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    g.add(thigh);
    const shin = new T.Mesh(new T.CapsuleGeometry(0.1, 0.28, 4, 10), skinM);
    shin.position.y = -0.56;
    shin.castShadow = true;
    g.add(shin);
    const sock = new T.Mesh(new T.CylinderGeometry(0.105, 0.11, 0.14, 10), trimM);
    sock.position.y = -0.74;
    g.add(sock);
    const shoe = new T.Mesh(new T.BoxGeometry(0.24, 0.11, 0.4), shoeM);
    shoe.position.set(0, -0.9, 0.07);
    shoe.castShadow = true;
    g.add(shoe);
    return g;
  }
  const legL = leg(-1);
  const legR = leg(1);

  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(root);
  return { root, hips, torso, headG, armL, armR, legL, legR, jerseyM };
}

const hero = makePlayer(true);
const defender = makePlayer(false);
const feverLight = new T.PointLight(0xd7fa56, 0, 5, 2);
feverLight.position.set(0, 1.5, 0);
hero.root.add(feverLight);
hero.root.position.set(0, 0, 2.6);
defender.root.position.set(0, 0, 1.1);
hero.root.rotation.y = Math.PI;
defender.root.rotation.y = 0;

/* ---------- ball ---------- */
const ball = new T.Group();
const ballMesh = new T.Mesh(new T.SphereGeometry(0.235, 24, 18), orangeM);
ballMesh.castShadow = true;
ball.add(ballMesh);
const seamM = new T.MeshBasicMaterial({ color: 0x2c1a10 });
for (let i = 0; i < 3; i++) {
  const seam = new T.Mesh(new T.TorusGeometry(0.238, 0.007, 5, 40), seamM);
  seam.rotation.set(i * 0.85, i * 1.05, i * 0.5);
  ball.add(seam);
}
ball.position.set(0.5, 0.6, 2.9);
scene.add(ball);

/* ---------- net animation state ---------- */
let netKick = 0;

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
/* ---------- game state ---------- */
const SPEED = [0.5, 1, 0.28];
const G = {
  phase: 'intro',
  possession: 'player',
  clear: false,
  score: [0, 0],
  clock: 180,
  shotClock: 20,
  fever: 0,
  feverTime: 0,
  time: 0,
  mode: 0,
  started: false,
  dribblePhase: 0,
  lastBounce: 0,
  gathering: false,
  gatherT: 0,
  combo: 0,
  lastSwipe: 0,
  lastMove: null,
  lastMoveT: 0,
  burst: { x: 0, z: 0, t: 0 },
  heroContest: 0,
  heroStun: 0,
  stealCd: 0,
  resolve: null,
  shot: null,
  lastJumbo: ''
};

const aiState = {
  stun: 0,
  contest: 0,
  contestCd: 0,
  stealCd: 0,
  decision: 0,
  policy: 'PROBE',
  shooting: 0,
  shotKind: 'jumper',
  biteDir: 0,
  biteCd: 0
};

/* ---------- HUD ---------- */
const hud = {
  you: $('youScore'), ai: $('aiScore'), clock: $('gameClock'), shot: $('shotClock'),
  poss: $('possPill'), stance: $('stance'), sub: $('subStance'), move: $('moveName'),
  aiRead: $('aiRead'), fever: $('feverFill'), feverBtn: $('feverBtn'),
  gesture: $('gesture'), gestureLabel: $('gestureLabel'), gestureHint: $('gestureHint'),
  toast: $('toast'), feedback: $('feedback'), meter: $('shotMeter'), fill: $('smFill'), hintBody: $('hintBody')
};

function setText(el, txt) {
  if (el.__t !== txt) { el.textContent = txt; el.__t = txt; }
}
let toastT = 0, feedbackT = 0;
function pop(text) {
  setText(hud.toast, text);
  hud.toast.classList.add('show');
  toastT = 1.15;
  setText(hud.move, text);
}
function feedback(text) {
  setText(hud.feedback, text);
  hud.feedback.classList.add('show');
  feedbackT = 1.45;
}
function fmtClock(t) {
  const s = Math.max(0, Math.ceil(t));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function showMeter(on) {
  hud.meter.classList.toggle('show', on);
  hud.meter.classList.toggle('wide', G.feverTime > 0);
  if (!on) hud.fill.style.height = '0%';
}

function addFever(n) {
  if (G.feverTime > 0) return;
  G.fever = clamp(G.fever + n, 0, 100);
  if (G.fever >= 100) {
    hud.feverBtn.disabled = false;
    hud.feverBtn.classList.add('ready');
    setText(hud.feverBtn, 'FEVER READY');
  }
}
function activateFever() {
  if (G.fever < 100 || G.feverTime > 0) return;
  G.feverTime = 8;
  G.fever = 100;
  document.body.classList.add('fever');
  hero.jerseyM.emissive.setHex(0x3f4a0e);
  hero.jerseyM.emissiveIntensity = 1;
  feverLight.intensity = 4;
  hud.feverBtn.classList.remove('ready');
  hud.feverBtn.classList.add('active');
  hud.feverBtn.disabled = true;
  setText(hud.feverBtn, 'FEVER ON');
  showMeter(G.gathering);
  pop('FEVER MODE');
  sfx('fever');
  addFever(0);
}

function updatePossUI() {
  setText(hud.poss, G.possession === 'player' ? 'YOU' : 'AI');
  const def = G.phase === 'defense';
  hud.gesture.classList.toggle('defense', def);
  setText(hud.gestureLabel, def ? 'DEFENSE' : 'OFFENSE');
  setText(hud.gestureHint, def ? 'SWIPE = STEAL · HOLD = CONTEST' : 'SWIPE · HOLD ↓ THEN ↑');
}

function updateHUD() {
  setText(hud.you, String(G.score[0]).padStart(2, '0'));
  setText(hud.ai, String(G.score[1]).padStart(2, '0'));
  setText(hud.clock, fmtClock(G.clock));
  const s = Math.max(0, Math.ceil(G.shotClock));
  setText(hud.shot, String(s));
  hud.shot.parentElement.classList.toggle('hot', s <= 5);
  hud.fever.style.width = (G.feverTime > 0 ? (G.feverTime / 8) * 100 : G.fever) + '%';

  const hintText = G.phase === 'defense'
    ? 'SWIPE = STEAL\nHOLD = CONTEST'
    : G.phase === 'shot'
      ? 'TRACK THE RIM\nCRASH THE GLASS'
      : G.phase === 'over'
        ? 'RESET TO RUN IT BACK'
        : G.clear
          ? 'CROSS THE ARC\nTHEN CREATE'
          : 'SWIPE TO STRING MOVES\nDOWN + HOLD · UP TO RELEASE';
  setText(hud.hintBody, hintText);

  if (G.phase === 'offense') {
    setText(hud.stance, G.gathering ? 'SHOT LOADING' : G.clear ? 'CLEAR THE BALL' : 'TRIPLE THREAT');
    setText(hud.sub, G.clear ? 'CROSS THE ARC FIRST' : 'READ THE DEFENDER\nCREATE YOUR SPACE');
    setText(hud.aiRead, 'AI // ' + (aiState.stun > 0 ? 'BEATEN' : aiState.contest > 0 ? 'CONTESTING' : 'SHADING'));
    if (toastT <= 0) setText(hud.move, G.gathering ? 'RELEASE IN THE GREEN' : G.clear ? 'CLEAR IT' : 'READY TO CREATE');
  } else if (G.phase === 'defense') {
    setText(hud.stance, G.heroContest > 0 ? 'CONTESTING' : 'DEFENSIVE STANCE');
    setText(hud.sub, 'CUT THE ANGLE\nFORCE THE RESET');
    setText(hud.aiRead, 'AI // ' + (G.clear ? 'CLEARING' : aiState.shooting > 0 ? 'SHOOTING' : aiState.policy));
    if (toastT <= 0) setText(hud.move, G.clear ? 'PRESSURE THE CLEAR' : 'STAY DOWN · MOVE YOUR FEET');
  } else if (G.phase === 'shot') {
    setText(hud.stance, 'BALL IN THE AIR');
    setText(hud.sub, 'EVERY DETAIL\nON THE GLASS');
    if (toastT <= 0) setText(hud.move, 'TRACK THE RIM');
  } else if (G.phase === 'over') {
    setText(hud.stance, 'FINAL');
    setText(hud.sub, 'RESET TO RUN IT BACK');
  }

  const j = G.score[0] + '|' + G.score[1] + '|' + fmtClock(G.clock) + '|' + Math.ceil(G.shotClock);
  if (j !== G.lastJumbo) {
    G.lastJumbo = j;
    drawShotBoard(Math.max(0, Math.ceil(G.shotClock)));
  }
}

/* ---------- audio ---------- */
let audioCtx = null;
let soundOn = true;
function audio() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function tone(freq, dur, type = 'sine', vol = 0.05, slide = 0) {
  const a = audio();
  if (!a || !soundOn) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, a.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(vol, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g); g.connect(a.destination);
  o.start(); o.stop(a.currentTime + dur + 0.02);
}
function noise(dur = 0.15, vol = 0.05, hp = 600) {
  const a = audio();
  if (!a || !soundOn) return;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
  const g = a.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(a.destination); src.start();
}
function sfx(n) {
  if (!soundOn) return;
  switch (n) {
    case 'dribble': tone(85, 0.09, 'sine', 0.045, -35); noise(0.05, 0.018, 900); break;
    case 'gather': tone(300, 0.06, 'sine', 0.025, 80); break;
    case 'release': noise(0.12, 0.03, 1200); tone(520, 0.08, 'triangle', 0.02, 180); break;
    case 'swish': noise(0.32, 0.065, 1800); tone(760, 0.16, 'sine', 0.018, 220); break;
    case 'rim': tone(880, 0.25, 'triangle', 0.055, -120); tone(1320, 0.18, 'sine', 0.03, -200); break;
    case 'buzzer': tone(180, 0.55, 'square', 0.05, 0); tone(182, 0.55, 'sawtooth', 0.028, 0); break;
    case 'steal': noise(0.1, 0.045, 500); tone(220, 0.1, 'square', 0.028, -80); break;
    case 'whiff': noise(0.12, 0.028, 300); break;
    case 'jump': tone(240, 0.1, 'sine', 0.025, 120); break;
    case 'score': tone(523, 0.16, 'triangle', 0.03); setTimeout(() => tone(659, 0.16, 'triangle', 0.026), 70); setTimeout(() => tone(784, 0.22, 'triangle', 0.026), 140); break;
    case 'fever': tone(392, 0.2, 'sawtooth', 0.025, 180); setTimeout(() => tone(587, 0.25, 'sawtooth', 0.025, 240), 120); break;
  }
}
document.addEventListener('pointerdown', () => audio(), { once: true });

/* ---------- stick ---------- */
const input = { x: 0, y: 0 };
const stickEl = $('stick'), knobEl = $('knob');
let stickId = null;
function setStick(e) {
  const r = stickEl.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let dx = e.clientX - cx, dy = e.clientY - cy;
  const max = r.width * 0.34, len = Math.hypot(dx, dy);
  if (len > max) { dx *= max / len; dy *= max / len; }
  input.x = dx / max;
  input.y = -dy / max;
  knobEl.style.transform = `translate(${dx}px,${dy}px)`;
}
stickEl.addEventListener('pointerdown', e => {
  stickId = e.pointerId;
  stickEl.setPointerCapture(stickId);
  setStick(e);
});
stickEl.addEventListener('pointermove', e => { if (e.pointerId === stickId) setStick(e); });
function releaseStick() {
  stickId = null;
  input.x = 0; input.y = 0;
  knobEl.style.transform = '';
}
stickEl.addEventListener('pointerup', releaseStick);
stickEl.addEventListener('pointercancel', releaseStick);

/* ---------- gesture zone ---------- */
const gestureEl = $('gesture');
let g = null;
gestureEl.addEventListener('pointerdown', e => {
  if (!G.started || G.phase === 'over' || G.phase === 'shot' || G.phase === 'resolve') return;
  e.preventDefault();
  gestureEl.setPointerCapture(e.pointerId);
  g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), gathering: false, lowY: e.clientY, released: false };
});
gestureEl.addEventListener('pointermove', e => {
  if (!g || e.pointerId !== g.id) return;
  g.x = e.clientX; g.y = e.clientY;
  if (G.phase === 'offense') {
    const dy = e.clientY - g.y0;
    if (!g.gathering && dy > 28) {
      g.gathering = true;
      g.lowY = e.clientY;
      startGather();
    } else if (g.gathering) {
      g.lowY = Math.max(g.lowY, e.clientY);
      if (e.clientY < g.lowY - 24) {
        g.released = true;
        releaseShot();
      }
    }
  }
});
gestureEl.addEventListener('pointerup', e => {
  if (!g || e.pointerId !== g.id) return;
  const dx = e.clientX - g.x0, dy = e.clientY - g.y0, dt = performance.now() - g.t0, dist = Math.hypot(dx, dy);
  if (G.phase === 'offense') {
    if (G.gathering) releaseShot();
    else if (!g.released) doMove(dx, dy, dist);
  } else if (G.phase === 'defense') {
    if (dt > 200 && dist < 22) contest();
    else if (dist > 16) steal();
  }
  g = null;
});
gestureEl.addEventListener('pointercancel', () => { g = null; });

/* ---------- buttons ---------- */
document.querySelectorAll('[data-speed]').forEach(b => {
  b.addEventListener('click', () => {
    G.mode = +b.dataset.speed;
    document.querySelectorAll('[data-speed]').forEach(x => x.classList.toggle('active', x === b));
    sfx('gather');
  });
});
$('start').addEventListener('click', () => {
  audio();
  $('intro').classList.add('hide');
  document.body.classList.remove('intro-active');
  resetGame();
});
$('again').addEventListener('click', () => resetGame());
$('reset').addEventListener('click', () => resetGame());
$('sound').addEventListener('click', e => {
  soundOn = !soundOn;
  setText(e.currentTarget, soundOn ? 'SOUND ON' : 'SOUND OFF');
  if (soundOn) { audio(); sfx('gather'); }
});
$('feverBtn').addEventListener('click', activateFever);
/* ---------- possessions ---------- */
function resetGame() {
  G.score = [0, 0];
  G.clock = 180;
  G.shotClock = 20;
  G.fever = 0;
  G.feverTime = 0;
  G.gathering = false;
  G.gatherT = 0;
  G.combo = 0;
  G.lastMove = null;
  G.lastMoveT = 0;
  G.burst = { x: 0, z: 0, t: 0 };
  G.heroContest = 0;
  G.heroStun = 0;
  G.stealCd = 0;
  G.resolve = null;
  G.shot = null;
  G.started = true;
  G.lastJumbo = '';
  aiState.stun = 0;
  aiState.contest = 0;
  aiState.shooting = 0;
  aiState.decision = 0.9;
  aiState.policy = 'PROBE';
  aiState.possTime = 0;
  aiState.biteCd = 0;
  document.body.classList.remove('fever');
  hero.jerseyM.emissive.setHex(0x000000);
  feverLight.intensity = 0;
  hud.feverBtn.disabled = true;
  hud.feverBtn.classList.remove('ready', 'active');
  setText(hud.feverBtn, 'FEVER');
  $('gameover').classList.add('hidden');
  showMeter(false);
  const q = new URLSearchParams(location.search);
  beginPossession(q.get('pos') === 'ai' ? 'ai' : 'player', false);
  if (q.get('fever') === '1') { G.fever = 100; addFever(0); }
  pop('CHECK BALL');
}

function beginPossession(team, clear) {
  g = null;
  G.possession = team;
  G.phase = team === 'player' ? 'offense' : 'defense';
  G.clear = !!clear;
  G.shotClock = 20;
  G.gathering = false;
  G.gatherT = 0;
  G.combo = 0;
  G.lastMove = null;
  G.lastMoveT = 0;
  G.shot = null;
  G.resolve = null;
  G.burst = { x: 0, z: 0, t: 0 };
  G.heroContest = 0;
  G.heroStun = 0;
  aiState.stun = 0;
  aiState.contest = 0;
  aiState.shooting = 0;
  aiState.stealCd = 1.4;
  aiState.decision = 0.9;
  aiState.policy = 'PROBE';
  aiState.possTime = 0;
  aiState.contested = false;
  aiState.biteCd = 0;

  const handler = team === 'player' ? hero : defender;
  const other = team === 'player' ? defender : hero;
  const hz = clear ? -3.4 : 3.0;
  const oz = clear ? hz + 1.55 : hz - 1.7;
  handler.root.position.set(0, 0, hz);
  other.root.position.set(clear ? 0.6 : 1.55, 0, oz);
  handler.root.rotation.y = Math.atan2(0 - handler.root.position.x, HOOP.z - handler.root.position.z);
  other.root.rotation.y = Math.atan2(handler.root.position.x - other.root.position.x, handler.root.position.z - other.root.position.z);
  G.dribblePhase = 0;
  G.lastBounce = 0;
  showMeter(false);
  updatePossUI();
  if (clear) pop('CLEAR THE BALL');
  else pop(team === 'player' ? 'CHECK BALL' : 'AI BALL');
}

function shotClockViolation() {
  if (G.phase !== 'offense' && G.phase !== 'defense') return;
  sfx('buzzer');
  const next = G.possession === 'player' ? 'ai' : 'player';
  beginPossession(next, false);
  pop('SHOT CLOCK VIOLATION');
}

function addScore(team, pts) {
  G.score[team === 'player' ? 0 : 1] += pts;
  if (team === 'player') addFever(18);
}

/* ---------- rhythm shooting ---------- */
function startGather() {
  if (G.phase !== 'offense' || G.gathering) return;
  if (G.clear) {
    pop('CLEAR THE BALL FIRST');
    sfx('whiff');
    return;
  }
  G.gathering = true;
  G.gatherT = 0;
  showMeter(true);
  setText(hud.stance, 'SHOT LOADING');
  sfx('gather');
}

function releaseShot(auto) {
  if (!G.gathering) return;
  if (G.phase !== 'offense') {
    G.gathering = false;
    showMeter(false);
    return;
  }
  const p = G.gatherT / 1.1;
  const w0 = G.feverTime > 0 ? 0.5 : 0.6;
  const w1 = G.feverTime > 0 ? 0.9 : 0.82;
  let label, score;
  if (p >= w0 && p <= w1) { label = 'PERFECT RELEASE'; score = 1; }
  else if (p < w0) { label = p < 0.35 ? 'EARLY RELEASE' : 'SLIGHTLY EARLY'; score = p < 0.35 ? 0.35 : 0.65; }
  else { label = p > 1.05 ? 'LATE RELEASE' : 'SLIGHTLY LATE'; score = p > 1.05 ? 0.3 : 0.65; }
  G.gathering = false;
  showMeter(false);
  if (g) { g.released = true; g = null; }
  feedback(label);
  sfx('release');
  playerShoot(score);
}

function playerShoot(timingScore) {
  if (G.phase !== 'offense') return;
  const dist = d2(hero.root.position, HOOP);
  const pts = dist > ARC ? 3 : 2;
  const contest = contestQuality();
  const kind = dist < 1.5 && contest < 0.35 ? 'dunk' : dist < 2.3 ? 'layup' : (G.lastMoveT > 0 && (G.lastMove === 'STEPBACK' || G.lastMove === 'SNATCHBACK') ? 'fadeaway' : 'jumper');
  const base = kind === 'dunk' ? 0.9 : kind === 'layup' ? 0.82 : dist < 4.6 ? 0.62 : dist < 6.75 ? 0.5 : 0.4;
  const feverBonus = G.feverTime > 0 ? 0.07 : 0;
  const p = clamp(base * (0.62 + timingScore * 0.5) * (1 - contest * 0.42) + feverBonus, 0.03, 0.96);
  const made = Math.random() < p;
  addFever(2);
  G.phase = 'shot';
  G.shot = {
    shooter: 'player', made, pts, dist, kind, t: 0,
    dur: kind === 'dunk' || kind === 'layup' ? 0.92 : 1.12,
    start: V(hero.root.position.x, kind === 'dunk' ? 2.35 : 2.15, hero.root.position.z),
    apex: kind === 'dunk' || kind === 'layup' ? 0.8 + dist * 0.06 : 1.35 + dist * 0.09
  };
  G.gatherT = 0;
  aiState.contest = 0;
  G.burst = { x: 0, z: 0, t: 0 };
}

function updateShot(dt) {
  const s = G.shot;
  if (!s) return;
  s.t += dt;
  const u = clamp(s.t / s.dur, 0, 1);
  const target = V(0, 3.0, -7.18);
  const pos = s.start.clone().lerp(target, u);
  pos.y += Math.sin(u * Math.PI) * s.apex;
  ball.position.copy(pos);
  ball.rotation.x += dt * 11;
  ball.rotation.z += dt * 3;
  const shooter = s.shooter === 'player' ? hero : defender;
  const other = s.shooter === 'player' ? defender : hero;
  animateRig(shooter, dt, { shoot: true, jump: clamp(u * 1.7, 0, 1) });
  animateRig(other, dt, { stance: 'defense', contest: s.shooter === 'ai' && G.heroContest > 0 });
  if (u >= 1) resolveShot();
}

function resolveShot() {
  const s = G.shot;
  if (!s) return;
  G.shot = null;
  G.phase = 'resolve';
  if (s.made) {
    addScore(s.shooter, s.pts);
    netKick = 1;
    sfx('swish'); sfx('score');
    const kindLabel = s.kind === 'dunk' ? 'DUNK' : s.kind === 'layup' ? 'LAYUP' : s.kind === 'fadeaway' ? 'FADEAWAY' : 'BUCKET';
    pop((s.shooter === 'player' ? kindLabel : 'AI ' + kindLabel) + ' +' + s.pts);
    const madeFb = s.kind === 'dunk' ? 'THROW IT DOWN' : s.kind === 'layup' ? 'TOUGH FINISH' : s.kind === 'fadeaway' ? 'FADEAWAY CASH' : 'GOOD RELEASE';
    feedback(s.shooter === 'player' ? madeFb : 'AI CASH');
    G.resolve = { t: 1.3, team: s.shooter === 'player' ? 'ai' : 'player', clear: false };
    G.fall = { x: 0, y: 3.0, z: -7.18, vy: 0 };
  } else {
    sfx('rim');
    pop('OFF THE RIM');
    if (s.shooter === 'ai') addFever(12);
    let reb;
    if (s.shooter === 'player') reb = Math.random() < 0.68 ? 'ai' : 'player';
    else reb = Math.random() < 0.62 ? 'player' : 'ai';
    G.resolve = { t: 1.05, team: reb, clear: reb !== s.shooter };
    G.fall = { x: (Math.random() - 0.5) * 1.8, y: 3.0, z: -6.5, vy: 0 };
  }
}

function updateResolve(dt) {
  const r = G.resolve;
  if (!r) return;
  r.t -= dt;
  if (G.fall) {
    G.fall.vy -= 9.8 * dt;
    G.fall.y += G.fall.vy * dt;
    if (G.fall.y < 0.25) { G.fall.y = 0.25; G.fall.vy *= -0.45; }
    ball.position.set(G.fall.x, G.fall.y, G.fall.z);
    ball.rotation.x += dt * 5;
  }
  if (r.t <= 0) {
    G.resolve = null;
    G.fall = null;
    beginPossession(r.team, r.clear);
  }
}

/* ---------- dribble moves ---------- */
function doMove(dx, dy, dist) {
  if (G.phase !== 'offense' || G.gathering) return;
  let move;
  if (dist < 14) move = 'SIZE UP';
  else if (Math.abs(dx) > Math.abs(dy) * 1.15) move = dx < 0 ? 'CROSSOVER' : 'BEHIND THE BACK';
  else if (dy > 18) move = dy > 70 ? 'STEPBACK' : 'SNATCHBACK';
  else if (dy < -18) move = 'HESITATION';
  else move = 'IN & OUT';

  const now = performance.now();
  if (now - G.lastSwipe < 850) G.combo++; else G.combo = 0;
  G.lastSwipe = now;
  G.lastMove = move;
  G.lastMoveT = 1.4;
  pop(G.combo >= 2 ? 'COMBO ×' + (G.combo + 1) + ' — ' + move : move);
  sfx('release');
  addFever(3);
  defenderBite(move);

  const s = Math.sign(dx) || 1;
  let bx = 0, bz = 0;
  if (move === 'STEPBACK' || move === 'SNATCHBACK') bz = 0.95;
  else if (move === 'HESITATION') bz = -0.55;
  else if (move === 'CROSSOVER' || move === 'BEHIND THE BACK') bx = s * 0.95;
  else if (move === 'IN & OUT') { bx = s * 0.55; bz = -0.3; }
  G.burst = { x: bx * 2.5, z: bz * 2.5, t: 0.28 };
}

function defenderBite(move) {
  if (aiState.stun > 0 || aiState.biteCd > 0) return;
  let chance = Math.min(0.5, 0.08 + G.combo * 0.06);
  if (move === 'CROSSOVER' || move === 'HESITATION' || move === 'BEHIND THE BACK') chance += 0.06;
  if (Math.random() < chance) {
    aiState.stun = 0.4 + Math.random() * 0.2;
    aiState.biteCd = 1.4;
    addFever(6);
    if (G.combo >= 2) pop('ANKLE BREAKER');
  }
}

function contestQuality() {
  const d = d2(hero.root.position, defender.root.position);
  let q = d < 1.25 ? 0.5 : d < 1.8 ? 0.28 : d < 2.4 ? 0.1 : 0;
  if (aiState.contest > 0) q += 0.3;
  if (aiState.stun > 0) q *= 0.15;
  return clamp(q, 0, 0.9);
}

/* ---------- player defense ---------- */
function steal() {
  if (G.phase !== 'defense' || G.stealCd > 0) return;
  G.stealCd = 0.9;
  const d = d2(hero.root.position, defender.root.position);
  if (d < 1.45 && aiState.shooting <= 0 && Math.random() < 0.4) {
    sfx('steal');
    addFever(18);
    beginPossession('player', true);
    pop('STEAL — CLEAR IT');
  } else {
    sfx('whiff');
    pop('REACH');
    G.heroStun = 0.3;
  }
}

function contest() {
  if (G.phase !== 'defense' || G.heroContest > 0) return;
  G.heroContest = 0.7;
  sfx('jump');
  if (aiState.shooting > 0 && d2(hero.root.position, defender.root.position) < 1.7) aiState.contested = true;
}

function heroContestQuality() {
  const d = d2(hero.root.position, defender.root.position);
  let q = d < 1.35 ? 0.55 : d < 1.9 ? 0.28 : d < 2.5 ? 0.1 : 0;
  if (G.heroContest > 0 && d < 1.8) q += 0.35;
  if (G.heroStun > 0) q *= 0.3;
  return clamp(q, 0, 0.95);
}

/* ---------- movement helpers ---------- */
function moveActorToward(p, tx, tz, speed, dt) {
  const dx = tx - p.root.position.x, dz = tz - p.root.position.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.04) return false;
  const step = Math.min(d, speed * dt);
  p.root.position.x = clamp(p.root.position.x + dx / d * step, BOUND.minX, BOUND.maxX);
  p.root.position.z = clamp(p.root.position.z + dz / d * step, BOUND.minZ, BOUND.maxZ);
  return true;
}

function advanceDribble(dt) {
  G.dribblePhase += dt * 9;
  const b = Math.floor(G.dribblePhase / Math.PI);
  if (b !== G.lastBounce) { G.lastBounce = b; sfx('dribble'); }
}

function placeBall(dt) {
  const holder = G.possession === 'player' ? hero : defender;
  const hp = holder.root.position;
  const gathering = (G.possession === 'player' && G.gathering) || (G.possession === 'ai' && aiState.shooting > 0);
  let lx, lz, ly;
  if (gathering) {
    lx = 0.34; lz = 0.22;
    ly = G.possession === 'player' ? 1.55 + Math.min(0.5, G.gatherT * 0.4) : 1.75;
  } else {
    lx = 0.47; lz = 0.32;
    ly = 0.3 + Math.abs(Math.sin(G.dribblePhase)) * 0.72;
  }
  const c = Math.cos(holder.root.rotation.y), s = Math.sin(holder.root.rotation.y);
  const wx = lx * c + lz * s, wz = -lx * s + lz * c;
  ball.position.set(hp.x + wx, ly, hp.z + wz);
  ball.rotation.x += dt * 4;
}

/* ---------- rig animation ---------- */
function animateRig(p, dt, o) {
  const k = 11;
  let aLx = -0.08, aLz = 0.18, aRx = -0.08, aRz = -0.18;
  let lLx = 0, lRx = 0, lLz = 0.12, lRz = -0.12;
  let crouch = 0.05, lean = 0.02;
  if (o.moving) {
    const sw = Math.sin(G.time * 10.5) * 0.55;
    lLx = sw; lRx = -sw; lean = 0.07;
  }
  if (o.stance === 'defense') {
    aLx = -0.3; aRx = -0.3; aLz = 0.85; aRz = -0.85;
    lLz = 0.3; lRz = -0.3; crouch = 0.22; lean = 0.13;
  }
  if (o.dribbling) {
    const sw = Math.sin(G.dribblePhase);
    aRx = -0.4 - sw * 0.35; aRz = -0.22;
    aLx = -0.18; aLz = 0.5;
    crouch = 0.1; lean = 0.05;
  }
  if (o.gather) {
    aLx = -1.65; aRx = -1.85; aLz = 0.22; aRz = -0.16;
    crouch = 0.13; lean = 0.02;
  }
  if (o.shoot) {
    aLx = -2.45; aRx = -2.6; aLz = 0.12; aRz = -0.08;
    crouch = -0.04; lean = -0.02;
  }
  if (o.stun) {
    lean = 0.22; aLx = -0.55; aLz = 0.55;
  }
  if (o.contest) {
    aLx = -1.4; aRx = -1.4; aLz = 0.5; aRz = -0.5;
  }
  p.armL.rotation.x = damp(p.armL.rotation.x, aLx, k, dt);
  p.armL.rotation.z = damp(p.armL.rotation.z, aLz, k, dt);
  p.armR.rotation.x = damp(p.armR.rotation.x, aRx, k, dt);
  p.armR.rotation.z = damp(p.armR.rotation.z, aRz, k, dt);
  p.legL.rotation.x = damp(p.legL.rotation.x, lLx, k, dt);
  p.legR.rotation.x = damp(p.legR.rotation.x, lRx, k, dt);
  p.legL.rotation.z = damp(p.legL.rotation.z, lLz, k, dt);
  p.legR.rotation.z = damp(p.legR.rotation.z, lRz, k, dt);
  p.hips.position.y = damp(p.hips.position.y, 1.02 - crouch, k, dt);
  p.torso.rotation.x = damp(p.torso.rotation.x, lean, k, dt);
  let jy = 0;
  if (o.jump > 0) jy = Math.sin(clamp(o.jump, 0, 1) * Math.PI) * 0.55;
  p.root.position.y = damp(p.root.position.y, jy, 16, dt);
}

/* ---------- player updates ---------- */
function updatePlayerOffense(dt) {
  if (G.heroStun > 0) G.heroStun -= dt;
  if (G.lastMoveT > 0) G.lastMoveT -= dt;
  if (G.heroContest > 0) G.heroContest -= dt;
  if (G.stealCd > 0) G.stealCd -= dt;

  if (G.gathering) {
    G.gatherT += dt;
    hud.fill.style.height = Math.min(100, G.gatherT / 1.1 * 100) + '%';
    if (G.gatherT > 1.25) releaseShot(true);
    if (G.phase !== 'offense') return;
  }

  let moving = false;
  if (!G.gathering && G.heroStun <= 0) {
    const ix = input.x, iz = -input.y;
    const len = Math.hypot(ix, iz);
    if (len > 0.06) {
      const nx = ix / Math.max(1, len), nz = iz / Math.max(1, len);
      const speed = G.feverTime > 0 ? 5.1 : 4.4;
      hero.root.position.x = clamp(hero.root.position.x + nx * speed * dt, BOUND.minX, BOUND.maxX);
      hero.root.position.z = clamp(hero.root.position.z + nz * speed * dt, BOUND.minZ, BOUND.maxZ);
      hero.root.rotation.y = dampAngle(hero.root.rotation.y, Math.atan2(nx, nz), 14, dt);
      moving = true;
    } else {
      hero.root.rotation.y = dampAngle(hero.root.rotation.y, Math.atan2(0 - hero.root.position.x, HOOP.z - hero.root.position.z), 6, dt);
    }
  }
  if (G.burst.t > 0) {
    hero.root.position.x = clamp(hero.root.position.x + G.burst.x * dt, BOUND.minX, BOUND.maxX);
    hero.root.position.z = clamp(hero.root.position.z + G.burst.z * dt, BOUND.minZ, BOUND.maxZ);
    G.burst.t -= dt;
    G.burst.x *= 0.92;
    G.burst.z *= 0.92;
  }
  if (G.clear && d2(hero.root.position, HOOP) > ARC + 0.15) {
    G.clear = false;
    pop('CLEARED');
    addFever(6);
  }

  if (!G.gathering) advanceDribble(dt);
  updateAIDefense(dt);
  if (G.phase !== 'offense') return;

  placeBall(dt);
  animateRig(hero, dt, { moving, dribbling: !G.gathering, stance: 'offense', gather: G.gathering });
  animateRig(defender, dt, {
    stance: 'defense',
    contest: aiState.contest > 0,
    stun: aiState.stun > 0,
    moving: false
  });
  if (aiState.contest > 0) aiState.contest -= dt;
}

function updatePlayerDefense(dt) {
  if (G.heroStun > 0) G.heroStun -= dt;
  if (G.stealCd > 0) G.stealCd -= dt;
  if (G.heroContest > 0) G.heroContest -= dt;

  let moving = false;
  if (G.heroStun <= 0) {
    const ix = input.x, iz = -input.y;
    const len = Math.hypot(ix, iz);
    if (len > 0.06) {
      const nx = ix / Math.max(1, len), nz = iz / Math.max(1, len);
      const speed = G.feverTime > 0 ? 5.3 : 4.8;
      hero.root.position.x = clamp(hero.root.position.x + nx * speed * dt, BOUND.minX, BOUND.maxX);
      hero.root.position.z = clamp(hero.root.position.z + nz * speed * dt, BOUND.minZ, BOUND.maxZ);
      hero.root.rotation.y = dampAngle(hero.root.rotation.y, Math.atan2(nx, nz), 14, dt);
      moving = true;
    }
  }
  hero.root.rotation.y = dampAngle(hero.root.rotation.y, Math.atan2(defender.root.position.x - hero.root.position.x, defender.root.position.z - hero.root.position.z), 7, dt);

  updateAIOffense(dt);
  if (G.phase !== 'defense') return;

  advanceDribble(dt);
  placeBall(dt);
  animateRig(hero, dt, {
    moving,
    stance: 'defense',
    contest: G.heroContest > 0,
    jump: G.heroContest > 0 ? 1 - G.heroContest / 0.7 : 0
  });
  animateRig(defender, dt, {
    moving: aiState.moving,
    dribbling: aiState.shooting <= 0,
    stance: 'offense',
    gather: aiState.shooting > 0,
    jump: 0
  });
}
/* ---------- defender AI ---------- */
function updateAIDefense(dt) {
  const hp = hero.root.position, ap = defender.root.position;
  aiState.contestCd = Math.max(0, aiState.contestCd - dt);
  aiState.stealCd = Math.max(0, aiState.stealCd - dt);
  aiState.biteCd = Math.max(0, aiState.biteCd - dt);

  if (aiState.stun > 0) {
    aiState.stun -= dt;
    defender.root.rotation.y = dampAngle(defender.root.rotation.y, Math.atan2(hp.x - ap.x, hp.z - ap.z), 4, dt);
    return;
  }

  const toHoop = V(-hp.x, 0, HOOP.z - hp.z);
  const len = Math.hypot(toHoop.x, toHoop.z) || 1;
  toHoop.x /= len; toHoop.z /= len;
  const desired = G.gathering ? 0.95 : 1.25;
  let tx = hp.x + toHoop.x * desired;
  let tz = hp.z + toHoop.z * desired;
  const px = -toHoop.z, pz = toHoop.x;
  tx += px * 0.6; tz += pz * 0.6;
  tx = clamp(tx, BOUND.minX, BOUND.maxX);
  tz = clamp(tz, BOUND.minZ, BOUND.maxZ);

  const dx = tx - ap.x, dz = tz - ap.z, d = Math.hypot(dx, dz);
  if (d > 0.02) {
    const speed = G.gathering ? 4.5 : 4.0;
    const step = Math.min(d, speed * dt);
    ap.x += dx / d * step;
    ap.z += dz / d * step;
  }
  defender.root.rotation.y = dampAngle(defender.root.rotation.y, Math.atan2(hp.x - ap.x, hp.z - ap.z), 10, dt);

  if (G.gathering && d2(ap, hp) < 1.9 && aiState.contestCd <= 0) {
    aiState.contest = 0.55;
    aiState.contestCd = 1.6;
  }

  if (aiState.stealCd <= 0 && d2(ap, hp) < 1.05 && !G.gathering) {
    aiState.stealCd = 2.2;
    if (Math.random() < 0.1) {
      sfx('steal');
      beginPossession('ai', true);
      pop('STRIPPED — AI BALL');
    }
  }
}

/* ---------- offensive AI ---------- */
function decideAI() {
  const ap = defender.root.position;
  const dh = d2(ap, HOOP), dp = d2(ap, hero.root.position);
  const open = clamp(dp / 2.6, 0, 1);
  const clock = G.shotClock;
  let shoot = 0, drive = 0, size = 0.5 + Math.random() * 0.4, step = 0;

  if (dh < 6.9) shoot = 0.55 + open * 1.1 + (dh < 4 ? 0.35 : 0);
  if (clock < 5) shoot += 2.2;
  if (aiState.possTime < 1.1) shoot = 0;
  if (dh > 2.2) drive = 0.55 + (open > 0.55 ? 0.9 : 0) + (clock < 10 ? 0.35 : 0);
  if (dh < 5.5 && dp < 1.35) step = 0.65;

  if (shoot >= drive && shoot >= size && shoot >= step) aiState.policy = 'SHOOT';
  else if (step >= drive && step >= size && step >= shoot) { aiState.policy = 'STEPBACK'; aiState.stepT = 0.35; }
  else if (drive >= size) aiState.policy = 'DRIVE';
  else aiState.policy = 'SIZE';
}

function startAIShot(kind) {
  if (aiState.shooting > 0 || G.phase !== 'defense') return;
  aiState.shooting = 0.55;
  aiState.shotKind = kind;
  aiState.contested = false;
  aiState.policy = kind === 'layup' ? 'FINISH' : kind === 'fadeaway' ? 'FADEAWAY' : 'PULL-UP';
  sfx('gather');
}

function launchAIShot() {
  if (G.phase !== 'defense') return;
  const ap = defender.root.position;
  const dist = d2(ap, HOOP);
  const kind = aiState.shotKind;
  const base = kind === 'layup' ? 0.8 : kind === 'fadeaway' ? 0.56 : dist < 4.6 ? 0.58 : dist < 6.75 ? 0.47 : 0.39;
  const contest = heroContestQuality();
  const p = clamp(base * (1 - contest * 0.5), 0.05, 0.93);
  const made = Math.random() < p;
  const pts = dist > ARC ? 3 : 2;
  G.phase = 'shot';
  G.shot = {
    shooter: 'ai', made, pts, dist, kind, t: 0,
    dur: kind === 'layup' ? 0.92 : 1.12,
    start: V(ap.x + 0.1, 2.1, ap.z + 0.2),
    apex: kind === 'layup' ? 0.8 + dist * 0.05 : 1.3 + dist * 0.08
  };
  aiState.shooting = 0;
  if (!made) addFever(12);
  if (contest > 0.5) feedback('CONTESTED');
}

function updateAIOffense(dt) {
  const ap = defender.root.position;
  aiState.moving = false;
  aiState.possTime += dt;

  if (aiState.stun > 0) { aiState.stun -= dt; return; }

  if (aiState.shooting > 0) {
    aiState.shooting -= dt;
    defender.root.rotation.y = dampAngle(defender.root.rotation.y, Math.atan2(0 - ap.x, HOOP.z - ap.z), 10, dt);
    if (aiState.shooting <= 0) launchAIShot();
    return;
  }

  if (G.clear) {
    aiState.policy = 'CLEAR';
    const tx = 0, tz = 2.9;
    aiState.moving = moveActorToward(defender, tx, tz, 4.3, dt);
    defender.root.rotation.y = dampAngle(defender.root.rotation.y, Math.atan2(tx - ap.x, tz - ap.z), 10, dt);
    if (d2(ap, HOOP) > ARC + 0.15) {
      G.clear = false;
      pop('CLEARED');
      aiState.policy = 'PROBE';
    }
    return;
  }

  aiState.decision -= dt;
  if (aiState.decision <= 0) {
    decideAI();
    aiState.decision = 0.55 + Math.random() * 0.3;
  }

  if (aiState.policy === 'SHOOT') {
    startAIShot('jumper');
    return;
  }

  if (aiState.policy === 'DRIVE') {
    const tz = HOOP.z + 1.0;
    aiState.moving = moveActorToward(defender, 0, tz, 4.9, dt);
    defender.root.rotation.y = dampAngle(defender.root.rotation.y, Math.atan2(0 - ap.x, tz - ap.z), 10, dt);
    if (d2(ap, HOOP) < 2.1) startAIShot('layup');
    return;
  }

  if (aiState.policy === 'STEPBACK') {
    aiState.stepT = (aiState.stepT || 0) - dt;
    aiState.moving = moveActorToward(defender, ap.x, ap.z + 1.2, 4.2, dt);
    defender.root.rotation.y = dampAngle(defender.root.rotation.y, Math.atan2(0 - ap.x, HOOP.z - ap.z), 8, dt);
    if (aiState.stepT <= 0) startAIShot('fadeaway');
    return;
  }

  const side = Math.sin(G.time * 2.2) > 0 ? 1 : -1;
  const tx = clamp(ap.x + side * 0.9, -5, 5);
  aiState.moving = moveActorToward(defender, tx, ap.z, 3.1, dt);
  defender.root.rotation.y = dampAngle(defender.root.rotation.y, Math.atan2(0 - ap.x, HOOP.z - ap.z), 6, dt);
}

/* ---------- clocks ---------- */
function updateClocks(dt) {
  if (!G.started || G.phase === 'intro' || G.phase === 'over') return;
  G.clock -= dt;
  if (G.phase === 'offense' || G.phase === 'defense') {
    G.shotClock -= dt;
    if (G.shotClock <= 0) shotClockViolation();
  }
  if (G.clock <= 0) {
    if (G.score[0] === G.score[1]) {
      G.clock = 60;
      G.shotClock = 20;
      pop('OVERTIME');
      sfx('buzzer');
    } else {
      endGame();
    }
  }
}

function endGame() {
  if (G.phase === 'over') return;
  G.phase = 'over';
  G.started = false;
  G.gathering = false;
  showMeter(false);
  sfx('buzzer');
  const a = G.score[0], b = G.score[1];
  setText($('finalTitle'), a > b ? 'YOU WIN' : a < b ? 'AI WINS' : 'DRAW');
  setText($('finalYou'), String(a).padStart(2, '0'));
  setText($('finalAi'), String(b).padStart(2, '0'));
  $('gameover').classList.remove('hidden');
  updateHUD();
}

/* ---------- fever ---------- */
function updateFever(dt) {
  if (G.feverTime > 0) {
    G.feverTime = Math.max(0, G.feverTime - dt);
    feverLight.intensity = 4 + Math.sin(G.time * 9) * 1.5;
    if (G.feverTime === 0) {
      G.fever = 0;
      document.body.classList.remove('fever');
      hero.jerseyM.emissive.setHex(0x000000);
      feverLight.intensity = 0;
      hud.feverBtn.classList.remove('active');
      hud.feverBtn.disabled = true;
      setText(hud.feverBtn, 'FEVER');
      showMeter(G.gathering);
    }
  }
}

/* ---------- camera ---------- */
function updateCamera(dt) {
  const p = hero.root.position;
  const wide = innerWidth > 760;
  const tx = p.x * 0.5 + (wide ? 1.5 : 0.8);
  const ty = 6.75;
  const tz = clamp(p.z + 11.4, 10.0, 17.0);
  camera.position.x = damp(camera.position.x, tx, 2.2, dt);
  camera.position.y = damp(camera.position.y, ty, 2.2, dt);
  camera.position.z = damp(camera.position.z, tz, 2.2, dt);
  camera.lookAt(p.x * 0.28 + (wide ? 0.45 : 0.22), 1.12, -2.4);
}

/* ---------- main update ---------- */
function update(dt) {
  G.time += dt;
  if (G.phase === 'offense') updatePlayerOffense(dt);
  else if (G.phase === 'defense') updatePlayerDefense(dt);
  else if (G.phase === 'shot') updateShot(dt);
  else if (G.phase === 'resolve') updateResolve(dt);

  updateClocks(dt);
  updateFever(dt);
  updateCamera(dt);
  updateHUD();


  if (netKick > 0) {
    netKick = Math.max(0, netKick - dt * 2.4);
    const k = Math.sin((1 - netKick) * 18) * netKick;
    net.scale.y = 1 + k * 0.1;
    net.position.y = HOOP.y - k * 0.05;
  } else {
    net.scale.y = damp(net.scale.y, 1, 8, dt);
    net.position.y = damp(net.position.y, HOOP.y, 8, dt);
  }
}

/* ---------- loop ---------- */
let last = performance.now();
function loop() {
  requestAnimationFrame(loop);
  const raw = Math.min(0.05, (performance.now() - last) / 1000);
  last = performance.now();
  if (toastT > 0) { toastT -= raw; if (toastT <= 0) hud.toast.classList.remove('show'); }
  if (feedbackT > 0) { feedbackT -= raw; if (feedbackT <= 0) hud.feedback.classList.remove('show'); }
  const dt = raw * SPEED[G.mode];
  update(dt);
  renderer.render(scene, camera);
}

if (/[?&]start(?:[=&]|$)/.test(location.search)) {
  $('intro').classList.add('hide');
  document.body.classList.remove('intro-active');
  setTimeout(() => resetGame(), 80);
}

const dbg = new URLSearchParams(location.search);
if (dbg.get('debug') === '1') {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;bottom:118px;left:50%;transform:translateX(-50%);font:11px monospace;color:#d7fa56;background:#000b;padding:6px 10px;z-index:20;pointer-events:none';
  document.body.appendChild(d);
  setInterval(() => {
    d.textContent = G.phase + ' | pos ' + G.possession + ' | shot ' + Math.ceil(G.shotClock) + ' | ' + G.score.join('-') + ' | ai ' + aiState.policy + ' | fever ' + Math.round(G.fever);
  }, 200);
}
if (dbg.get('sim') === 'shot') {
  setTimeout(() => { startGather(); setTimeout(() => releaseShot(), 700); }, 1200);
}

window.ISO = { G, aiState, hero, defender, ball, scene, camera, renderer, HOOP, update, resetGame, beginPossession, startGather, releaseShot, addFever, activateFever, input, steal, contest, doMove, startAIShot };
loop();
})();
