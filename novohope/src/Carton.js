import { h } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { asset } from './content.js';
import { sachetArt } from './novo.js';
import * as T from 'three';
import { stage, spring, cardShape, clamp } from './render.js';

function carton(canvas, variant, onMissing) {
  const r = stage(canvas, true);
  if (!r) return;
  const { scene, wake, reduce } = r;
  const assembly = new T.Group(), body = new T.Group();
  scene.add(assembly);
  assembly.add(body);
  // 36 scene units per metre. The folds in the seven press PDFs are identical.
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
    // Very fine, non-directional, low-contrast scatter from the soft-touch coating.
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
    // Board on the inside, the matching print tone on the outside.
    const out = new T.ShapeGeometry(flap);
    add(wing, out, flapInk, 0, 0, thickness + 0.001);
    wing.rotation.y = side * Math.PI / 2;
    sides.push(pivot);
  }
  // The lid and its tuck extend from the front panel on the factory dieline.
  const lid = new T.Group();
  body.add(lid);
  lid.position.set(0, H / 2 - thickness / 2, (D - thickness) / 2);
  box(lid, W - 0.012, D - thickness, thickness, [edge, edge, edge, edge, panels.top, stock], 0, (D - thickness) / 2, 0);
  const tuck = new T.Group();
  lid.add(tuck);
  tuck.position.y = D - 0.029;
  add(tuck, new T.ExtrudeGeometry(cardShape(W - 0.076, 0.275, 0.069), { depth: 0.009, bevelEnabled: false }), flapInk, 0, 0.1375, 0);

  // Thin laminated pack. Rounded corners, a pressed seal and shallow puffed centre.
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
  // Move one narrow band of reflected light over all the printed surfaces at the changeover.
  // Each side keeps its original UVs, including the rotated underside.
  for (const [name, material] of Object.entries(prints)) {
    const maps = layers[name] = {
      lastInk: { value: null },
      inkRect: { value: new T.Vector4(0, 0, 1, 1) },
      lastRect: { value: new T.Vector4(0, 0, 1, 1) },
      phase: blend
    };
    const base = material.onBeforeCompile;
    material.onBeforeCompile = function (shader, renderer) {
      base.call(this, shader, renderer);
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
    const art = sachetArt(v.id);
    const images = await Promise.all(Object.keys(prints).map(name =>
      r.ready(name === 'pouch' ? art.source : name === 'pouchBack' ? art.back : asset('./press/' + v.id + '-' + name + '.jpg'))));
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

export function Carton({ variant, en, controller, onHoldChange }) {
  const canvas = useRef();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    try { controller.current = carton(canvas.current, variant, () => setFailed(true)); }
    catch (error) { console.error(error); controller.current = null; }
    if (!controller.current) setFailed(true);
    return () => { controller.current?.destroy(); controller.current = null; };
  }, []);
  useEffect(() => { controller.current?.set(variant); }, [variant]);
  return failed
    ? h('img', { className: 'static-package', src: asset('./press/' + variant.id + '-front.jpg'), alt: variant.label })
    : h('canvas', {
        onPointerDown: () => onHoldChange?.(true),
        onPointerUp: () => onHoldChange?.(false),
        onPointerCancel: () => onHoldChange?.(false),
        onLostPointerCapture: () => onHoldChange?.(false),
        className: 'carton',
        role: 'button',
        'aria-pressed': 'true',
        tabIndex: 0,
        ref: canvas,
        'aria-label': en ? 'Rotate with arrow keys, press Enter to open or close' : '拖动或按左右键旋转，点击或回车开合包装'
      });
}
