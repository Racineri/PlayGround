import * as THREE from 'three';

const canvas = document.getElementById('studio-canvas');
if (!canvas) throw new Error('Studio canvas missing');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (error) {
  canvas.classList.add('fallback-hidden');
  throw error;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0b1215, 0.038);
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(0, 3.7, 12.5);
camera.lookAt(0, 2.2, 0);

scene.add(new THREE.HemisphereLight(0x9dc2b8, 0x101418, 1.8));
const key = new THREE.DirectionalLight(0xffd998, 3.2);
key.position.set(-5, 9, 7);
scene.add(key);
const rim = new THREE.PointLight(0x61c7a4, 18, 24);
rim.position.set(5, 5, -3);
scene.add(rim);

const gold = new THREE.MeshStandardMaterial({ color: 0xb9a16a, roughness: 0.38, metalness: 0.45 });
const dark = new THREE.MeshStandardMaterial({ color: 0x172126, roughness: 0.72, metalness: 0.12 });
const charcoal = new THREE.MeshStandardMaterial({ color: 0x0c1113, roughness: 0.82 });
const skin = new THREE.MeshStandardMaterial({ color: 0x9b6d4f, roughness: 0.72 });
const skinTwo = new THREE.MeshStandardMaterial({ color: 0x704936, roughness: 0.72 });

function mesh(geometry, material, position, rotation = null) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(...position);
  if (rotation) item.rotation.set(...rotation);
  item.castShadow = true;
  item.receiveShadow = true;
  scene.add(item);
  return item;
}

// The set: back wall, broadcast monitor, floor and 3D court globe.
mesh(new THREE.PlaneGeometry(18, 9), dark, [0, 4.4, -4.4]);
mesh(new THREE.PlaneGeometry(18, 8), new THREE.MeshStandardMaterial({ color: 0x11191c, roughness: 0.9 }), [0, -0.8, 0], [-Math.PI / 2, 0, 0]);

const monitorFrame = mesh(new THREE.BoxGeometry(5.7, 3.0, 0.12), gold, [0, 4.35, -4.02]);
const monitor = mesh(new THREE.BoxGeometry(5.4, 2.7, 0.18), charcoal, [0, 4.35, -3.91]);
const screen = new THREE.Mesh(new THREE.PlaneGeometry(5.05, 2.35), new THREE.MeshStandardMaterial({ color: 0x1c2928, emissive: 0x183229, emissiveIntensity: 0.8 }));
screen.position.set(0, 4.35, -3.82); scene.add(screen);

const lineMat = new THREE.MeshBasicMaterial({ color: 0xd3b568 });
for (let i = -2; i <= 2; i++) {
  const line = mesh(new THREE.BoxGeometry(0.025, 0.025, 5.8), lineMat, [i * 1.25, 0.01, -0.2]);
}

const ball = new THREE.Mesh(new THREE.SphereGeometry(0.72, 32, 20), new THREE.MeshStandardMaterial({ color: 0xb56b3d, roughness: 0.56 }));
ball.position.set(4.2, 1.25, -1.1); scene.add(ball);
const ballRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.018, 8, 48), gold);
ballRing.position.copy(ball.position); ballRing.rotation.x = Math.PI / 2; scene.add(ballRing);

function makePresenter(x, bodyMat, skinMat, facing = 0) {
  const host = new THREE.Group();
  host.position.set(x, 0, 1.1);
  host.rotation.y = facing;
  scene.add(host);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.35, 6, 12), bodyMat);
  torso.position.y = 1.55; host.add(torso);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.35, 16), skinMat);
  neck.position.y = 2.58; host.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 18), skinMat);
  head.scale.set(0.88, 1.12, 0.92); head.position.y = 3.18; host.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.49, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), charcoal);
  hair.position.y = 3.42; host.add(hair);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 1.15, 5, 10), bodyMat);
    arm.position.set(side * 0.68, 1.55, 0); arm.rotation.z = side * 0.12; host.add(arm);
  }
  const desk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 1.15), gold);
  desk.position.set(0, 1.05, 0.65); host.add(desk);
  const deskFront = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.75, 0.12), charcoal);
  deskFront.position.set(0, 0.55, 1.15); host.add(deskFront);
  return host;
}

const hostLeft = makePresenter(-2.15, new THREE.MeshStandardMaterial({ color: 0x263936, roughness: 0.7 }), skin, -0.06);
const hostRight = makePresenter(2.15, new THREE.MeshStandardMaterial({ color: 0x302f29, roughness: 0.7 }), skinTwo, 0.06);

// Small floating particles create a live broadcast atmosphere.
const particleGeometry = new THREE.BufferGeometry();
const particlePositions = [];
for (let i = 0; i < 180; i++) particlePositions.push((Math.random() - 0.5) * 16, Math.random() * 7, (Math.random() - 0.5) * 8);
particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(particlePositions, 3));
const particles = new THREE.Points(particleGeometry, new THREE.PointsMaterial({ color: 0xd8c28a, size: 0.018, transparent: true, opacity: 0.48 }));
scene.add(particles);

function resize() {
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.floor(rect.width));
  const height = Math.max(1, Math.floor(rect.height));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
let reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function animate() {
  const t = clock.getElapsedTime();
  if (!reducedMotion) {
    hostLeft.rotation.y = -0.06 + Math.sin(t * 0.35) * 0.018;
    hostRight.rotation.y = 0.06 - Math.sin(t * 0.32) * 0.018;
    ball.rotation.y = t * 0.32;
    ballRing.rotation.z = t * 0.12;
    particles.rotation.y = t * 0.018;
    monitor.rotation.y = Math.sin(t * 0.22) * 0.006;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

const resizeObserver = typeof ResizeObserver !== 'undefined'
  ? new ResizeObserver(() => resize())
  : null;
if (resizeObserver) resizeObserver.observe(canvas);

window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', event => {
  reducedMotion = event.matches;
});

animate();
