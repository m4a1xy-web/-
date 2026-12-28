import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function stage(canvas, perspective = false) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true });

  const scene = new T.Scene();
  const camera = perspective ? new T.PerspectiveCamera(32, 1, 0.1, 100) : new T.OrthographicCamera(0, 1, 0, -1, 0.1, 4000);
  camera.position.z = perspective ? 12 : 1600;
  let environment;
  if (perspective) {
    const pmrem = new T.PMREMGenerator(renderer), room = new RoomEnvironment();
    environment = pmrem.fromScene(room, 0.03);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.52;
    room.dispose();
    pmrem.dispose();
  }
  const key = new T.DirectionalLight(0xfff8f4, 1.12);
  key.position.set(-4, 6, 7);
  const rim = new T.DirectionalLight(0xe6deff, 0.49);
  rim.position.set(5, 3, -4);
  scene.add(key, rim, new T.HemisphereLight(0xfffaff, 0xe6dcda, 0.43));
  const resources = new Set();
  const keep = x => { resources.add(x); return x; };
  let disposed = false, request = 0, last = 0, awakeUntil = 0, onScreen = true;
  const loader = new T.TextureLoader();
  const textures = new Map(), loaded = new Map();
  function texture(src) {
    if (textures.has(src)) return textures.get(src);
    let finish;
    loaded.set(src, new Promise(resolve => { finish = resolve; }));
    const tex = keep(loader.load(src, image => { finish(image); if (!disposed) wake(300); }, undefined, () => finish(null)));
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    textures.set(src, tex);
    return tex;
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let update = () => {}, resize = () => {};
  const render = now => {
    request = 0;
    const dt = last ? Math.min(0.05, Math.max(0.001, (now - last) * 0.001)) : 0.016;
    last = now;
    update(dt, now, reduce.matches);
    renderer.render(scene, camera);
    if (!reduce.matches && (onScreen || now < awakeUntil) && !document.hidden && !request) request = requestAnimationFrame(render);
  };
  function wake(ms = 1700) {
    if (disposed) return;
    awakeUntil = Math.max(awakeUntil, performance.now() + ms);
    if (!request) { last = 0; request = requestAnimationFrame(render); }
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || disposed) return;
    const ratio = Math.min(2, Math.sqrt(2100000 / (w * h)), Math.max(devicePixelRatio, perspective ? 1.5 : 1.1));
    if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    if (perspective) camera.aspect = w / h;
    else { camera.right = w; camera.bottom = -h; }
    camera.updateProjectionMatrix();
    resize(w, h);
    wake(400);
  }
  function resume() { if (!document.hidden) wake(); }
  document.addEventListener('visibilitychange', resume);
  const observer = new ResizeObserver(size);
  const visObs = new IntersectionObserver(([entry]) => {
    onScreen = Boolean(entry?.isIntersecting);
    if (onScreen && !document.hidden) wake(600);
  }, { threshold: 0.02 });
  function start(fn, onResize) {
    update = fn;
    resize = onResize;
    size();
    observer.observe(canvas);
    visObs.observe(canvas);
    wake();
  }
  function destroy() {
    document.removeEventListener('visibilitychange', resume);
    disposed = true;
    observer.disconnect();
    visObs.disconnect();
    cancelAnimationFrame(request);
    scene.traverse(o => {
      if (o.geometry) keep(o.geometry);
      if (o.material) [].concat(o.material).forEach(keep);
    });
    resources.forEach(x => x.dispose());
    environment?.dispose();
    renderer.dispose();
  }
  function ready(src) { texture(src); return loaded.get(src); }
  return { scene, camera, renderer, texture, ready, wake, start, destroy, keep, reduce };
}

export function spring(position, velocity, target, k, b, dt) {
  const steps = Math.ceil(dt * 100);
  for (let j = 0; j < steps; j++) {
    velocity += ((target - position) * k - velocity * b) * dt / steps;
    position += velocity * dt / steps;
  }
  return [position, velocity];
}

export function cardShape(width, height, r) {
  const a = width / 2, b = height / 2, s = new T.Shape();
  s.moveTo(-a + r, b); s.lineTo(a - r, b); s.quadraticCurveTo(a, b, a, b - r);
  s.lineTo(a, -b + r); s.quadraticCurveTo(a, -b, a - r, -b);
  s.lineTo(-a + r, -b); s.quadraticCurveTo(-a, -b, -a, -b + r);
  s.lineTo(-a, b - r); s.quadraticCurveTo(-a, b, -a + r, b);
  return s;
}

export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
