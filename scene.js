/* One WebGL canvas that moves into whichever [data-3d] slot is on screen.
   The colour world, the big word and the flood are drawn inside the scene, so glass bends them. */
import * as THREE from "three";
import {RoomEnvironment} from "./vendor/RoomEnvironment.js";
import {INGREDIENTS, PACKS} from "./models.js";

const store = window.SOLEA;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const out = (x) => 1 - Math.pow(1 - clamp(x), 3);
const back = (x) => { x = clamp(x) - 1; return 1 + x * x * (2.4 * x + 1.4); };
const inOut = (x) => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: false});
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.transmissionResolutionScale = .6;
const canvas = renderer.domElement;
canvas.className = "gl";
canvas.setAttribute("aria-hidden", "true");

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .85;
const key = new THREE.DirectionalLight("#fff2e2", 1.7); key.position.set(-3, 4, 5);
const rim = new THREE.DirectionalLight("#ffffff", 1.4); rim.position.set(4, 2, -3);
scene.add(key, rim);
const camera = new THREE.PerspectiveCamera(28, 1, .1, 100);
const DIST = 20;
camera.position.z = DIST;

/* ---------- background: colour world + giant word + flood + water rings ---------- */
const blankTex = new THREE.DataTexture(new Uint8Array(4), 1, 1); blankTex.needsUpdate = true;
const world = () => ({hi: new THREE.Color(), bg: new THREE.Color(), tint: new THREE.Color(), a: 0, tex: blankTex, rect: new THREE.Vector4(0, 0, 1, 1)});
const A = world(), B = world();
const uni = {
  res: {value: new THREE.Vector2(1, 1)}, center: {value: new THREE.Vector2()}, radius: {value: 0}, time: {value: 0}, water: {value: new THREE.Vector4(0, 0, 0, 0)},
  hiA: {value: A.hi}, bgA: {value: A.bg}, tintA: {value: A.tint}, aA: {value: 0}, texA: {value: blankTex}, rectA: {value: A.rect},
  hiB: {value: B.hi}, bgB: {value: B.bg}, tintB: {value: B.tint}, aB: {value: 0}, texB: {value: blankTex}, rectB: {value: B.rect},
  shadow: {value: new THREE.Vector4(0, 0, 1, 0)}, horizon: {value: 0},
  ripple: {value: new THREE.TextureLoader().load("img/water.webp")},
};
const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: uni, depthWrite: false, depthTest: false,
  vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, .999, 1.); }",
  fragmentShader: `
    uniform vec2 res, center; uniform float radius, time, aA, aB; uniform vec4 water, shadow, rectA, rectB;
    uniform vec3 hiA, bgA, tintA, hiB, bgB, tintB; uniform sampler2D texA, texB, ripple; uniform float horizon;
    varying vec2 v;
    vec3 paint(vec3 hi, vec3 bg, vec3 tint, float a, sampler2D tex, vec4 r, vec2 px){
      float d = length((px - res * vec2(.5, .42)) / res);
      vec3 c = mix(hi, bg, smoothstep(.0, .62, d));
      vec2 uv = (px - r.xy) / r.zw;
      if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) c = mix(c, tint, texture2D(tex, vec2(uv.x, 1. - uv.y)).a * a);
      return c;
    }
    void main(){
      vec2 px = vec2(v.x, 1. - v.y) * res;
      vec3 c = paint(hiA, bgA, tintA, aA, texA, rectA, px);
      float d = length(px - center) - radius;
      if (d < 1.) c = mix(paint(hiB, bgB, tintB, aB, texB, rectB, px), c, smoothstep(-1., 1., d));
      float s = length((px - shadow.xy) / vec2(shadow.z, shadow.z * .13));
      c *= 1. - shadow.w * (1. - smoothstep(.1, 1., s));
      if (water.w > 0. && px.y > horizon - 70.) {
        // the pool: starts at the horizon, well above the pack's base
        float f = water.w * smoothstep(-70., 110., px.y - horizon);
        float depth = clamp((px.y - horizon) / max(1., res.y - horizon), 0., 1.);
        vec2 wuv = vec2(px.x / res.x + sin(px.y * .045 + time * .8) * .004, depth);
        float lum = dot(texture2D(ripple, vec2(wuv.x, 1. - wuv.y)).rgb, vec3(.333));
        c *= 1. + f * clamp((lum - .55) * .55, -.16, .16);
        c = mix(c, c * .9, f);
        vec2 q = (px - water.xy) / vec2(water.z, water.z * .2);
        float l = length(q);
        float ring = pow(max(0., sin(l * 13. - time * 2.6)), 10.) * exp(-l * .9);
        float flow = sin(px.x * .02 + time + px.y * .09) * sin(px.x * .007 - time * .6 + px.y * .05);
        c += ring * .34 * f + max(0., flow) * .05 * f;
        // dark contact line right where the pack meets the water
        float touch = length((px - water.xy - vec2(0., 2.)) / vec2(water.z * .34, 7.));
        c *= 1. - .3 * water.w * (1. - smoothstep(.55, 1.15, touch));
      }
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
}));
backdrop.frustumCulled = false;
backdrop.renderOrder = -10;
scene.add(backdrop);

const words = {};
function wordTex(word, track = -14) {
  const id = word + track;
  if (words[id]) return words[id];
  const c = document.createElement("canvas"), g = c.getContext("2d");
  const font = "700 300px Inter, sans-serif";
  g.font = font; g.letterSpacing = `${track}px`;
  c.width = Math.ceil(g.measureText(word).width) + 20; c.height = 280;
  g.font = font; g.letterSpacing = `${track}px`; g.textBaseline = "alphabetic"; g.fillStyle = "#000";
  g.fillText(word, 10, 250);
  const t = new THREE.CanvasTexture(c);
  t.userData.ratio = c.height / c.width;
  return (words[id] = t);
}
function setWorld(w, side, q, box) {
  w.hi.set(q.hi); w.bg.set(q.bg);
  w.tint.set(q.dark ? "#ffdceb" : q.tint.slice(0, 7));
  uni["a" + side].value = box.word ? parseInt(q.tint.slice(7) || "26", 16) / 255 : 0;
  const t = wordTex(q.word, box.ritual ? 16 : -14);
  uni["tex" + side].value = t;
  const width = Math.min(box.w * .88, box.wordH / t.userData.ratio);
  w.rect.set((box.w - width) / 2, box.wordY - width * t.userData.ratio / 2, width, width * t.userData.ratio);
}

/* ---------- packs and ingredients ---------- */
const cache = {};
const photoTex = {};
function billboard(src) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({transparent: true, toneMapped: false}));
  g.add(m);
  g.userData.height = 3;
  m.visible = false;
  new THREE.TextureLoader().load(src, (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    const r = t.image.width / t.image.height, h = r > .8 ? 2.4 / r : 3;
    m.material.map = t; m.material.needsUpdate = true; m.visible = true;
    m.scale.set(h * r, h, 1); m.position.y = h / 2;
    g.userData.height = h;
  });
  return g;
}
const pack = (k) => {
  const q = store.product(k);
  if (q.upload) return (photoTex[k]?.src === q.upload ? photoTex[k] : (photoTex[k] = {src: q.upload, obj: billboard(q.upload)})).obj;
  return (cache[k] ||= PACKS[k]());
};
const sets = {};
/* [x, y] as fractions of the slot, depth, size as a fraction of the shorter side */
const SPOTS = [[.17, .2, .6, .15], [.83, .5, 1.2, .13], [.05, .48, -2.5, .17], [.79, .17, -3, .12], [.93, .72, 3.4, .14]];
const ingredients = (k) => (sets[k] ||= INGREDIENTS[k].map((make, i) => {
  const o = make();
  o.userData = {spot: SPOTS[i], seed: i * 2.1 + k.length};
  return o;
}));

/* one "actor" = a pack plus its ingredients */
function actor() {
  const root = new THREE.Group(), spin = new THREE.Group(), bits = new THREE.Group();
  root.add(spin);
  scene.add(root, bits);
  return {root, spin, bits, k: null, born: 0, gone: 0};
}
let cur = actor(), old = actor();
function cast(a, k) {
  a.spin.clear(); a.bits.clear();
  a.root.visible = a.bits.visible = true;
  a.k = k;
  if (!k) return;
  const obj = pack(k);
  a.spin.add(obj);
  ingredients(k).forEach((o) => a.bits.add(o));
}

/* ---------- where things go inside a slot (CSS pixels) ---------- */
function layout(slot) {
  const w = slot.clientWidth, h = slot.clientHeight, kind = slot.dataset["3d"], wide = w >= 900;
  if (kind === "hero") {
    const top = wide ? h * .15 : 84, floor = wide ? h * .81 : h - 322;
    return {w, h, top, floor, cx: w / 2, word: true, wordY: top + (floor - top) * .46, wordH: h * .42, bits: false, fy: wide ? 1 : (floor + 40) / h};
  }
  if (kind === "pdp") return {w, h, top: h * .12, floor: h * .86, cx: w / 2, word: true, wordY: h * .34, wordH: h * .34, bits: true, fy: 1};
  if (kind === "preview") return {w, h, top: h * .12, floor: h * .74, cx: w / 2, word: true, wordY: h * .23, wordH: h * .26, bits: true, fy: .8};
  if (wide) return {w, h, top: Math.max(h * .18, 150), floor: h * .73, horizon: h * .5, cx: w * .62, word: true, wordY: h * .24, wordH: h * .3, bits: true, fy: .9, ritual: true};
  return {w, h, top: Math.max(h * .17, 124), floor: h * .64, horizon: h * .5, cx: w / 2, word: true, wordY: h * .2, wordH: h * .17, bits: true, fy: .65, ritual: true};
}
/** world units per CSS pixel on the plane z */
const unit = (box, z = 0) => (2 * Math.tan((camera.fov * Math.PI) / 360) * (DIST - z)) / box.h;
const place = (obj, box, x, y, z = 0) => obj.position.set((x - box.w / 2) * unit(box, z), (box.h / 2 - y) * unit(box, z), z);

/* ---------- interaction ---------- */
let yaw = 0, vel = 0, grab = null, mx = 0, my = 0;
canvas.addEventListener("pointerdown", (e) => { grab = e.clientX; vel = 0; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", (e) => {
  if (grab === null) return;
  const d = (e.clientX - grab) * .012;
  yaw += d; vel = d; grab = e.clientX;
});
const release = () => (grab = null);
canvas.addEventListener("pointerup", release);
canvas.addEventListener("pointercancel", release);
addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } }, {passive: true});
addEventListener("click", (e) => { if (e.target.closest("[data-add]")) vel = .42; });

/* ---------- slot choice ---------- */
let slot = null;
function choose() {
  let best = null, score = 0;
  for (const el of document.querySelectorAll("[data-3d]")) {
    const r = el.getBoundingClientRect();
    const v = Math.max(0, Math.min(innerHeight, r.bottom) - Math.max(0, r.top));
    if (v > score) { best = el; score = v; }
  }
  return best;
}

let shown = null, flood = null, size = "", scaleNow = 1;
function frame(ms) {
  const t = ms / 1000;
  const next = choose();
  if (next !== slot) {
    slot?.classList.remove("live");
    slot = next;
    if (slot) { slot.prepend(canvas); shown = null; yaw = vel = 0; flood = null; size = ""; }
    else canvas.remove();
  }
  if (!slot || document.hidden) return;
  const box = layout(slot);
  const q = store.product(slot.dataset.k);
  const sig = `${slot.dataset.k}|${q.bg}|${q.upload ? q.upload.length : 0}`;
  if (size !== `${box.w}x${box.h}`) {
    size = `${box.w}x${box.h}`;
    renderer.setPixelRatio(Math.min(devicePixelRatio, box.w < 700 ? 1.75 : 2));
    renderer.setSize(box.w, box.h, false);
    camera.aspect = box.w / box.h;
    camera.updateProjectionMatrix();
    uni.res.value.set(box.w, box.h);
  }
  if (sig !== shown) {
    if (shown === null || !cur.k) {
      cast(old, null);
      cast(cur, slot.dataset.k);
      cur.born = t;
      setWorld(A, "A", q, box); setWorld(B, "B", q, box);
      flood = null;
    } else {
      [cur, old] = [old, cur];
      old.gone = t;
      old.q = JSON.parse(cur.last || "null");
      cast(cur, slot.dataset.k);
      cur.born = t + .08;
      // an ingredient object can only live in one place
      if (old.k === cur.k) cast(old, null);
      if (flood) { setWorld(A, "A", flood.q, box); }
      setWorld(B, "B", q, box);
      const x = +(slot.dataset.x || box.w / 2), y = +(slot.dataset.y || box.h * .9);
      flood = {t, x, y, q, max: Math.hypot(Math.max(x, box.w - x), Math.max(y, box.h - y)) + 4};
    }
    shown = sig;
    cur.q = q;
    slot.classList.add("live");
  }
  // the colour world
  if (flood) {
    const f = inOut((t - flood.t) / .75);
    uni.center.value.set(flood.x, flood.y);
    uni.radius.value = f * flood.max;
    setWorld(B, "B", flood.q, box);
    if (f >= 1) { setWorld(A, "A", flood.q, box); uni.radius.value = 0; flood = null; }
  } else {
    uni.radius.value = 0;
    setWorld(A, "A", cur.q, box);
  }

  // the pack
  if (grab === null) { yaw += vel; vel *= .93; if (Math.abs(vel) < .002) yaw += (Math.round(yaw / (Math.PI * 2)) * Math.PI * 2 - yaw) * .045; }
  const rect = slot.getBoundingClientRect();
  const scroll = box.ritual ? 0 : clamp(-rect.top / box.h, 0, 1); // a pack standing in water must not drift off it
  scaleNow += ((+slot.dataset.scale || 1) - scaleNow) * .12;
  const age = reduce ? 9 : t - cur.born;
  const obj = cur.spin.children[0];
  const hu = obj.userData.height;
  const tall = (box.floor - box.top) * (cur.k === "cloud" && !q.upload ? .44 : 1) * scaleNow;
  const wantW = box.w * (cur.k === "cloud" ? .62 : .8);
  const px = Math.min(tall / hu, wantW / (cur.k === "cloud" ? 2.4 : 1.7)); // pixels per model unit
  const s = px * unit(box);
  const enter = back(age / .95);
  const sink = box.ritual ? (1 - out(age / 1.5)) * tall * .9 : 0;
  const floor = box.floor + (box.ritual ? sink : -(1 - out(age / .7)) * box.h * .22) + (box.ritual ? 0 : Math.sin(t * 1.4) * 5) - scroll * box.h * .08;
  place(cur.root, box, box.cx, floor - (hu * px) / 2);
  cur.root.scale.setScalar(s * (.55 + .45 * enter));
  obj.position.y = -hu / 2;
  cur.root.rotation.set(.1 + my * .12, 0, (1 - out(age / .9)) * -.22 + scroll * .25);
  const sway = reduce ? 0 : Math.sin(t * .55) * .34 + mx * .6;
  cur.spin.rotation.y = q.upload ? sway * .5 + yaw : sway + yaw - (1 - out(age / 1.15)) * Math.PI * 2 + scroll * Math.PI * 1.4;

  // the one leaving
  const leaving = flood && old.k ? (t - old.gone) / .34 : 1;
  old.root.visible = old.bits.visible = leaving < 1;
  if (leaving < 1) {
    const e = inOut(leaving);
    old.root.scale.setScalar(old.root.userData.s * (1 - e));
    old.spin.rotation.y += .22;
    old.root.position.y += unit(box) * 9 * e;
    old.bits.children.forEach((o) => { o.scale.multiplyScalar(.86); o.position.multiplyScalar(1.02); });
  } else if (old.k) cast(old, null);
  cur.root.userData.s = cur.root.scale.x;

  // ingredients
  const small = Math.min(box.w, box.h);
  cur.bits.visible = box.bits;
  cur.bits.children.forEach((o, i) => {
    const {spot: [fx, fy, z, fs], seed} = o.userData;
    const a = reduce ? 1 : out((age - .12 - i * .07) / .9);
    const bob = Math.sin(t * .9 + seed) * 12;
    const x = box.cx + (fx - .5) * box.w * (.45 + .55 * a);
    const y = fy * box.h * box.fy * (.75 + .25 * a) + bob - scroll * box.h * .1 * z;
    place(o, box, x + mx * z * 22, y + my * z * 16, z);
    o.scale.setScalar(small * fs * unit(box, z) * a * (box.w < 700 ? 1.15 : 1));
    o.rotation.set(Math.sin(t * .5 + seed) * .7 + .2, t * .35 + seed * 2, Math.sin(t * .4 + seed * 3) * .6 + seed);
  });

  // shadow or water
  uni.time.value = t;
  const wl = box.floor - 5; // the base sits just under the surface
  uni.shadow.value.set(box.cx, box.ritual ? wl + 3 : box.floor + 6, px * (box.ritual ? 1.0 : 1.25), (box.ritual ? .5 : .3) * enter);
  uni.horizon.value = box.horizon || 0;
  uni.water.value.set(box.cx, wl, px * 2.1, box.ritual ? 1 : 0);
  const wy = (box.h / 2 - wl) * unit(box);
  renderer.clippingPlanes = box.ritual ? [new THREE.Plane(new THREE.Vector3(0, 1, 0), -wy)] : [];
  cur.last = JSON.stringify(cur.q);
  renderer.render(scene, camera);
  if (box.ritual && !q.upload) reflect(obj, wy);
}

/* ---------- the pack mirrored in the water: a faded, squashed copy drawn in a second pass ---------- */
const mirrors = new Map();
const mirrorScene = new THREE.Scene();
mirrorScene.environment = scene.environment;
mirrorScene.add(key.clone(), rim.clone());
const fadeAt = {value: 0}, fadeLen = {value: 1};
function mirrorOf(obj) {
  let m = mirrors.get(obj);
  if (m) return m;
  const copy = obj.clone(true);
  copy.position.set(0, 0, 0);
  copy.traverse((o) => {
    if (!o.isMesh) return;
    const mat = o.material.clone();
    mat.transparent = true; mat.depthWrite = false; mat.opacity = .34; mat.transmission = 0;
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, {fadeAt, fadeLen});
      s.fragmentShader = "uniform float fadeAt, fadeLen;\n" + s.fragmentShader.replace("#include <dithering_fragment>",
        "#include <dithering_fragment>\n gl_FragColor.a *= clamp(1. - (fadeAt - gl_FragCoord.y) / fadeLen, 0., 1.);");
    };
    o.material = mat;
  });
  m = new THREE.Group();
  m.matrixAutoUpdate = false;
  m.add(copy);
  mirrors.set(obj, m);
  return m;
}
const flip = new THREE.Matrix4(), shift = new THREE.Matrix4();
function reflect(obj, wy) {
  const m = mirrorOf(obj);
  mirrorScene.children.filter((c) => c.isGroup).forEach((c) => mirrorScene.remove(c));
  mirrorScene.add(m);
  obj.updateWorldMatrix(true, false);
  m.matrix.makeTranslation(0, wy, 0).multiply(flip.makeScale(1, -.35, 1)).multiply(shift.makeTranslation(0, -wy, 0)).multiply(obj.matrixWorld);
  m.matrixWorldNeedsUpdate = true;
  const ratio = renderer.getPixelRatio();
  fadeAt.value = canvas.height / 2 + wy / unit({h: canvas.height / ratio}) * ratio;
  fadeLen.value = canvas.height * .11;
  renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), wy)];
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.render(mirrorScene, camera);
  renderer.autoClear = true;
}

/* ---------- stills of the real models for cards, dock and bag ---------- */
function stills() {
  const snap = {};
  const shoot = (k, w, h, fill, word) => {
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    uni.res.value.set(w, h);
    const box = {w, h, word, wordY: h * .36, wordH: h * .3};
    const q = store.product(k);
    cast(cur, k);
    setWorld(A, "A", q, box);
    uni.radius.value = 0; uni.water.value.w = 0;
    const obj = cur.spin.children[0], hu = obj.userData.height;
    const px = Math.min((h * fill) / hu, (w * .76) / (k === "cloud" ? 2.2 : 1.6));
    const floor = k === "cloud" ? h * .5 + (hu * px) / 2 : h * (.5 + fill / 2);
    place(cur.root, box, w / 2, floor - (hu * px) / 2);
    cur.root.scale.setScalar(px * unit(box));
    cur.root.rotation.set(.1, 0, 0);
    cur.spin.rotation.y = -.18;
    obj.position.y = -hu / 2;
    cur.bits.visible = false; old.root.visible = old.bits.visible = false;
    uni.shadow.value.set(w / 2, floor + 4, px * 1.2, .28);
    renderer.render(scene, camera);
    cur.bits.visible = true;
    return canvas.toDataURL("image/webp", .9);
  };
  for (const k of store.KEYS) snap[k] = {card: shoot(k, 520, 650, .72, true), thumb: shoot(k, 180, 180, .86, false)};
  cast(cur, null);
  return snap;
}

await document.fonts.load("700 100px Inter");
await document.fonts.load("500 30px Inter");
store.snap = stills();
size = "";
dispatchEvent(new Event("solea:stills"));
document.documentElement.classList.add("has3d");
renderer.setAnimationLoop(frame);
