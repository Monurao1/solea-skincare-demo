/* The six SOLÉA packs and their ingredients, built as real 3D geometry. Base of every pack sits at y = 0. */
import * as THREE from "three";

const V = (x, y) => new THREE.Vector2(x, y);
const col = (c) => new THREE.Color(c);

/* ---------- canvas textures ---------- */
function canvas(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const paper = (ink, sub) => canvas(640, 560, (g, w, h) => {
  g.fillStyle = "#f1eadb"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(120,100,70,${Math.random() * .07})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  g.fillStyle = ink; g.textAlign = "center";
  g.font = "600 118px Georgia, serif"; g.letterSpacing = "6px"; g.fillText("SOLÉA", w / 2, h * .52);
  g.font = "500 30px Inter, sans-serif"; g.letterSpacing = "9px"; g.fillText(sub, w / 2, h * .7);
});
const print = (ink, sub, size = 120) => canvas(800, 400, (g, w, h) => {
  g.fillStyle = ink; g.textAlign = "center";
  g.font = `600 ${size}px Georgia, serif`; g.letterSpacing = "8px"; g.fillText("SOLÉA", w / 2, h * .5);
  g.font = "500 36px Inter, sans-serif"; g.letterSpacing = "10px"; g.fillText(sub, w / 2, h * .72);
});

/* ---------- materials ---------- */
const std = (color, roughness = .5, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({color: col(color), roughness, metalness, ...more});
const gold = () => std("#f0c67a", .34, 1, {envMapIntensity: 1.7, emissive: col("#5a3c0c"), emissiveIntensity: .35});
const glass = (tint, dist, rough = .04, more = {}) => new THREE.MeshPhysicalMaterial({
  color: col("#ffffff"), transmission: 1, ior: 1.45, thickness: .7, roughness: rough, metalness: 0,
  attenuationColor: col(tint), attenuationDistance: dist, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.2, ...more,
});

const mesh = (geo, mat, y = 0, parent) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.y = y;
  parent?.add(m);
  return m;
};
const lathe = (pts, mat, parent, y = 0) => mesh(new THREE.LatheGeometry(pts.map(([x, py]) => V(x, py)), 72), mat, y, parent);
/** cylinder with softly rounded rims */
function puck(r, h, mat, y, parent, b = .04) {
  return lathe([[0, 0], [r - b, 0], [r - b * .3, b * .3], [r, b], [r, h - b], [r - b * .3, h - b * .3], [r - b, h], [0, h]], mat, parent, y);
}
/** a label wrapped round a bottle, facing the camera */
function wrap(r, h, arc, y, map, parent, more = {}) {
  const m = new THREE.MeshStandardMaterial({map, roughness: .72, transparent: !!more.transparent, depthWrite: !more.transparent});
  return mesh(new THREE.CylinderGeometry(r, r, h, 64, 1, true, -arc / 2, arc), m, y, parent);
}

/* ---------- the packs ---------- */
function tube() {
  const g = new THREE.Group();
  const H = 2.35, N = 60, M = 96, pos = [], uv = [], idx = [];
  for (let j = 0; j <= N; j++) {
    const t = j / N, e = t * t * (3 - 2 * t);
    const rx = .46 + .2 * Math.pow(t, .8), rz = .46 * (1 - Math.pow(e, 1.25)) + .018;
    for (let i = 0; i <= M; i++) {
      const u = i / M, th = (u - .5) * Math.PI * 2;
      pos.push(Math.sin(th) * rx, t * H, Math.cos(th) * rz);
      uv.push(u, t);
    }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) {
    const a = j * (M + 1) + i, b = a + M + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const skin = canvas(2048, 1536, (c, w, h) => {
    c.fillStyle = "#e7dac1"; c.fillRect(0, 0, w, h);
    c.textAlign = "center"; c.font = "400 92px Inter, sans-serif"; c.letterSpacing = "30px";
    c.fillStyle = "#574327"; c.fillText("SOLÉA", w / 2, h * .5);
    c.font = "500 34px Inter, sans-serif"; c.letterSpacing = "10px";
    c.fillText("JASMINE HAND CREAM", w / 2, h * .56); c.fillText("50 ml", w / 2, h * .6);
  });
  mesh(geo, new THREE.MeshPhysicalMaterial({map: skin, roughness: .46, clearcoat: .35, clearcoatRoughness: .4, side: THREE.DoubleSide}), .5, g);
  const ridges = canvas(1024, 96, (c, w, h) => {
    c.fillStyle = "#eee4d1"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#d5c6a8"; for (let x = 4; x < w; x += 22) c.fillRect(x, 0, 8, h);
  });
  const crimp = mesh(new THREE.BoxGeometry(1.33, .19, .05), std("#ffffff", .5, 0, {map: ridges, bumpMap: ridges, bumpScale: 2}), .5 + H + .07, g);
  crimp.scale.z = .9;
  puck(.47, .52, gold(), 0, g, .035);
  g.userData.height = .5 + H + .165;
  return g;
}

function serum() {
  const g = new THREE.Group();
  lathe([[0, 0], [.6, 0], [.68, .05], [.7, .16], [.7, 1.52], [.67, 1.66], [.55, 1.75], [.34, 1.8], [.3, 1.9], [0, 1.9]], glass("#f0b52c", 1.1), g);
  puck(.6, 1.28, new THREE.MeshPhysicalMaterial({color: col("#f2a80d"), roughness: .08, transmission: .7, thickness: 1, ior: 1.4, emissive: col("#7a4a00"), emissiveIntensity: .35}), .2, g, .1);
  mesh(new THREE.CylinderGeometry(.04, .025, 1.55, 12), glass("#ffffff", 9), .98, g);
  wrap(.706, .76, 1.75, .82, paper("#a9844a", "DEW SERUM"), g);
  puck(.39, .5, gold(), 1.88, g);
  puck(.31, .1, std("#efe7d8", .5), 2.38, g);
  lathe([[0, 0], [.23, 0], [.22, .26], [.235, .46], [.2, .62], [.11, .7], [0, .72]], std("#f0e8da", .42), g, 2.47);
  g.userData.height = 3.19;
  return g;
}

function dropper() {
  const g = new THREE.Group();
  const amber = glass("#8a3a06", .55, .05);
  lathe([[0, 0], [.56, 0], [.64, .06], [.66, .18], [.66, 1.42], [.62, 1.62], [.46, 1.79], [.3, 1.88], [.28, 2.06], [0, 2.06]], amber, g);
  puck(.55, 1.12, std("#3a1602", .25, 0, {transparent: false}), .14, g, .08).material = new THREE.MeshPhysicalMaterial({color: col("#6b2b04"), roughness: .1, transmission: .45, thickness: 1.2});
  wrap(.668, .82, 1.7, .84, paper("#5a3a22", "NIGHT OIL"), g);
  puck(.335, .09, gold(), 1.96, g, .02);
  puck(.33, .4, std("#17130f", .32), 2.05, g);
  lathe([[0, 0], [.2, 0], [.19, .24], [.21, .46], [.18, .62], [.1, .7], [0, .72]], std("#1b1613", .55), g, 2.44);
  g.userData.height = 3.16;
  return g;
}

function jar() {
  const g = new THREE.Group();
  lathe([[0, 0], [.9, 0], [1.02, .06], [1.07, .2], [1.08, .86], [1.04, .96], [0, .96]], glass("#eef6ff", 3, .42, {thickness: 1.4}), g);
  puck(.93, .68, std("#fbfaf6", .55), .14, g, .14);
  puck(1.1, .58, std("#f7f6f3", .34), .98, g, .08);
  puck(1.02, .045, std("#d9d6cf", .4), .945, g, .015);
  wrap(1.092, .52, 1.5, .48, print("rgba(130,136,146,.95)", "CLOUD CREAM", 150), g, {transparent: true}).renderOrder = 3;
  g.userData.height = 1.56;
  return g;
}

function mist() {
  const g = new THREE.Group();
  lathe([[0, 0], [.5, 0], [.57, .05], [.59, .14], [.59, 2.0], [.55, 2.1], [.4, 2.15], [.25, 2.17], [0, 2.17]], glass("#f4a9b8", 1.6, .3), g);
  puck(.5, 1.55, new THREE.MeshPhysicalMaterial({color: col("#f6b9c4"), roughness: .2, transmission: .55, thickness: .8}), .1, g, .08);
  wrap(.597, .62, 1.9, 1.02, print("#a67a3f", "ROSE MIST", 128), g, {transparent: true}).renderOrder = 3;
  puck(.37, .36, gold(), 2.14, g);
  puck(.25, .09, gold(), 2.49, g, .02);
  puck(.26, .36, gold(), 2.57, g);
  const nozzle = mesh(new THREE.CylinderGeometry(.045, .045, .03, 24), std("#ece9e2", .4), 2.76, g);
  nozzle.rotation.x = Math.PI / 2; nozzle.position.z = .262;
  puck(.2, .05, gold(), 2.93, g, .015);
  g.userData.height = 2.98;
  return g;
}

function pump() {
  const g = new THREE.Group();
  const cream = new THREE.MeshPhysicalMaterial({color: col("#ede6d6"), roughness: .48, clearcoat: .3, clearcoatRoughness: .45});
  const white = std("#f5f3ee", .34);
  lathe([[0, 0], [.6, 0], [.72, .07], [.76, .22], [.76, 1.5], [.71, 1.74], [.55, 1.93], [.36, 2.02], [.3, 2.1], [0, 2.1]], cream, g);
  wrap(.765, .62, 1.9, 1.0, print("#2b2a26", "MILK CLEANSER", 150), g, {transparent: true});
  puck(.34, .32, white, 2.08, g, .03);
  puck(.25, .1, white, 2.4, g, .02);
  mesh(new THREE.CylinderGeometry(.09, .09, .34, 24), white, 2.64, g);
  puck(.23, .18, white, 2.79, g, .04);
  const spout = mesh(new THREE.CapsuleGeometry(.075, .55, 6, 16), white, 2.9, g);
  spout.rotation.z = Math.PI / 2; spout.position.x = -.4;
  g.userData.height = 2.98;
  return g;
}

export const PACKS = {jasmine: tube, dew: serum, cloud: jar, night: dropper, rose: mist, milk: pump};

/* ---------- floating ingredients (about 1 unit across) ---------- */
function petalGeo(len, wide, cup, wave = 0) {
  const g = new THREE.PlaneGeometry(1, 1, 16, 20), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, t = p.getY(i) + .5;
    const w = wide * Math.pow(Math.sin(Math.PI * Math.min(.96, t * .86 + .07)), .75);
    const x = u * w / 2, y = t * len;
    p.setXYZ(i, x, y, cup * (u * u * w + t * t * len * .35) + wave * Math.sin(u * 5 + t * 7) * .05);
  }
  g.computeVertexNormals();
  return g;
}
const soft = (color, rough = .55, sheen = "#ffffff") => new THREE.MeshPhysicalMaterial({color: col(color), roughness: rough, side: THREE.DoubleSide, sheen: .6, sheenColor: col(sheen), emissive: col(color), emissiveIntensity: .12});
function flower() {
  const g = new THREE.Group(), geo = petalGeo(.52, .25, .35), mat = soft("#fbf8ef", .6);
  for (let i = 0; i < 6; i++) {
    const m = mesh(geo, mat, 0, g);
    m.rotation.z = (i / 6) * Math.PI * 2;
    m.rotation.x = .12;
  }
  mesh(new THREE.SphereGeometry(.07, 20, 14), std("#e8b93c", .5), 0, g).position.z = .05;
  const stem = mesh(new THREE.CylinderGeometry(.022, .03, .4, 10), std("#6d7d3f", .6), -.02, g);
  stem.rotation.x = Math.PI / 2; stem.position.z = -.2;
  return g;
}
const petal = (color, wave = 0) => () => {
  const g = new THREE.Group();
  mesh(petalGeo(.85, .7, .42, wave), soft(color, wave ? .75 : .5, "#ffd9df"), -.42, g);
  return g;
};
function drop(color) {
  return () => {
    const g = new THREE.Group();
    mesh(new THREE.SphereGeometry(.36, 40, 30), glass(color, .9, .02, {thickness: 1, ior: 1.5}), 0, g);
    return g;
  };
}
function almond() {
  const geo = new THREE.SphereGeometry(.5, 48, 36), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = y + .5;
    const taper = 1 - .55 * Math.pow(t, 3);
    const ridge = 1 + .018 * Math.sin(Math.atan2(z, x) * 22 + y * 6);
    p.setXYZ(i, x * .66 * taper * ridge, y * 1.06, z * .38 * taper * ridge);
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  mesh(geo, std("#a4652f", .72), 0, g);
  return g;
}
function leaf() {
  const g = new THREE.Group();
  mesh(petalGeo(.9, .42, .3), soft("#7f9a55", .55, "#d7e7b0"), -.45, g);
  return g;
}
function swirl() {
  const pts = [];
  for (let i = 0; i <= 140; i++) {
    const t = i / 140, a = t * Math.PI * 6.2, r = .46 * (1 - t) + .03;
    pts.push(new THREE.Vector3(Math.cos(a) * r, -.3 + t * .66, Math.sin(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 220, .15, 20, false), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const s = Math.floor(i / 21) / 220, c = curve.getPointAt(s), k = 1 - .82 * s * s;
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k);
  }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  mesh(geo, soft("#fbf7ee", .42), 0, g);
  mesh(new THREE.SphereGeometry(.15, 20, 14), soft("#fbf7ee", .42), 0, g).position.copy(pts[0]);
  return g;
}

export const INGREDIENTS = {
  jasmine: [flower, flower, flower, flower, leaf],
  dew: [drop("#ffc22e"), drop("#ffb000"), drop("#ffd04d"), drop("#ffc22e"), leaf],
  cloud: [swirl, swirl, leaf, swirl, leaf],
  night: [petal("#8e1f3c", 1), petal("#a52a32", 1), petal("#6f1530", 1), petal("#b5492e", 1), drop("#e08a20")],
  rose: [petal("#ee8fa6"), petal("#f4a8ba"), petal("#e27690"), petal("#f7bfca"), drop("#ffc2d0")],
  milk: [almond, almond, almond, leaf, almond],
};
