/* 시작 화면 3D 히어로 — 천천히 자동 회전, 드래그로 상하 기울임,
   옆으로 빠르게 튕기면 더 빠르게 / 반대로도 돌아간다. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const MODEL = 'assets/hero-911.glb?v=turbo20261129units';
const BODY_COLOR = 0x8c8c8c;        /* 내 911 터보 S의 실버 */
const IDLE_SPEED = 0.16;            /* rad/s, 기본 자동 회전 */
const MAX_SPEED = 3.4;
const PITCH_MIN = -0.18, PITCH_MAX = 0.62;

const framing = window.CarHeroFraming;
const entry = document.querySelector('#collection-entry');
const img = entry && entry.querySelector('.entry-hero');
if (entry && img) start();

function start() {
  const host = document.createElement('div');
  host.className = 'entry-hero3d';
  host.setAttribute('aria-hidden', 'true');
  img.parentElement.insertBefore(host, img);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { host.remove(); img.style.visibility = 'hidden'; return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(4, 6, 5);
  const rim = new THREE.DirectionalLight(0xe0a040, 1.1);
  rim.position.set(-5, 2.5, -4);
  scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.35));

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const pivot = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.add(pivot);
  scene.add(tilt);

  /* 바닥 그림자 */
  const sc = document.createElement('canvas');
  sc.width = sc.height = 256;
  const g = sc.getContext('2d').createRadialGradient(128, 128, 10, 128, 128, 126);
  g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.55, 'rgba(0,0,0,.26)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  const ctx = sc.getContext('2d'); ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  tilt.add(shadow);

  let radius = 6, ready = false, modelSize = null;
  const draco = new DRACOLoader().setDecoderPath('vendor/three/libs/draco/gltf/');
  const loader = new GLTFLoader().setDRACOLoader(draco);
  loader.load(MODEL, gltf => {
    const car = gltf.scene;
    car.traverse(o => {
      // Exterior paint shares a source material with interior parts; tint only exterior copies.
      if (!o.isMesh || !o.material || !o.name.includes('Exterior_a_RegionA_1_')) return;
      const tintBody = material => {
        if (material.name !== 'PorschePorsche_911TurboS992_2021RegionA1') return material;
        const painted = material.clone();
        painted.color.set(BODY_COLOR);
        painted.metalness = 0.92;
        painted.roughness = 0.22;
        return painted;
      };
      o.material = Array.isArray(o.material) ? o.material.map(tintBody) : tintBody(o.material);
    });
    const box = new THREE.Box3().setFromObject(car);
    const size = box.getSize(new THREE.Vector3());
    modelSize = size;
    framing.setModelSize(size);
    const center = box.getCenter(new THREE.Vector3());
    car.position.sub(center);
    car.position.y += size.y / 2;
    pivot.add(car);
    const span = Math.max(size.x, size.z);
    radius = span * 1.06;
    shadow.scale.setScalar(span * 1.25);
    shadow.position.y = 0.003;
    camera.position.set(0, size.y * 0.82, radius);
    camera.lookAt(0, size.y * 0.5, 0);
    pivot.rotation.y = framing.INITIAL_YAW;
    tilt.rotation.x = framing.INITIAL_PITCH;
    const credit = document.createElement('a');
    credit.className = 'entry-credit';
    credit.href = 'https://sketchfab.com/3d-models/free-porsche-911-carrera-4s-d01b254483794de3819786d93e0e1ebf';
    credit.target = '_blank'; credit.rel = 'noopener';
    credit.textContent = '3D "(FREE) Porsche 911 Carrera 4S" by Karol Miklas · CC BY-SA 4.0';
    entry.append(credit);
    ready = true;
    resize();
    renderer.render(scene, camera);
    host.dataset.ready = '1';
    img.style.visibility = 'hidden';
  }, undefined, () => { host.remove(); img.style.visibility = 'hidden'; });

  /* ---- 조작 ---- */
  let spin = IDLE_SPEED, idleDir = 1, pitch = 0.08, dragging = false, lastX = 0, lastY = 0, lastT = 0, vel = 0;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', e => {
    dragging = true; el.setPointerCapture(e.pointerId);
    lastX = e.clientX; lastY = e.clientY; lastT = performance.now(); vel = 0; spin = 0;
  });
  el.addEventListener('pointermove', e => {
    if (!dragging) return;
    const now = performance.now(), dt = Math.max(now - lastT, 8) / 1000;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    pivot.rotation.y += dx * 0.009;
    pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, pitch + dy * 0.006));
    vel = (dx * 0.009) / dt;
    lastX = e.clientX; lastY = e.clientY; lastT = now;
  });
  const release = () => {
    if (!dragging) return;
    dragging = false;
    spin = Math.max(-MAX_SPEED, Math.min(MAX_SPEED, vel));
    if (Math.abs(spin) > 0.05) idleDir = Math.sign(spin);
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('pointerleave', release);

  function frameCamera() {
    if (!modelSize) return;
    const frame = framing.fit(camera.aspect, 1, tilt.rotation.x);
    camera.position.fromArray(frame.position);
    camera.lookAt(...frame.target);
    camera.updateProjectionMatrix();
  }
  function resize() {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    frameCamera();
  }
  new ResizeObserver(resize).observe(host);
  addEventListener('resize', resize);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let prev = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min((now - prev) / 1000, 0.05);
    prev = now;
    if (!ready || entry.hidden || document.hidden) return;
    if (!dragging && !still.matches) {
      const idle = IDLE_SPEED * idleDir;
      spin += (idle - spin) * Math.min(dt * 1.6, 1);
      pivot.rotation.y += spin * dt;
    }
    tilt.rotation.x += (pitch - tilt.rotation.x) * Math.min(dt * 6, 1);
    frameCamera();
    renderer.render(scene, camera);
  });
}
