import * as T from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

export const products = [
  ['eyes', 'EYES+', '眼部护理', 'Eye care', '#8fe6c2', '#7fcaad'],
  ['probio', 'PROBIO', '益生菌', 'Probiotics', '#b6d9fe', '#94bada'],
  ['calm', 'CALM+', '舒缓', 'Calm', '#c6a0ee', '#b195d8'],
  ['heart', 'HEART+', '心脏护理', 'Heart', '#fa7564', '#d75045'],
  ['fit', 'FIT+', '食欲体态', 'Fitness', '#121214', '#1f1b25'],
  ['bone', 'BONE+', '骨骼关节', 'Joints', '#ffd54b', '#efaf32'],
  ['coat', 'COAT+', '皮毛护理', 'Coat', '#ffaeb7', '#ee8d9c']
].map(([id, label, cn, en, chip, paper]) => ({ id, label, cn, en, chip, paper }));

const rectangles = {
  eyes: [1574, 621, 495, 941],
  probio: [3548, 1052, 471, 914],
  calm: [1024, 994, 507, 969],
  heart: [910, 328, 195, 382],
  fit: [2473, 1056, 489, 1017],
  bone: [382, 1090, 524, 996],
  coat: [2960, 1003, 475, 942]
};

export function sachetArt(id, base = './novohope/') {
  return {
    source: base + 'sachet/' + id + '-front.jpg',
    back: base + 'sachet/' + id + '-back.jpg',
    left: 0,
    top: 0,
    width: 1,
    height: 1,
    ratio: 44 / 83
  };
}

const hues = {
  eyes: ['#021a20', '#027465', '#61f7c3', '#afffe8'],
  probio: ['#06122c', '#185eb2', '#71d7ff', '#c6ecff'],
  calm: ['#130924', '#633799', '#c28aff', '#ead2ff'],
  heart: ['#240412', '#a31b37', '#ff786b', '#ffd0ca'],
  fit: ['#08090e', '#574128', '#ffbb40', '#ffe5a2'],
  bone: ['#261006', '#ab5310', '#ffc635', '#fff2b1'],
  coat: ['#290b28', '#b33268', '#ff92bb', '#ffd9e5']
};

export function lighting(id) {
  const [night, sky, light, pearl] = hues[id];
  return { '--night': night, '--sky': sky, '--light': light, '--pearl': pearl };
}

export const cycleMs = 8500;

function spring(position, velocity, target, k, b, dt) {
  const steps = Math.ceil(dt * 100);
  for (let j = 0; j < steps; j++) {
    velocity += ((target - position) * k - velocity * b) * dt / steps;
    position += velocity * dt / steps;
  }
  return [position, velocity];
}

function cardShape(width, height, r) {
  const a = width / 2, b = height / 2, s = new T.Shape();
  s.moveTo(-a + r, b); s.lineTo(a - r, b); s.quadraticCurveTo(a, b, a, b - r);
  s.lineTo(a, -b + r); s.quadraticCurveTo(a, -b, a - r, -b);
  s.lineTo(-a + r, -b); s.quadraticCurveTo(-a, -b, -a, -b + r);
  s.lineTo(-a, b - r); s.quadraticCurveTo(-a, b, -a + r, b);
  return s;
}

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

function stage(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'low-power' });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.z = 12;

  const pmrem = new T.PMREMGenerator(renderer), room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.03);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.52;
  room.dispose();
  pmrem.dispose();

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
    const ratio = Math.min(2, Math.sqrt(2100000 / (w * h)), Math.max(devicePixelRatio, 1.5));
    if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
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

