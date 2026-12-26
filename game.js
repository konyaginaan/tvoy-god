"use strict";
{
const Y = window.YEAR, $ = id => document.getElementById(id);
const NAMES = "Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь".split(" ");
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- сохранение ---------- */
const KEY = "god-v1"; let seen = new Set();
try { seen = new Set(JSON.parse(localStorage.getItem(KEY) || "[]").filter(m => m >= 1 && m <= 12)); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch (e) {} };
/* ---------- гора. Один экран - один месяц. Мир меряется в ширинах картинки: сцена 1 x 1.5 ---------- */
const H = 1.5, TOP = 12;
const file = window.FILE || (s => Promise.resolve(s)); // в подарочной версии расшифровывает фото
const load = src => { const i = new Image(); i.src = src; return i; };
const ok = i => i && i.complete && i.naturalWidth, pics = Array(13).fill(null);
const want = i => { if (i >= 0 && i <= TOP && !pics[i]) { const n = i + 1; pics[i] = load(`art/m${String(n).padStart(2, "0")}.jpg`); } return pics[i]; };
const geo = i => window.GEO[i + 1] || window.GEO[1]; // центр и радиус медальона: x, y, r
const A = {}; for (const n of ["man-front", "man-side", "man-back", "cat-sit", "cat-walk", "cat-sleep", "cloud1", "cloud2", "cloud3", "cloud4", "gift2", "she-walk", "she-give", "hug"]) A[n] = load(`art/${n}.webp`);
const base = () => 0; // низ сцены
/* тропа внутри сцены: x, y от верха, рост героя */
const PATH = [[.497, 1.5, .40], [.49, 1.30, .37], [.485, 1.13, .335], [.46, .955, .31], [.60, .915, .295], [.76, .835, .28], [.765, .75, .265], [.67, .68, .25], [.58, .54, .235], [.50, .36, .225], [.50, .27, .215], [.525, .17, .205], [.47, .06, .20]];
const STOP = 3; // точка у медальона
/* вершина: прямо по ступеням, потом влево, чтобы не заслонять подарок */
const SUMMIT = [[.5, 1.5, .3], [.5, 1.33, .29], [.5, 1.16, .275], [.42, 1.115, .27], [.33, 1.10, .27]], GIFT = { x: .485, y: .725, w: .2 };
const pts = []; for (let i = 0; i <= TOP; i++) (i === TOP ? SUMMIT : PATH).forEach((p, k) => pts.push({ x: p[0], y: p[1] - H, h: p[2], m: i, k }));
const seg = []; let LEN = 0; for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], jump = p.m !== q.m, l = jump ? .16 : Math.hypot(q.x - p.x, q.y - p.y) * .33 / ((p.h + q.h) / 2); seg.push({ p, q, a: LEN, l, jump }); LEN += l; }
const at = d => { d = clamp(d, 0, LEN - .0001); let i = 0; while (i < seg.length - 1 && d > seg[i].a + seg[i].l) i++; const s = seg[i], t = clamp((d - s.a) / s.l, 0, 1); return { x: lerp(s.p.x, s.q.x, t), y: lerp(s.p.y, s.q.y, t), h: lerp(s.p.h, s.q.h, t), dx: s.jump ? 0 : (s.q.x - s.p.x) / s.l, dy: s.jump ? -1 : (s.q.y - s.p.y) / s.l, m: t < .5 ? s.p.m : s.q.m, jump: s.jump ? t : -1 }; };
const LV = Array.from({ length: TOP + 1 }, (_, m) => { const a = seg.filter(s => s.p.m === m && !s.jump), z = a[a.length - 1]; const e = a.find(s => m < TOP && s.q.k === 7) || z; return [a[0].a + .1, e.a + e.l - .001]; }); // уровень кончается, как только он заходит за медальон
const stops = NAMES.map((_, m) => ({ m, d: seg.find(s => s.p.m === m && s.p.k === STOP).a }));
const gift = { m: TOP, gift: true, d: LEN - .02, t: 0 }; stops.push(gift);
const thumbs = {}; const thumb = m => { const it = (Y.months[m + 1] || [])[0], src = it && (it.type === "video" ? it.poster : it.src); if (!src) return null; if (!thumbs[m]) { const i = thumbs[m] = new Image(); file(src).then(u => i.src = u, () => { delete thumbs[m]; }); } return thumbs[m]; };
const warm = m => { for (const it of Y.months[m + 1] || []) file(it.type === "video" ? it.poster : it.src).catch(() => 0); };
const hero = { d: .12, v: 0, dir: 1, walk: 0 }, cat = { d: 0, v: 0, dir: 1, walk: 0, rest: 0 };
let near = null, cur = 0, trans = null, panX = null, OY = 0, VW = 1, VH = 1, DPR = 1, S = 1, OX = 0;

