"use strict";
/* SOLÉA demo store: no backend. Bag and Studio edits stay in this browser (localStorage). */

const BASE = {
  jasmine: {name: "Jasmine Hand Cream", kind: "Hand cream", word: "JASMINE", sizes: [["30 ml", 990], ["50 ml", 1490]], bg: "#EEC3A0", hi: "#F6D8BF", tint: "#783e1429", h: 100, line: ["Soft hands,", "no hurry."], tags: ["JASMINE", "SHEA", "DAILY"], desc: "A soft jasmine cream for dry hands. Sinks in fast, nothing greasy on your phone."},
  dew: {name: "Dew Serum", kind: "Face serum", word: "DEW", sizes: [["15 ml", 1290], ["30 ml", 2190]], bg: "#E5BA45", hi: "#F1D375", tint: "#78500033", h: 100, line: ["Lit from", "within."], tags: ["JOJOBA", "GLOW", "AM · PM"], desc: "A weightless gold serum with jojoba. Wear it under anything, all year."},
  cloud: {name: "Cloud Cream", kind: "Face cream", word: "CLOUD", sizes: [["30 ml", 1699], ["50 ml", 2499]], bg: "#BCD0E6", hi: "#D7E4F2", tint: "#1e3c642b", h: 62, line: ["Light as", "air."], tags: ["SQUALANE", "OAT", "FACE"], desc: "Whipped moisture with squalane and oat. Holds all day without weight."},
  night: {name: "Night Oil", kind: "Face oil", word: "NIGHT", sizes: [["15 ml", 1690], ["30 ml", 2790]], bg: "#4B2A40", hi: "#6A405A", tint: "#ffdceb26", dark: true, h: 100, line: ["Sleep on", "it."], tags: ["ROSEHIP", "HIBISCUS", "PM"], desc: "Rosehip and hibiscus. Three drops as the last step of the night."},
  rose: {name: "Rose Mist", kind: "Face mist", word: "ROSE", sizes: [["50 ml", 790], ["100 ml", 1290]], bg: "#EEB9C6", hi: "#F7D3DB", tint: "#821e3c29", h: 100, line: ["One cool", "breath."], tags: ["DAMASK ROSE", "MIST", "FACE"], desc: "Steam distilled rose water in a soft mist. Over makeup, on the desk, anywhere."},
  milk: {name: "Milk Cleanser", kind: "Cleanser", word: "MILK", sizes: [["80 ml", 720], ["150 ml", 1190]], bg: "#AFC59C", hi: "#CBDBBC", tint: "#1e46192e", h: 100, line: ["Wash,", "gently."], tags: ["OAT MILK", "ALMOND", "GENTLE"], desc: "An oat and almond milk that lifts the day off and leaves your skin its oils."},
};
const KEYS = Object.keys(BASE);
/* floating layers: image, left %, top %, width vmin, blur px, depth */
const FLOATS = {
  jasmine: [["flower1", 16, 13, 13, 0, 1.2], ["flower2", 76, 46, 10, 0, 1], ["flower3", -3, 30, 18, 3, 2], ["flower4", 68, 14, 9, 1, .7], ["flower2", 88, 60, 17, 6, 2.6]],
  dew: [["drop1", 17, 14, 13, 0, 1.2], ["drop2", 75, 48, 10, 0, 1], ["drop3", -3, 30, 17, 3, 2], ["drop2", 70, 13, 6, 0, .7], ["drop1", 88, 60, 18, 6, 2.6]],
  cloud: [["swirl", 72, 50, 19, 0, 1.2], ["swirl", -4, 20, 17, 4, 2], ["leaf2", 22, 14, 9, 0, 1], ["leaf1", 72, 16, 9, 1, .7], ["swirl", 84, 62, 22, 7, 2.6]],
  night: [["dry2", 17, 14, 11, 0, 1.2], ["dry1", 75, 47, 12, 0, 1], ["dry4", -3, 28, 19, 3, 2], ["dry3", 70, 13, 10, 1, .7], ["dry2", 87, 60, 18, 6, 2.6]],
  rose: [["petal1", 17, 14, 13, 0, 1.2], ["petal2", 76, 46, 13, 0, 1], ["petal3", -3, 28, 17, 4, 2], ["petal4", 69, 14, 9, 1, .7], ["petal2", 86, 60, 22, 7, 2.6]],
  milk: [["almond1", 18, 14, 9, 0, 1.2], ["almond2", 76, 47, 10, 0, 1], ["almond3", -2, 28, 16, 4, 2], ["almond4", 70, 14, 8, 0, .7], ["almond1", 87, 60, 18, 7, 2.6]],
};
const INGREDIENTS = [
  ["Jasmine", "jasmine", "flower2", "Picked at dawn. Calms and softens."],
  ["Golden Jojoba", "dew", "drop1", "Closest thing to your own oil."],
  ["Oat Cream", "cloud", "swirl", "Holds water, settles redness."],
  ["Damask Rose", "rose", "petal2", "Distilled slow, never perfumed."],
  ["Sweet Almond", "milk", "almond1", "Lifts the day off, gently."],
];

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
let edits = load("solea-edits", {});
let bag = load("solea-bag", []).filter((l) => BASE[l.k] && BASE[l.k].sizes[l.s]);