export function mountCarton(canvas, variant, base = './novohope/', onMissing = () => {}) {
  const r = stage(canvas);
  if (!r) return null;
  const { scene, wake, reduce } = r;
  const assembly = new T.Group(), body = new T.Group();
  scene.add(assembly);
  assembly.add(body);

  const W = 55 * 0.036, H = 90 * 0.036, D = 15 * 0.036, thickness = 0.012;
  const size = 256, grain = new Uint8Array(size * size);
  let seed = 157;
  for (let j = 0; j < grain.length; j++) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    grain[j] = seed >>> 24;
  }
  const fibres = r.keep(new T.DataTexture(grain, size, size, T.RedFormat));
  fibres.wrapS = fibres.wrapT = T.RepeatWrapping;
  fibres.magFilter = T.LinearFilter;
  fibres.minFilter = T.LinearMipmapLinearFilter;
  fibres.generateMipmaps = true;
  fibres.needsUpdate = true;

  const stock = new T.MeshStandardMaterial({ color: 0xcfb49e, envMapIntensity: 0.16, roughness: 0.97, side: T.DoubleSide });
  const edge = new T.MeshStandardMaterial({ roughness: 0.95 });
  const panels = {};
  for (const name of ['front', 'back', 'right', 'left', 'top', 'base']) {
    const mat = new T.MeshPhysicalMaterial({
      roughness: 0.89,
      specularIntensity: 0.16,
      color: 0xdcd5e9,
      envMapIntensity: 0.115,
      sheen: 0.33,
      sheenColor: 0xebdfee,
      sheenRoughness: 0.81,
      bumpMap: fibres,
      bumpScale: 0.028
    });
    mat.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n diffuseColor.rgb *= 0.91 + 0.18*texture2D(bumpMap, vBumpMapUv*vec2(2.,3.2)).r;'
      );
    };
    panels[name] = mat;
  }
  function add(parent, geo, mat, x, y, z) {
    const panel = new T.Mesh(geo, mat);
    parent.add(panel);
    panel.position.set(x, y, z);
    return panel;
  }
  function box(parent, w, h, d, mat, x, y, z) { return add(parent, new T.BoxGeometry(w, h, d), mat, x, y, z); }
  box(body, W, H, thickness, [edge, edge, stock, edge, panels.front, stock], 0, 0, (D - thickness) / 2);
  box(body, W, H, thickness, [edge, edge, stock, edge, stock, panels.back], 0, 0, -(D - thickness) / 2);
  // Inset base panel strictly inside the 4 walls so no faces are coplanar with front/back/side walls (zero bottom Z-fighting hairline!)
  box(body, W - thickness * 2 - 0.003, thickness, D - thickness * 2 - 0.003, [edge, edge, stock, panels.base, edge, edge], 0, -(H - thickness) / 2 + 0.001, 0);

  const sides = [];
  const flapInk = new T.MeshPhysicalMaterial({ roughness: 0.89, sheen: 0.6, sheenColor: 0xffeeff, envMapIntensity: 0.33 });
  for (const side of [-1, 1]) {
    box(body, thickness, H, D - thickness * 2 - 0.002, [side > 0 ? panels.right : stock, side < 0 ? panels.left : stock, stock, edge, edge, edge], side * (W - thickness) / 2, 0, 0);
    const pivot = new T.Group();
    body.add(pivot);
    pivot.position.set(side * (W - thickness) / 2, H / 2 - 0.022, 0);
    const flap = new T.Shape();
    flap.moveTo(-0.24, 0); flap.lineTo(-0.205, 0.51); flap.quadraticCurveTo(-0.2, 0.58, -0.15, 0.58);
    flap.lineTo(0.108, 0.58); flap.lineTo(0.234, 0.42); flap.lineTo(0.234, 0); flap.closePath();
    const wing = add(pivot, new T.ExtrudeGeometry(flap, { bevelEnabled: false, depth: thickness }), [stock, edge], 0, 0, 0);
    const out = new T.ShapeGeometry(flap);
    add(wing, out, flapInk, 0, 0, thickness + 0.001);
    wing.rotation.y = side * Math.PI / 2;
    sides.push(pivot);
  }
  const lid = new T.Group();
  body.add(lid);
  lid.position.set(0, H / 2 - thickness / 2, (D - thickness) / 2);
  box(lid, W - 0.012, D - thickness, thickness, [edge, edge, edge, edge, panels.top, stock], 0, (D - thickness) / 2, 0);
  const tuck = new T.Group();
  lid.add(tuck);
  tuck.position.y = D - 0.029;
  add(tuck, new T.ExtrudeGeometry(cardShape(W - 0.076, 0.275, 0.069), { depth: 0.009, bevelEnabled: false }), flapInk, 0, 0.1375, 0);

  const foilGeo = new T.PlaneGeometry(1.25, 2.44, 90, 150);
  const pts = foilGeo.attributes.position, uv = foilGeo.attributes.uv;
  const { sin, cos } = Math;
  for (let i = 0; i < pts.count; i++) {
    const x = pts.getX(i), y = pts.getY(i);
    const rCorner = 0.225, cornerX = Math.max(0, rCorner + Math.abs(x) - 0.625), cornerY = Math.max(0, rCorner + Math.abs(y) - 1.22);
    const f = Math.max(0, 1 - rCorner / Math.max(0.001, Math.hypot(cornerX, cornerY)));
    const px = x - Math.sign(x) * f * cornerX, py = y - Math.sign(y) * f * cornerY;
    const seam = Math.min(0.625 - Math.abs(px), 1.22 - Math.abs(py));
    const t = clamp((seam - 0.105) * 9, 0, 1), inflated = t * t * (3 - 2 * t);
    const folds = 0.0028 * cos(16 * x + 9 * y) + 0.0022 * sin(27 * x - 18 * y) + 0.0014 * cos(12 * x + 27 * y);
    const ripple = 0.0009 * sin(140 * px) * cos(134 * py);
    pts.setXYZ(i, px, py, 0.018 * cos(x * 3 + y * 2) + inflated * (0.046 + folds) + ripple * (1 - inflated));
    uv.setXY(i, px / 1.25 + 0.5, py / 2.44 + 0.5);
  }
  foilGeo.computeVertexNormals();
  const pouch = new T.MeshPhysicalMaterial({
    roughness: 0.44,
    metalness: 0.08,
    color: 0xffffff,
    clearcoat: 0.16,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.22,
    side: T.FrontSide
  });
  const pouchBack = new T.MeshPhysicalMaterial({
    roughness: 0.44,
    metalness: 0.08,
    color: 0xffffff,
    clearcoat: 0.16,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.22,
    side: T.FrontSide
  });
  const foil = add(body, foilGeo, pouch, 0, 0, 0);
  const foilBackGeo = foilGeo.clone();
  foilBackGeo.rotateY(Math.PI);
  add(foil, foilBackGeo, pouchBack, 0, 0, -0.004);

  const blend = { value: 1 };
  const prints = { ...panels, pouch, pouchBack };
  const layers = {};
  for (const [name, material] of Object.entries(prints)) {
    const maps = layers[name] = {
      lastInk: { value: null },
      inkRect: { value: new T.Vector4(0, 0, 1, 1) },
      lastRect: { value: new T.Vector4(0, 0, 1, 1) },
      phase: blend
    };
    const baseCompile = material.onBeforeCompile;
    material.onBeforeCompile = function (shader, renderer) {
      baseCompile.call(this, shader, renderer);
      Object.assign(shader.uniforms, maps);
      shader.fragmentShader = `uniform sampler2D lastInk;
        uniform vec4 inkRect, lastRect;
        uniform float phase;
      ` + shader.fragmentShader.replace('#include <map_fragment>', `
        vec4 currentInk=texture2D(map,inkRect.xy+vMapUv*inkRect.zw);
        if(phase<1.){
          vec4 oldInk=texture2D(lastInk,lastRect.xy+vMapUv*lastRect.zw);
          float distanceToLight=phase*1.38-.19-vMapUv.y*.77-vMapUv.x*.23;
          currentInk=mix(oldInk,currentInk,smoothstep(-.082,.082,distanceToLight));
          currentInk.rgb+=.082*exp(-100.*distanceToLight*distanceToLight);
        }
        diffuseColor*=currentInk;
      `);
    };
    material.customProgramCacheKey = () => (name === 'pouch' || name === 'pouchBack') ? 'sachet' : 'soft-touch';
  }

  const filmMat = new T.MeshPhysicalMaterial({
    color: 0xffc879,
    roughness: 0.48,
    opacity: 0.53,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    clearcoat: 0.24,
    clearcoatRoughness: 0.42,
    bumpMap: fibres,
    bumpScale: 0.006
  });
  filmMat.forceSinglePass = true;
  filmMat.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      'diffuseColor.a *= 0.82 + 0.30 * texture2D(bumpMap,vBumpMapUv*.44).r + 0.37 * pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.0);\n#include <opaque_fragment>'
    );
  };
  const filmGeo = new T.PlaneGeometry(0.69, 0.68, 54, 48);
  const filmPoints = filmGeo.attributes.position;
  for (let i = 0; i < filmPoints.count; i++) {
    const x = filmPoints.getX(i), y = filmPoints.getY(i);
    filmPoints.setZ(i, 0.129 * cos((x + y * 0.46) * 6.8) - 0.048 * sin(y * 6.2));
  }
  filmGeo.computeVertexNormals();
  const film = add(body, filmGeo, filmMat, 0, 0, 0);
  const border = [];
  for (let k = 0; k < 55; k++) border.push(k);
  for (let k = 1; k < 49; k++) border.push(55 * k + 54);
  for (let k = 53; k >= 0; k--) border.push(48 * 55 + k);
  for (let k = 47; k > 0; k--) border.push(k * 55);
  const rim = new T.LineLoop(
    new T.BufferGeometry().setFromPoints(border.map(i => new T.Vector3().fromBufferAttribute(filmPoints, i))),
    new T.LineBasicMaterial({ color: 0xffedc8, transparent: true, opacity: 0.84 })
  );
  film.add(rim);
  film.rotation.set(0.23, 0.49, 0.61);

  let start, floatMix = 1;
  let rotation = 0, speed = 0, desired = 0, pitch = -0.31, pitchTo = -0.31, pitchSpeed = 0,
    held = null, opened = reduce.matches ? 1 : 0, openTo = 1, openSpeed = 0;
  const abort = new AbortController();
  const opts = { signal: abort.signal };
  const oldTone = new T.Color(), newTone = new T.Color(), curTone = new T.Color(), lightEdge = new T.Color(0xfff3df);
  let requested = null, shown = null, changingAt = null;
  assembly.visible = false;

  async function set(v) {
    if (requested === v) return;
    requested = v;
    const art = sachetArt(v.id, base);
    const images = await Promise.all(Object.keys(prints).map(name =>
      r.ready(name === 'pouch' ? art.source : name === 'pouchBack' ? art.back : base + 'press/' + v.id + '-' + name + '.jpg')));
    if (abort.signal.aborted || requested !== v) return;
    if (images.some(img => !img)) {
      onMissing();
      return;
    }
    for (const [i, [name, mat]] of Object.entries(prints).entries()) {
      const map = images[i], layer = layers[name];
      if (name === 'base') { map.center.set(0.5, 0.5); map.rotation = Math.PI; }
      layer.lastInk.value = mat.map || map;
      layer.lastRect.value.copy(layer.inkRect.value);
      layer.inkRect.value.set(0, 0, 1, 1);
      mat.map = map;
      if (!shown) mat.needsUpdate = true;
    }
    oldTone.copy(flapInk.color);
    newTone.set(v.paper);
    changingAt = shown && !reduce.matches ? performance.now() : null;
    blend.value = changingAt === null ? 1 : 0;
    shown = v;
    assembly.visible = true;
    wake(2100);
  }
  set(variant);

  function toggle() {
    openTo = 1 - openTo;
    canvas.setAttribute('aria-pressed', String(!!openTo));
    wake(1900);
  }
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    held = { x: e.clientX, y: e.clientY, turn: rotation, tilt: pitch, moved: false };
    canvas.setPointerCapture(e.pointerId);
    wake();
  }, opts);
  canvas.addEventListener('pointermove', e => {
    if (!held) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y;
    if (Math.hypot(dx, dy) > 5) held.moved = true;
    desired = held.turn + dx * 5.1 / canvas.clientWidth;
    pitchTo = clamp(held.tilt + dy * 0.006, -1.52, 1.52);
    wake();
  }, opts);
  function release(e) {
    if (!held) return;
    if (!held.moved && e.type === 'pointerup') toggle();
    else if (Math.abs(desired - held.turn) > 0.14) { desired += clamp(speed * 0.097, -0.57, 0.57); }
    held = null;
    wake(1700);
  }
  canvas.addEventListener('pointerup', release, opts);
  canvas.addEventListener('pointercancel', release, opts);
  canvas.addEventListener('lostpointercapture', release, opts);
  canvas.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') desired += e.key === 'ArrowLeft' ? -0.58 : 0.58;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') pitchTo = clamp(pitchTo + (e.key === 'ArrowUp' ? -0.42 : 0.42), -1.52, 1.52);
    else if (e.key === 'Enter' || e.key === ' ') toggle();
    else if (e.key === 'Home') reset();
    else return;
    e.preventDefault();
    wake();
  }, opts);
  function reset() {
    desired = Math.round(rotation / (Math.PI * 2)) * Math.PI * 2;
    pitchTo = -0.31;
    openTo = 1;
    canvas.setAttribute('aria-pressed', 'true');
    wake();
  }
  function frame(dt, now, still) {
    if (still) { rotation = desired; pitch = pitchTo; opened = openTo; }
    else {
      [rotation, speed] = spring(rotation, speed, desired, held ? 420 : 145, held ? 34 : 19, dt);
      [pitch, pitchSpeed] = spring(pitch, pitchSpeed, pitchTo, 188, 21, dt);
      [opened, openSpeed] = spring(opened, openSpeed, openTo, 85, 16, dt);
    }
    if (!assembly.visible) return;
    start ??= now;
    const progress = changingAt === null || still ? 1 : clamp((now - changingAt) / 970, 0, 1);
    blend.value = progress * progress * (3 - 2 * progress);
    curTone.lerpColors(oldTone, newTone, blend.value);
    flapInk.color.copy(curTone);
    edge.color.copy(curTone).lerp(lightEdge, 0.14);
    const swing = sin(progress * Math.PI);
    if (progress === 1) changingAt = null;
    const intro = still ? 0 : Math.pow(Math.max(0, 1 - (now - start) / 950), 3);
    // Weightless zero-gravity hover (attenuates smoothly while manually dragged)
    const targetFloat = still || held ? 0 : 1;
    floatMix += (targetFloat - floatMix) * Math.min(1, dt * 3.8);
    const t = (now - start) * 0.001;
    const bobY = (sin(t * 1.35) * 0.145 + sin(t * 0.68 + 1.2) * 0.045) * floatMix;
    const driftX = sin(t * 0.82 + 0.4) * 0.048 * floatMix;
    const swayYaw = (sin(t * 0.64) * 0.13 + sin(t * 0.31 + 2.1) * 0.05) * floatMix;
    const swayPitch = cos(t * 0.94 + 0.5) * 0.046 * floatMix;
    const swayRoll = sin(t * 0.56 + 1.8) * 0.042 * floatMix;

    assembly.position.set(-0.176 * opened + driftX, 0.045 - 0.70 * opened + 0.062 * swing + bobY, 0.17 * swing);
    assembly.rotation.set(pitch + swayPitch, rotation - 0.32 - swing * 0.135 - intro * 1.05 + swayYaw, -0.205 - intro * 0.1 + swayRoll, 'ZXY');
    sides[0].rotation.z = -1.565 + 2.77 * opened;
    sides[1].rotation.z = 1.565 - 2.54 * opened;
    lid.rotation.x = -Math.PI / 2 + 2.79 * clamp(opened * 1.41, 0, 1);
    tuck.rotation.x = -Math.PI / 2 + 2.29 * clamp(opened * 1.55, 0, 1);
    const reveal = clamp((opened - 0.34) / 0.66, 0, 1);
    const foilBob = sin(t * 1.35 - 0.65) * 0.058 * reveal * floatMix;
    const foilSway = sin(t * 0.86 - 0.5) * 0.036 * reveal * floatMix;
    const foilYaw = cos(t * 0.72) * 0.075 * reveal * floatMix;
    foil.position.set(0.15 * reveal, 0.04 + (2.35 - 0.1 * swing) * reveal + foilBob, -0.04);
    foil.rotation.z = (-0.147 + 0.06 * swing) * reveal + foilSway;
    foil.rotation.y = 0.18 * opened + foilYaw;
    const filmBob = sin(t * 1.55 - 1.25) * 0.088 * reveal * floatMix;
    const filmDrift = cos(t * 1.05 - 0.7) * 0.042 * reveal * floatMix;
    const filmFlutter = sin(t * 1.15 - 0.9) * 0.095 * reveal * floatMix;
    film.position.set(-1.50 * reveal ** 1.75 + filmDrift, 0.21 + 2.48 * reveal + filmBob, 0.19);
    film.rotation.y = 0.52 + opened * 0.45 - 0.19 * swing + filmFlutter;
    film.rotation.x = 0.40 + 0.38 * opened + filmFlutter * 0.45;
    film.scale.setScalar(Math.max(0.002, reveal));
    film.visible = reveal > 0.5;
  }
  r.start(frame, (width, height) => { r.camera.position.z = Math.max(11.58, 7.5 * height / width); });
  return { set, reset, toggle, destroy() { abort.abort(); r.destroy(); } };
}