/* ---------- звук: своя мелодия музыкальной шкатулки ---------- */
let ac, vol, on = true, beat = 0, nextT = 0;
const SONG = [[0, 4, 7, 11, 12, 11, 7, 4], [9, 12, 16, 19, 16, 12, 9, 12], [5, 9, 12, 16, 17, 16, 12, 9], [7, 11, 14, 17, 19, 14, 11, 7]];
function note(st, t, v, len = 1.6) { for (const [k, g] of [[1, 1], [3.01, .16]]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = 261.6 * k * 2 ** (st / 12); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * g, t + .01); e.gain.exponentialRampToValueAtTime(.0001, t + len / k); o.connect(e).connect(vol); o.start(t); o.stop(t + len); } }
function tune() { if (!ac || ac.state !== "running") return; if (nextT < ac.currentTime) nextT = ac.currentTime + .05; while (nextT < ac.currentTime + .4) { const bar = SONG[(beat >> 3) % 4], n = beat % 8; if (n !== 7 || beat % 16 === 15) note(bar[n] + (beat % 64 > 31 && n % 2 ? 12 : 0), nextT, .1); if (!n) note(bar[0] - 12, nextT, .13, 2.6); beat++; nextT += .36; } }
setInterval(tune, 150);
const level = () => { if (ac) vol.gain.setTargetAtTime(on && !quiet ? .8 : 0, ac.currentTime, .15); };
let quiet = false;
const chime = () => { if (ac && on) [12, 16, 19, 24].forEach((n, i) => note(n, ac.currentTime + i * .09, .14)); };
$("snd").onclick = () => { on = !on; $("mute").setAttribute("visibility", on ? "hidden" : "visible"); level(); };
/* ---------- управление ---------- */
const keys = {}, joy = { id: null, x: 0, y: 0, dx: 0, dy: 0 }; let mode = "start", moved = 0;
addEventListener("keydown", e => { if (mode === "walk") { keys[e.code] = 1; if ((e.code === "Enter" || e.code === "Space") && !$("go").hidden && document.activeElement !== $("go")) { e.preventDefault(); $("go").click(); } } else if (e.code === "Escape" && mode === "album") $("ax").click(); else if (mode === "album" && /Arrow(Left|Right)/.test(e.code)) { e.preventDefault(); slide(e.code === "ArrowRight" ? 1 : -1); } });
addEventListener("keyup", e => { keys[e.code] = 0; });
const cv = $("c"), stick = $("joy");
cv.addEventListener("pointerdown", e => { if (mode !== "walk" || joy.id !== null) return; joy.id = e.pointerId; joy.x = e.clientX; joy.y = e.clientY; joy.dx = joy.dy = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} stick.hidden = false; stick.style.left = joy.x + "px"; stick.style.top = joy.y + "px"; stick.firstElementChild.style.translate = "0 0"; });
cv.addEventListener("pointermove", e => { if (e.pointerId !== joy.id) return; let x = e.clientX - joy.x, y = e.clientY - joy.y; const l = Math.hypot(x, y), k = l > 46 ? 46 / l : 1; x *= k; y *= k; joy.dx = x / 46; joy.dy = y / 46; stick.firstElementChild.style.translate = `${x}px ${y}px`; });
const drop = () => { joy.id = null; joy.dx = joy.dy = 0; stick.hidden = true; };
cv.addEventListener("pointerup", e => { if (e.pointerId !== joy.id) return; const tap = Math.hypot(e.clientX - joy.x, e.clientY - joy.y) < 8; drop(); if (tap && near && near !== "final" && inFrame(near, e.clientX, e.clientY)) act(near); });
cv.addEventListener("pointercancel", e => { if (e.pointerId === joy.id) drop(); });
addEventListener("blur", () => { drop(); for (const k in keys) keys[k] = 0; });
/* ---------- альбом ---------- */
let current = null; const reel = $("reel");
const page = () => Math.round(reel.scrollLeft / (reel.clientWidth || 1));
const slide = d => reel.scrollTo({ left: (page() + d) * reel.clientWidth, behavior: "smooth" });
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e; };
function turnPage() { const n = reel.children.length, p = clamp(page(), 0, n - 1); $("pg").textContent = `${p + 1} из ${n}`; $("prev").style.visibility = p ? "" : "hidden"; $("next").style.visibility = p < n - 1 ? "" : "hidden"; [...reel.children].forEach((f, i) => { const v = f.querySelector("video"); if (v && i !== p) v.pause(); }); }
reel.addEventListener("scroll", turnPage, { passive: true }); $("prev").onclick = () => slide(-1); $("next").onclick = () => slide(1);
function openAlbum(s) {
  current = s; mode = "album"; drop(); $("go").hidden = $("tip").hidden = true; $("am").textContent = NAMES[s.m]; reel.replaceChildren();
  const list = Y.months[s.m + 1] || [];
  for (const it of list) { const f = el("figure"), c = el("div", "card"); let m;
    if (it.type === "video") { m = el("video"); m.controls = true; m.playsInline = true; m.preload = "metadata"; if (it.poster) file(it.poster).then(u => m.poster = u, () => 0); m.onplay = () => { quiet = true; level(); }; m.onpause = m.onended = () => { quiet = false; level(); }; } else { m = el("img"); m.alt = it.caption || NAMES[s.m]; }
    file(it.src).then(u => m.src = u, () => c.append(el("figcaption", "", "Не загрузилось. Проверь интернет и открой месяц ещё раз"))); c.append(m); if (it.caption) c.append(el("figcaption", "", it.caption)); f.append(c); reel.append(f); }
  if (!list.length) for (const n of Y.empty || ["Место для фото", "Место для видео", "Место для фото"]) { const f = el("figure"), c = el("div", "card"), b = el("div", "blank"); b.append(el("b", "", n), el("span", "", NAMES[s.m])); c.append(b); f.append(c); reel.append(f); }
  $("album").hidden = false; reel.scrollLeft = 0; turnPage();
}
const act = s => { if (!s.gift) openAlbum(s); else if (seen.size === 12) openGift(); };
$("go").onclick = () => { if (near) act(near); };
function openGift() {
  mode = "gift"; drop(); $("go").hidden = $("tip").hidden = true; gift.t = performance.now() / 1000; chime(); burst(gift);
  setTimeout(() => { chime(); burst(gift); }, OPEN * 1000); setTimeout(() => $("veil").classList.add("on"), 6600); setTimeout(() => { openFinal(); $("veil").classList.remove("on"); }, 7350);
}
$("ax").onclick = () => {
  reel.replaceChildren(); $("album").hidden = true; mode = "walk"; quiet = false; level(); const s = current, n = s.m + 1;
  if (!seen.has(n)) { seen.add(n); save(); chime(); burst(s); hud(); if (seen.size === 12) say("Весь год пройден. Поднимайся на вершину, там подарок", 7000); }
};
let tipT; const say = (t, ms) => { $("tip").textContent = t; $("tip").hidden = false; clearTimeout(tipT); tipT = setTimeout(() => $("tip").hidden = true, ms); };
function hud() { $("num").textContent = `${seen.size} из 12`; $("dial").innerHTML = Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6, m = i + 1; return `<circle cx="${Math.sin(a) * 12}" cy="${-Math.cos(a) * 12}" r="2.6" fill="${seen.has(m) ? "#f6c768" : "#fff4"}"/>`; }).join(""); }
/* ---------- финал ---------- */
function openFinal() {
  mode = "final"; drop(); $("go").hidden = $("tip").hidden = true; $("ft").textContent = Y.finalTitle; $("fx").textContent = Y.finalText; $("fs").textContent = Y.finalSign || "";
  const k = Y.ticket, box = $("ticket"), top = el("div", "top"), when = el("div", "when"), stub = el("div", "stub"); box.replaceChildren(top, when, stub);
  top.append(el("h2", "", k ? k.title : "Билет на двоих")); if (k && k.place) top.append(el("p", "", k.place));
  top.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 120 70" aria-hidden="true"><path d="M6 14 30 10 48 22 68 30 74 52 104 58 112 34 68 30"/>' + [[6,14],[30,10],[48,22],[68,30],[74,52],[104,58],[112,34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.4"/>`).join("") + "</svg>");
  when.append(el("b", "", k ? k.date : "Скоро"), el("span", "", k ? k.details || "" : "Приглашение ещё пишется"));
  stub.append(el("b", "", "Оторви и узнай когда")); if (k && k.note) stub.prepend(el("span", "", k.note));
  stub.tabIndex = 0; stub.setAttribute("role", "button"); let x0 = null;
  const tear = () => { if (!stub.classList.contains("torn")) { stub.style.translate = stub.style.rotate = ""; stub.classList.add("torn"); $("final").classList.add("fly"); chime(); } };
  stub.onpointerdown = e => { x0 = [e.clientX, e.clientY]; stub.setPointerCapture(e.pointerId); };
  stub.onpointermove = e => { if (!x0) return; const x = e.clientX - x0[0], y = Math.max(0, e.clientY - x0[1]); stub.style.translate = `${x}px ${y}px`; stub.style.rotate = x / 12 + "deg"; };
  stub.onpointerup = () => { x0 = null; tear(); }; stub.onkeydown = e => { if (e.code === "Enter" || e.code === "Space") tear(); };
  $("final").classList.remove("fly"); $("final").hidden = false; chime();
}
$("again").onclick = () => { $("final").hidden = true; gift.t = SHE.t = 0; cur = TOP; hero.d = LV[TOP][1] - .25; hero.v = 0; cat.d = hero.d - .13; mode = "walk"; };
/* ---------- ход игры ---------- */
const g = cv.getContext("2d"), FACE = '"Yeseva One",Georgia,serif';
function size() { DPR = Math.min(devicePixelRatio || 1, 2); VW = innerWidth; VH = innerHeight; S = Math.min(VW / .8, VH / H); OY = (VH - S * H) * .5; panX = null; cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); }
addEventListener("resize", size); size();
const sx = x => OX + x * S, sy = y => OY + (y + H) * S;
const disc = s => { if (s.gift) return [sx(GIFT.x), sy(GIFT.y - H), GIFT.w * S * .5]; const [x, y, r] = geo(s.m); return [sx(x), sy(base(s.m) - H + y), r * S]; };
const inFrame = (s, px, py) => { const [x, y, r] = disc(s); return Math.hypot(px - x, py - y) < r * 1.3; };

/* золотая пыль, лепестки, листья */
const AIR = "gold petal petal petal gold gold gold gold leaf leaf rain gold".split(" "), bits = [], any = a => a[Math.random() * a.length | 0];
const TINT = { petal: ["#ffe3ea", "#fff6ea", "#f3b9c8"], leaf: ["#d98b2b", "#b9512a", "#ecc05a"], conf: ["#f6c768", "#fff0c2", "#d99a3a", "#e8d6b0", "#8fb0ff"] };
function born(kind, x, y) { const r = Math.random; return { kind, x: x ?? r() * VW, y: y ?? r() * VH, z: .5 + r() * .8, a: r() * 6.3, s: r() * 6.3, t: 0, c: TINT[kind] && any(TINT[kind]) }; }
function star(q) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? q * .22 : q; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } g.fill(); }
function burst(s) { const [x, y, r] = disc(s); for (let i = 0; i < 70; i++) { const a = Math.random() * 6.3, b = born("conf", x + Math.cos(a) * r, y + Math.sin(a) * r), k = 90 + Math.random() * 300; b.vx = Math.cos(a) * k; b.vy = Math.sin(a) * k - 160; bits.push(b); } }
function air(dt, dy, m) {
  const kind = AIR[m], N = calm ? 0 : { gold: 22, petal: 20, leaf: 16, rain: 34 }[kind]; let n = 0; for (const b of bits) if (b.kind === kind) n++;
  if (n < N && Math.random() < .5) bits.push(born(kind, undefined, kind === "gold" ? undefined : -20));
  for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt; b.y -= dy * b.z; let al = Math.min(1, b.t * 2); if ((b.kind !== kind && b.kind !== "conf") || (b.kind === "gold" && b.t > 9)) b.out = (b.out || 0) + dt; if (b.out) al *= Math.max(0, 1 - b.out); g.save();
    if (b.kind === "conf") { b.vy += 420 * dt; b.vx *= .985; b.x += b.vx * dt; b.y += b.vy * dt; g.translate(b.x, b.y); g.rotate(b.a + b.t * 3); g.globalAlpha = Math.max(0, 1 - b.t / 2.6); g.fillStyle = b.c; star(6 + b.z * 5); if (b.t > 2.6) b.out = 2; }
    else if (b.kind === "gold") { b.x += Math.sin(b.t * .6 + b.s) * 6 * dt; b.y -= 5 * dt; g.translate(b.x, b.y); g.globalAlpha = al * (.25 + .75 * Math.abs(Math.sin(b.t * 1.3 + b.s))); g.fillStyle = "#ffdf8f"; star(4 + b.z * 4); }
    else if (b.kind === "rain") { b.y += 560 * b.z * dt; b.x -= 60 * dt; g.globalAlpha = al * .35; g.strokeStyle = "#e9dcc0"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x + 1.8, b.y - 18 * b.z); g.stroke(); }
    else { b.y += (b.kind === "leaf" ? 46 : 34) * b.z * dt; b.x += (Math.sin(b.t * 1.3 + b.s) * 30 - 12) * dt; g.translate(b.x, b.y); g.rotate(b.a + Math.sin(b.t + b.s)); g.scale(1, .35 + .65 * Math.abs(Math.cos(b.t * 1.7 + b.s))); g.globalAlpha = al * .95; g.fillStyle = b.c; const q = (b.kind === "leaf" ? 8 : 5.5) * b.z; g.beginPath(); g.moveTo(-q, 0); g.quadraticCurveTo(0, -q, q, 0); g.quadraticCurveTo(0, q, -q, 0); g.fill(); }
    g.restore(); if (b.y > VH + 40 || b.y < -80 || b.x < -60 || b.x > VW + 60 || b.out > 1) bits.splice(i, 1); }
}

/* медальон: название месяца, а после просмотра первое фото */
function medal(s, t) {
  const [x, y, r] = disc(s), done = seen.has(s.m + 1), im = done && thumb(s.m); if (y + r < 0 || y - r > VH) return; g.save(); g.beginPath(); g.arc(x, y, r + 1, 0, 7); g.clip();
  if (ok(im)) { const k = Math.max(2 * r / im.naturalWidth, 2 * r / im.naturalHeight); g.drawImage(im, x - im.naturalWidth * k / 2, y - r - (im.naturalHeight * k - 2 * r) * .28, im.naturalWidth * k, im.naturalHeight * k); }
  else { const p = g.createRadialGradient(x, y - r * .2, 0, x, y, r * 1.1); p.addColorStop(0, "#2b3f8f"); p.addColorStop(1, "#111a45"); g.fillStyle = p; g.fillRect(x - r - 2, y - r - 2, 2 * r + 4, 2 * r + 4);
    g.fillStyle = "#f3cf83"; for (let i = 0; i < 16; i++) { const a = i * 2.4 + s.m, q = r * (.52 + (i * 37 % 40) / 100); g.save(); g.translate(x + Math.cos(a) * q, y + Math.sin(a) * q); g.globalAlpha = .35 + .5 * Math.abs(Math.sin(t * .8 + i)); star(r * (i % 4 ? .025 : .06)); g.restore(); }
    g.textAlign = "center"; g.textBaseline = "middle"; let f = r * .5; g.font = `${f}px ${FACE}`; const w = g.measureText(NAMES[s.m]).width; if (w > r * 1.6) g.font = `${f * r * 1.6 / w}px ${FACE}`; g.shadowColor = "#0a1030"; g.shadowBlur = 12 * DPR; g.fillStyle = "#ffe2a0"; g.fillText(NAMES[s.m], x, y); }
  g.restore(); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.lineWidth = r * .05; g.strokeStyle = "#0a103055"; g.stroke();
  if (near === s && mode === "walk") { g.globalAlpha = .5 + .35 * Math.sin(t * 3.2); g.shadowColor = "#ffdf8a"; g.shadowBlur = 30 * DPR; g.strokeStyle = "#ffe9a8"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } g.restore();
}

/* бумажные фигурки: покачиваются при ходьбе */
function puppet(im, x, y, h, flip, tilt, hop) {
  if (!ok(im)) return; const w = h * im.naturalWidth / im.naturalHeight; g.save(); g.translate(x, y); g.save(); g.scale(1, .22); const q = Math.min(w, h) * .55, p = g.createRadialGradient(0, 0, 0, 0, 0, q); p.addColorStop(0, "#0b1030a0"); p.addColorStop(1, "#0b103000"); g.fillStyle = p; g.beginPath(); g.arc(0, 0, q, 0, 7); g.fill(); g.restore();
  g.translate(0, -hop); g.rotate(tilt); if (flip) g.scale(-1, 1); g.drawImage(im, -w / 2, -h * .985, w, h); g.restore();
}
/* вершина: она выходит с подарком, дарит, коробка раскрывается, они обнимаются */
const SHE = { t: 0, stop: .61, from: 1.05, y: 1.105, h: .262, walk: 3.4 }, OPEN = 2.6;
function meet(t) {
  if (cur !== TOP || !SHE.t) return; const q = gift.t ? t - gift.t : -1, w = clamp((t - SHE.t) / SHE.walk, 0, 1), y = sy(SHE.y - H), h = SHE.h * S;
  if (q > OPEN - .4) { const e = soft((q - OPEN + .4) / .4); if (q < OPEN) puppet(A["she-give"], sx(SHE.stop), y, h, false, 0, 0); g.save(); g.globalAlpha = e; halo(sx(.46), y - h * .55, h * 1.1, .4); puppet(A.hug, sx(.46), y, h * 1.03 * (.96 + .04 * e), false, Math.sin(t * 1.5) * .012, 0); g.restore(); }
  else if (w < 1) { const s = (t - SHE.t) * 2.5; puppet(A["she-walk"], sx(lerp(SHE.from, SHE.stop, w)), y, h, false, Math.sin(s * Math.PI) * .035, Math.abs(Math.cos(s * Math.PI)) * h * .025); }
  else { halo(sx(.5), y - h * .78, h * .5, .3 + .1 * Math.sin(t * 2.4)); puppet(A["she-give"], sx(SHE.stop), y, h, false, Math.sin(t * 1.5) * .006, 0); }
  if (q >= 0 && q < OPEN + .3) { const im = A.gift2, a = soft(q / .5), z = clamp((OPEN + .3 - q) / .3, 0, 1), k = a * (1 + .1 * Math.exp(-q * 4) * Math.cos(q * 14)), W = GIFT.w * S * 1.05 * k; if (!ok(im) || W < 1) return; g.save(); g.globalAlpha = z; halo(sx(GIFT.x), sy(GIFT.y - H), GIFT.w * S * 1.5 * a, .6); g.drawImage(im, sx(GIFT.x) - W / 2, sy(GIFT.y - H) - W * im.naturalHeight / im.naturalWidth / 2, W, W * im.naturalHeight / im.naturalWidth); g.restore(); }
}
function halo(x, y, R, a) { const p = g.createRadialGradient(x, y, 0, x, y, R); p.addColorStop(0, `rgba(255,212,125,${a})`); p.addColorStop(1, "rgba(255,212,125,0)"); g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = p; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.restore(); }
function behind(p) { if (p.m === TOP) return false; let r = false; for (const m of [p.m]) { const [x, y, q] = geo(m), dx = p.x - x, dy = p.y - (base(m) - H + y); r = r || (dy < q * .95 && Math.hypot(dx, dy) < q * 1.75); } return r; }
function clipMedal(m) { const [x, y, q] = geo(m); g.beginPath(); g.rect(0, 0, VW, VH); g.arc(sx(x), sy(base(m) - H + y), q * S * 1.33, 0, 7, true); g.clip("evenodd"); }
function walker(who, p, isCat, t) {
  const on = Math.abs(who.v) > .02, up = Math.abs(p.dx) < Math.abs(p.dy) * 1.25, k = Math.sin(who.walk * Math.PI), h = p.h * S * (isCat ? .4 : 1); let im, flip = false, tilt = 0, hop = 0;
  if (isCat) { if (on) { im = A["cat-walk"]; flip = who.dir < 0; } else im = A[who.rest > 7 ? "cat-sleep" : "cat-sit"]; } else if (!on) im = A["man-front"]; else if (up && who.v > 0) { im = A["man-back"]; flip = k < 0; } else if (up) { im = A["man-front"]; } else { im = A["man-side"]; flip = who.dir < 0; }
  if (on) { tilt = k * (isCat ? .05 : .035); hop = Math.abs(Math.cos(who.walk * Math.PI)) * h * .025; } else tilt = Math.sin(t * 1.6) * .006;
  g.save(); if (behind(p)) clipMedal(p.m); const hh = isCat ? h * (im === A["cat-walk"] ? .95 : im === A["cat-sleep"] ? .62 : 1) : h; puppet(im, sx(p.x + (isCat ? (on ? .02 : -.0) + p.h * .42 * (p.x > .6 ? -1 : 1) * (on ? .35 : 1) : 0)), sy(p.y), hh, flip, tilt, hop); g.restore();
}

/* облака: рамка сверху и снизу экрана и занавес между уровнями. x, y, ширина в долях экрана */
function puff(n, x, y, w, flip) { const im = A["cloud" + n]; if (!ok(im)) return; const h = w * im.naturalHeight / im.naturalWidth; if (x + w / 2 < 0 || x - w / 2 > VW || y + h / 2 < 0 || y - h / 2 > VH) return; g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); }
const EDGE = [[2, .3, 0, .8, 1, -.5], [3, .02, 0, .66, 0, -.12], [1, .98, 0, .66, 0, -.12], [4, .5, 0, .6, 0, -.3], [3, .3, 1, .8, 0, .1], [4, .74, 1, .8, 1, .12], [1, .02, 1, .62, 1, .3], [2, .98, 1, .8, 1, .4], [1, .5, 1, .72, 0, .5], [4, .1, 1, .7, 0, .62], [3, .92, 1, .7, 1, .66]];
function edges(t) { const u = Math.max(VW, S * .8), low = OY + S * H; g.fillStyle = "#cbbfa6"; if (low < VH) g.fillRect(0, low, VW, VH - low); EDGE.forEach(([n, x, bot, w, f, dy], k) => { const h = u * w * .6; puff(n, VW * x + Math.sin(t * .25 + k * 2) * 7, (bot ? Math.min(low, VH - 24) : Math.max(OY, 12)) + h * dy, u * w, f); }); }
const FADE = .55, shot = document.createElement("canvas"), soft = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
function dissolve() { // прошлый месяц мягко тает поверх следующего
  if (!trans || !trans.done) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - soft(trans.t / FADE); g.drawImage(shot, 0, 0, cv.width, cv.height); g.restore();
}
const leave = (to, d) => { trans = { t: 0, to, d, done: false }; want(to); warm(to); };

function step(dt) {
  const p = at(hero.d); let jx = joy.dx + (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), jy = joy.dy + (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0); if (mode !== "walk" || trans) jx = jy = 0;
  const l = Math.hypot(jx, jy), tl = Math.hypot(p.dx, p.dy) || 1; let v = 0; if (l > .2) { const along = (jx * p.dx + jy * p.dy) / tl / l; v = Math.abs(along) > .3 ? Math.sign(along) : Math.abs(jy) > .35 * l ? -Math.sign(jy) : 0; v *= Math.min(1, l); }
  hero.v = lerp(hero.v, v, 1 - Math.exp(-dt * 12)); if (!v && Math.abs(hero.v) < .05) hero.v = 0; hero.d += hero.v * .30 * dt; hero.walk += Math.abs(hero.v) * dt * 2.6; if (Math.abs(p.dx) > .15) hero.dir = Math.sign(p.dx * (hero.v || 1));
  const all = seen.size === 12, [lo, hi] = LV[cur];
  if (hero.d > hi) { hero.d = hi; if (cur < TOP && !trans && v > 0) leave(cur + 1, LV[cur + 1][0]); } else if (hero.d < lo) { hero.d = lo; if (cur > 0 && !trans && v < 0) leave(cur - 1, LV[cur - 1][1] - .02); }
  if (trans) {
    if (trans.done) { trans.t += dt; if (trans.t > FADE) trans = null; }
    else if (ok(want(trans.to))) { shot.width = cv.width; shot.height = cv.height; shot.getContext("2d").drawImage(cv, 0, 0); trans.done = true; cur = trans.to; hero.d = trans.d; hero.v = 0; cat.d = Math.max(LV[cur][0] - .06, hero.d - .13); panX = null; bits.length = 0; }
  }
  if (cur === TOP && all && !trans && !SHE.t && hero.d > hi - .06) { SHE.t = performance.now() / 1000; chime(); }
  if (SHE.t && mode === "walk") hero.d = Math.max(hero.d, hi - .06);
  if (cur === TOP && hero.d >= hi) { if (mode === "walk" && v > 0) { if (!all && $("tip").hidden) { const left = NAMES.filter((_, i) => !seen.has(i + 1)); say("Подарок откроется, когда заглянешь во все месяцы. Осталось: " + (left.length > 3 ? left.length : left.join(", ").toLowerCase()), 3500); } } }
  const gap = hero.d - cat.d - .13; const cv2 = Math.abs(gap) > (cat.v ? .01 : .05) ? clamp(gap * 9, -1.15, 1.15) : 0; cat.v = lerp(cat.v, cv2, 1 - Math.exp(-dt * 8)); if (!cv2 && Math.abs(cat.v) < .06) cat.v = 0; cat.d = clamp(cat.d + cat.v * .30 * dt, LV[cur][0] - .06, LV[cur][1]); cat.walk += Math.abs(cat.v) * dt * 4; cat.rest = cat.v ? 0 : cat.rest + dt; const cp = at(cat.d); if (Math.abs(cp.dx) > .1) cat.dir = Math.sign(cp.dx * (cat.v || 1));
  let n = null; for (const s of stops) if (s.m === cur && !trans && Math.abs(s.d - hero.d) < .17 && (!s.gift || (SHE.t && performance.now() / 1000 - SHE.t > SHE.walk + .2))) n = s;
  if (n !== near || mode !== "walk" || (n && $("go").hidden)) { near = n; $("go").hidden = !(n && mode === "walk"); if (n) $("go").textContent = "Открыть " + (n.gift ? "подарок" : NAMES[n.m].toLowerCase()); }
  const span = Math.max(0, 1 - VW / S), to = span ? clamp(p.x - .5 + span / 2, 0, Math.min(span, .09)) : -(VW / S - 1) / 2; panX = panX === null ? to : lerp(panX, to, 1 - Math.exp(-dt * 3)); OX = -panX * S; return [0, p, cp];
}
let last = 0;
{ const m = NAMES.findIndex((_, i) => !seen.has(i + 1)); cur = m < 0 ? TOP : m; hero.d = LV[cur][0]; cat.d = hero.d - .06; }
function frame(ms) {
  requestAnimationFrame(frame); const t = ms / 1000, dt = Math.min(.05, t - last || .016); last = t; if (mode === "final") return;
  const [dy, p, cp] = step(dt); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.fillStyle = "#141d4d"; g.fillRect(0, 0, VW, VH); want(cur); want(cur + 1); want(cur - 1);
  const im = want(cur), W = Math.round(S); if (ok(im)) g.drawImage(im, OX, OY, W, S * H); if (cur !== TOP) medal(stops[cur], t);
  if (cp.y < p.y) { walker(cat, cp, true, t); if (!gift.t || t - gift.t < OPEN) walker(hero, p, false, t); } else { if (!gift.t || t - gift.t < OPEN) walker(hero, p, false, t); walker(cat, cp, true, t); }
  meet(t); edges(t); air(dt, dy, cur); dissolve();
}
/* занавес из туч на первом экране */
const CURTAIN = [[1, 50, 6, 150, 0], [3, 4, 14, 130, 0], [2, 98, 18, 140, 1], [4, 20, 32, 140, 1], [1, 88, 38, 140, 0], [3, 48, 48, 150, 1], [2, 6, 56, 140, 0], [4, 96, 62, 145, 1], [1, 28, 74, 150, 1], [3, 80, 82, 145, 0], [2, 45, 96, 160, 0], [4, 2, 98, 140, 0], [1, 100, 102, 140, 1]];
CURTAIN.forEach(([n, x, y, w, f], i) => { const c = new Image(); c.src = `art/cloud${n}.webp`; c.alt = ""; const side = x < 47 ? -1 : x > 53 ? 1 : i % 2 ? 1 : -1; c.style.cssText = `left:${x}%;top:${y}%;width:${w * 1.15}vmin;min-width:${w * .75}vmax;--f:${f ? -1 : 1};--gx:${side * (115 + i * 6)}vmax;--gy:${(y - 50) * .35}vmax;--d:${(i * 37 % 7) * .09}s;--s:${i * -1.3}s`; $("curtain").append(c); });
want(cur); want(cur + 1);
$("play").onclick = () => {
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); vol = ac.createGain(); vol.gain.value = 0; vol.connect(ac.destination); ac.resume(); level(); } catch (e) {}
  $("start").classList.add("off"); $("play").disabled = true; setTimeout(() => { mode = "walk"; $("hud").hidden = false; say(matchMedia("(pointer: coarse)").matches ? "Веди пальцем вверх, чтобы подниматься" : "Поднимайся стрелкой вверх или тяни мышкой", 6000); }, 1900); setTimeout(() => $("start").hidden = true, 4200);
};
document.addEventListener("visibilitychange", () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
$("tt").textContent = Y.title; $("ts").textContent = Y.subtitle || ""; $("play").textContent = Y.button || "Начать"; hud(); warm(cur);
const loaded = i => i.complete ? 0 : new Promise(r => { i.addEventListener("load", r); i.addEventListener("error", r); });
Promise.race([new Promise(r => setTimeout(r, 6000)), Promise.all([want(cur), ...Object.values(A)].map(loaded).concat(document.fonts ? document.fonts.load('40px "Yeseva One"', "Январь").catch(() => 0) : 0))]).then(() => { $("play").disabled = false; });
requestAnimationFrame(frame);
}