const product = (k) => {
  const e = edits[k] || {};
  const b = BASE[k];
  const w = BASE[e.world] || b;
  return {...b, k, bg: w.bg, hi: w.hi, tint: w.tint, dark: !!w.dark, world: e.world || k, upload: e.photo || "", name: e.name || b.name, photo: e.photo || `img/${k}.webp`,
    sizes: b.sizes.map((s, i) => [s[0], i === b.sizes.length - 1 && e.price ? e.price : s[1]])};
};
const main = (q) => q.sizes[q.sizes.length - 1];
const bgOf = (q) => `radial-gradient(90% 75% at 50% 40%,${q.hi} 0%,${q.bg} 72%)`;
const vars = (q) => `--tint:${q.tint};--h:${q.h}%;--n:${Math.max(3.2, q.word.length)};--c:${q.dark ? "#fbede2" : "#1d1512"}`;

/* stills of the 3D models once they exist, the flat photo until then or after an upload */
const thumb = (q, alt = "") => {
  const s = !q.upload && window.SOLEA.snap?.[q.k];
  return `<img ${s ? 'class="snap"' : ""} src="${s ? s.thumb : q.photo}" alt="${esc(alt)}">`;
};
window.SOLEA = {product, KEYS};

/* ---------- header + bag ---------- */
function header() {
  const count = bag.reduce((n, l) => n + l.q, 0);
  $("#top").innerHTML = `<a class="logo" href="#/">SOLÉA<sup>®</sup></a>
    <nav><a href="#/shop">Shop</a><a href="#/inside">Ingredients</a><a href="#/ritual">Ritual</a><a href="#/studio">Dashboard</a></nav>
    <button class="bagbtn" data-open>Bag <i>${count}</i></button>`;
}
const subtotal = () => bag.reduce((n, l) => n + product(l.k).sizes[l.s][1] * l.q, 0);
function drawBag() {
  const lines = bag.map((l, i) => {
    const q = product(l.k);
    return `<div class="line-i"><div class="thumb" style="background:${q.bg}">${thumb(q)}</div>
      <div style="flex:1"><b>${esc(q.name)}</b><div style="opacity:.6">${q.sizes[l.s][0]}</div>
      <div class="qty"><button data-qty="${i},-1" aria-label="Less">−</button>${l.q}<button data-qty="${i},1" aria-label="More">+</button></div></div>
      <b>${inr(q.sizes[l.s][1] * l.q)}</b></div>`;
  }).join("");
  $("#bag").innerHTML = `<div class="bhead"><span>Your bag</span><button data-close aria-label="Close">×</button></div>
    <div class="lines">${lines || "<p style='opacity:.6'>Your bag is empty.</p>"}</div>
    ${bag.length ? `<div class="total"><span>Subtotal</span><span>${inr(subtotal())}</span></div>
    <a class="btn" href="#/checkout">Checkout →</a>` : `<a class="btn" href="#/shop" data-close>See the range</a>`}`;
}
function bagOpen(on) {
  document.body.classList.toggle("bagopen", on);
  document.body.classList.toggle("lock", on);
  $("#bag").inert = !on;
}
function syncBag() { save("solea-bag", bag); header(); drawBag(); }
function add(k, s, open = true) {
  const hit = bag.find((l) => l.k === k && l.s === s);
  if (hit) hit.q++; else bag.push({k, s, q: 1});
  syncBag();
  if (open) bagOpen(true);
}

/* ---------- hero ---------- */
const badgePath = Array.from({length: 44}, (_, i) => {
  const a = (i / 44) * Math.PI * 2, r = i % 2 ? 45 : 49;
  return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
}).join("") + "Z";

function stage(k) {
  const q = product(k), no = "0" + (KEYS.indexOf(k) + 1), [size, price] = main(q);
  const floats = FLOATS[k].map(([f, x, y, w, b, d], i) =>
    `<span class="ing" style="left:${x}%;top:${y}%;--w:${w}vmin;--b:${b}px;--d:${d};--del:${.1 + i * .06}s;--dur:${3 + i * .5}s"><img src="img/ing-${f}.webp" alt=""></span>`).join("");
  return `<div class="stage${q.dark ? " dark" : ""}" style="${vars(q)}">
    <div class="call"><span></span><p><b>${CALL[k][0]}</b><br>${CALL[k][1]}</p></div>
    <div class="word" aria-hidden="true">${q.word}</div>
    <div class="pwrap"><img src="${q.photo}" alt="${esc(q.name)}"></div>${floats}
    <div class="badge"><svg viewBox="-50 -50 100 100"><path d="${badgePath}"/></svg><span>N°${no}</span></div>
    <div class="info">
      <div class="mono">— ${no} / 06 · ${q.kind}</div>
      <h1><a href="#/p/${k}">${esc(q.name)}</a></h1>
      <p>${q.desc}</p>
      <div class="tags">${q.tags.map((t) => `<span>${t}</span>`).join("")}</div>
      <div class="buy"><span class="price">${inr(price)} <small>${size}</small></span><button class="pill" data-add="${k},${q.sizes.length - 1}">Add to bag <i>+</i></button></div>
    </div>
    <div class="side">${q.line[0]}<br>${q.line[1]}</div>
  </div>`;
}
let current = "jasmine", busy;
function hero() {
  const q = product(current);
  return `<div class="hero" id="hero" data-3d="hero" data-k="${current}">
    <div class="bg" style="background:${bgOf(q)}"></div><div class="flood"></div>
    <div id="stage">${stage(current)}</div>
    <div class="dock" role="group" aria-label="Choose a product">${KEYS.map((k) => {
      const p = product(k);
      return `<button data-pick="${k}" aria-pressed="${k === current}" style="background:${p.hi}">${thumb(p, p.name)}<span>${esc(p.name.toUpperCase())}</span></button>`;
    }).join("")}</div>
  </div>`;
}
function pick(k, btn) {
  if (k === current) return;
  current = k;
  const h = $("#hero"), flood = $(".flood", h), r = btn.getBoundingClientRect(), hr = h.getBoundingClientRect();
  const q = product(k);
  h.style.setProperty("--x", r.left + r.width / 2 - hr.left + "px");
  h.style.setProperty("--y", r.top + r.height / 2 - hr.top + "px");
  Object.assign(h.dataset, {k, x: r.left + r.width / 2 - hr.left, y: r.top + r.height / 2 - hr.top});
  flood.classList.remove("go");
  flood.style.background = bgOf(q);
  void flood.offsetWidth;
  flood.classList.add("go");
  $("#stage").innerHTML = stage(k);
  $$(".dock button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.pick === k));
  $("#top").style.color = q.dark ? "#fbede2" : "";
  clearTimeout(busy);
  busy = setTimeout(() => { $(".bg", h).style.background = bgOf(q); flood.classList.remove("go"); }, 700);
}

/* ---------- pages ---------- */
const CALL = {jasmine: ["JASMINE SAMBAC", "Madurai, TN"], dew: ["GOLDEN JOJOBA", "Cold pressed"], cloud: ["SQUALANE", "Plant derived"], night: ["HIBISCUS", "Sun dried"], rose: ["DAMASK ROSE", "Kannauj, UP"], milk: ["SWEET ALMOND", "Cold pressed"]};
const ASK = `<a class="ask" href="https://wa.me/918708186610?text=SKIN" target="_blank" rel="noopener">Aisi website chahiye? <b>WhatsApp karo →</b></a>`;
function home() {
  const cards = KEYS.map((k) => {
    const q = product(k), [, price] = main(q);
    return `<article class="card" style="${vars(q)}"><a class="art" href="#/p/${k}" style="background:${bgOf(q)}"><b aria-hidden="true">${q.word}</b><img src="${q.photo}" alt="${esc(q.name)}" loading="lazy">${!q.upload && window.SOLEA.snap ? `<img class="shot3d" src="${window.SOLEA.snap[k].card}" alt="">` : ""}</a>
      <div class="row"><span>${esc(q.name)}</span><span>${inr(price)} <button data-add="${k},${q.sizes.length - 1}" aria-label="Add ${esc(q.name)} to bag" style="font-weight:700;margin-left:8px;text-decoration:underline">Add +</button></span></div></article>`;
  }).join("");
  const inside = INGREDIENTS.map(([n, k, img, d], i) => `<div class="ic" style="background:${BASE[k].bg}"><img src="img/ing-${img}.webp" alt="" loading="lazy"><div class="mono">0${i + 1}</div><h3>${n}</h3><p>${d}</p></div>`).join("");
  const ritual = [["milk", "01", "Wash, gently.", "Massage the milk onto dry skin, add a little water, rinse."], ["rose", "02", "Mist.", "Two sprays of rose on damp skin. It helps everything after it."]]
    .map(([k, n, t, d]) => {
      const q = product(k);
      return `<section class="ritual" data-3d="ritual" data-k="${k}" style="background:${q.bg};${vars(q)}"><div class="water"></div><b aria-hidden="true">${q.word}</b><img src="${q.photo}" alt="${esc(q.name)}" loading="lazy">
        <div class="txt"><div class="mono">— ${n} · The ritual</div><h2>${t}</h2><p style="margin:12px 0">${d}</p><a href="#/p/${k}" style="font-weight:600;border-bottom:1.5px solid">${esc(q.name)} →</a></div></section>`;
    }).join("");
  return `${hero()}
    <section class="page" id="shop"><div class="mono">— The shelf</div><h2>Six things.<br>That's the range.</h2><div class="grid">${cards}</div></section>
    <section class="page" id="inside"><div class="mono">— What's inside</div><h2>Clean ingredients.<br>No fillers.</h2><div class="railwrap"><button class="arrow" data-rail="-1" aria-label="Previous ingredients">‹</button><div class="rail">${inside}</div><button class="arrow" data-rail="1" aria-label="More ingredients">›</button></div></section>
    <div id="ritual">${ritual}</div>
    <footer><div class="logo">SOLÉA<sup>®</sup></div>
      <p>SOLÉA is a demo brand. Products and prices are samples; no order is placed and no money is taken.</p>
      <p><a href="#/studio">Try the dashboard</a> · <a href="https://wa.me/918708186610?text=SKIN" target="_blank" rel="noopener">Get a website like this — Brandzivio</a></p></footer>`;
}

function pdp(k, s) {
  const q = product(k), [, price] = q.sizes[s];
  return `<div class="pdp">
    <div class="shot" data-3d="pdp" data-k="${k}" data-scale="${s === q.sizes.length - 1 ? 1 : .82}" style="background:${bgOf(q)};${vars(q)}"><b aria-hidden="true">${q.word}</b><img src="${q.photo}" alt="${esc(q.name)}"></div>
    <div class="det"><div class="mono"><a href="#/shop">Shop</a> — ${q.kind}</div><h1>${esc(q.name)}</h1>
      <div class="price">${inr(price)} <small>inclusive of all taxes</small></div>
      <p style="margin-top:14px;line-height:1.6;opacity:.75">${q.desc}</p>
      <div class="sizes" role="group" aria-label="Size">${q.sizes.map(([n], i) => `<button data-size="${k},${i}" aria-pressed="${i === s}">${n}</button>`).join("")}</div>
      <button class="btn" data-add="${k},${s}">Add to bag</button>
      <button class="btn line" data-buy="${k},${s}">Buy now with UPI</button>
      <div class="perks"><div><b>Delivery</b><br>2–4 days</div><div><b>Free shipping</b><br>over ₹999</div><div><b>Returns</b><br>30 days</div></div>
      ${ASK}
    </div></div>`;
}

function checkout() {
  if (!bag.length) return `<div class="done"><h2>Your bag is empty</h2><a class="btn" style="max-width:260px;margin:24px auto" href="#/shop">See the range</a></div>`;
  const items = bag.map((l) => { const q = product(l.k); return `<div class="line-i"><div class="thumb" style="background:${q.bg}">${thumb(q)}</div><div style="flex:1"><b>${esc(q.name)}</b><div style="opacity:.6">${q.sizes[l.s][0]} · Qty ${l.q}</div></div><b>${inr(q.sizes[l.s][1] * l.q)}</b></div>`; }).join("");
  return `<div class="checkout"><form id="pay" autocomplete="off">
      <div class="note">Demo checkout: details are not saved or sent, and no money is taken. Sample details are filled in.</div>
      <h3 style="margin-top:20px">Delivery</h3>
      <label class="f">Full name<input value="Ananya Sharma" required></label>
      <label class="f">Address<input value="12th Main, Koramangala" required></label>
      <label class="f">City and PIN<input value="Bengaluru 560034" required></label>
      <h3 style="margin-top:22px">Payment</h3>
      <label class="pay"><input type="radio" name="m" value="UPI" checked><b>UPI</b><small>GPay · PhonePe · Paytm</small></label>
      <label class="pay"><input type="radio" name="m" value="Cash on delivery"><b>Cash on delivery</b><small>Pay at the door</small></label>
      <button class="btn" id="paybtn">Place demo order · ${inr(subtotal())}</button>
    </form>
    <div class="box">${items}<div class="total"><span>Total</span><span>${inr(subtotal())}</span></div></div></div>`;
}

function studio(k) {
  const q = product(k), [size, price] = main(q);
  return `<div class="studio">
    <div class="box"><div class="mono">Brandzivio Studio — demo</div><h2 style="font-size:30px">Photo ya rate badlo</h2>
      <p style="font-size:13px;opacity:.65;margin-top:8px">No developer needed. In this demo the changes stay in your own browser only.</p>
      <div class="swatches" role="group" aria-label="Product">${KEYS.map((x) => `<button data-edit="${x}" aria-pressed="${x === k}" style="background:${BASE[x].bg}">${thumb(product(x), product(x).name)}</button>`).join("")}</div>
      <div class="mono" style="margin-top:14px">Colour world</div>
      <div class="swatches">${KEYS.map((x) => `<button data-world="${k},${x}" aria-label="${BASE[x].word} colour" aria-pressed="${x === q.world}" style="background:${BASE[x].bg}"></button>`).join("")}</div>
      <label class="f">Product name<input id="s-name" maxlength="28" value="${esc(q.name)}"></label>
      <label class="f">Price for ${size} (₹)<input id="s-price" inputmode="numeric" maxlength="6" value="${price}"></label>
      <label class="f">New photo (PNG with no background looks best)<input id="s-photo" type="file" accept="image/*"><br><span class="upload">Upload Photo</span></label>
      <div class="saved" id="s-ok" role="status"></div>
      <a class="btn" href="#/p/${k}">See it on the store →</a>
      <button class="btn line" data-reset="${k}">Reset this product</button>
      ${ASK}
    </div>
    <div class="preview" id="s-prev" data-3d="preview" data-k="${k}" style="background:${bgOf(q)};${vars(q)}">${preview(k)}</div></div>`;
}
function preview(k) {
  const q = product(k), [size, price] = main(q);
  return `<b aria-hidden="true">${q.word}</b><img src="${q.photo}" alt=""><div class="cap" style="color:var(--c)">${esc(q.name)}<br>${inr(price)} · ${size}</div>`;
}
function setEdit(k, field, value) {
  const next = {...edits, [k]: {...edits[k], [field]: value}};
  const ok = save("solea-edits", next);
  edits = next;
  const prev = $("#s-prev"), gl = $(".gl", prev);
  prev.innerHTML = preview(k);
  if (gl) prev.prepend(gl);
  drawBag();
  $("#s-ok").textContent = ok ? "✓ Saved — store updated" : "Shown here, but too large to keep after reload";
}
function photo(k, file) {
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const s = Math.min(1, 1000 / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = img.width * s; c.height = img.height * s;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    setEdit(k, "photo", c.toDataURL("image/webp", .88));
  };
  img.onerror = () => { URL.revokeObjectURL(url); $("#s-ok").textContent = "That file is not a readable image"; };
  img.src = url;
}

/* ---------- routing ---------- */
let watcher;
function route() {
  const [, page = "", arg] = location.hash.split("/");
  const app = $("#app"), key = BASE[arg] ? arg : "cloud";
  bagOpen(false);
  if (page === "p") app.innerHTML = pdp(key, BASE[key].sizes.length - 1);
  else if (page === "checkout") app.innerHTML = checkout();
  else if (page === "studio") app.innerHTML = studio(key);
  else if (!$("#hero")) app.innerHTML = home();
  const isHome = !["p", "checkout", "studio"].includes(page);
  document.body.classList.toggle("inner", !isHome);
  const target = isHome && page && document.getElementById(page);
  if (target) target.scrollIntoView(); else window.scrollTo({top: 0, behavior: "instant"});
  watcher?.disconnect();
  watcher = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("in")), {threshold: .35});
  $$(".ritual").forEach((el) => watcher.observe(el));
  onScroll();
}
function onScroll() {
  const inner = document.body.classList.contains("inner");
  const past = scrollY > innerHeight * .75;
  document.body.classList.toggle("scrolled", past);
  const moved = scrollY > 40;
  $("#top").classList.toggle("solid", inner || moved);
  $("#top").style.color = !inner && !moved && BASE[current].dark ? "#fbede2" : "";
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("button,a");
  if (e.target.id === "shade") return bagOpen(false);
  if (!t) return;
  const d = t.dataset;
  if (d.pick) pick(d.pick, t);
  else if (d.add) { const [k, s] = d.add.split(","); add(k, +s); }
  else if (d.buy) { const [k, s] = d.buy.split(","); add(k, +s, false); location.hash = "#/checkout"; }
  else if (d.size) {
    const [k, s] = d.size.split(","), shot = $(".pdp .shot"), tmp = document.createElement("div");
    tmp.innerHTML = pdp(k, +s);
    $(".pdp .det").replaceWith($(".det", tmp));
    shot.dataset.scale = +s === product(k).sizes.length - 1 ? 1 : .82;
  }
  else if (d.rail) $(".rail").scrollBy({left: d.rail * 336, behavior: "smooth"});
  else if (d.world) { const [k, w] = d.world.split(","); setEdit(k, "world", w); route(); }
  else if ("open" in d) bagOpen(true);
  else if ("close" in d) bagOpen(false);
  else if (d.qty) { const [i, n] = d.qty.split(",").map(Number); bag[i].q += n; if (bag[i].q < 1) bag.splice(i, 1); syncBag(); }
  else if (d.edit) location.hash = "#/studio/" + d.edit;
  else if (d.reset) { delete edits[d.reset]; save("solea-edits", edits); route(); }
});
document.addEventListener("input", (e) => {
  const k = BASE[location.hash.split("/")[2]] ? location.hash.split("/")[2] : "cloud";
  if (e.target.id === "s-name") setEdit(k, "name", e.target.value.trim());
  if (e.target.id === "s-price") { e.target.value = e.target.value.replace(/\D/g, ""); setEdit(k, "price", +e.target.value || undefined); }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "s-photo" && e.target.files[0]) photo(BASE[location.hash.split("/")[2]] ? location.hash.split("/")[2] : "cloud", e.target.files[0]);
});
document.addEventListener("submit", (e) => {
  if (e.target.id !== "pay") return;
  e.preventDefault();
  const method = new FormData(e.target).get("m"), total = subtotal(), button = $("#paybtn");
  button.disabled = true;
  button.textContent = method === "UPI" ? "Waiting for UPI… (demo)" : "Placing order…";
  setTimeout(() => {
    bag = []; syncBag();
    $("#app").innerHTML = `<div class="done"><div class="tick">✓</div><h2>Demo order confirmed</h2><p style="margin-top:10px;opacity:.65">${inr(total)} · ${method} · no money was taken</p><a class="btn" style="max-width:260px;margin:28px auto" href="#/">Back to the store</a></div>`;
  }, 1400);
});
addEventListener("keydown", (e) => e.key === "Escape" && bagOpen(false));
addEventListener("pointermove", (e) => {
  const h = $("#hero");
  if (!h || e.pointerType !== "mouse") return;
  h.style.setProperty("--px", (e.clientX / innerWidth - .5) * 14 + "px");
  h.style.setProperty("--py", (e.clientY / innerHeight - .5) * 14 + "px");
}, {passive: true});
addEventListener("scroll", onScroll, {passive: true});
addEventListener("hashchange", () => {
  const page = location.hash.split("/")[1] || "";
  if (!["p", "checkout", "studio"].includes(page) && document.body.classList.contains("inner")) $("#app").innerHTML = "";
  route();
});

header();
drawBag();
route();
addEventListener("solea:stills", () => {
  header(); drawBag();
  const y = scrollY;
  $("#app").innerHTML = "";
  route();
  if (y > 0) window.scrollTo({top: y, behavior: "instant"});
});
