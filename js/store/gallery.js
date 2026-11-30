/* Galeria do produto: fotos + vídeos, lupa ao passar o mouse e tela cheia com zoom (clique, roda do mouse, pinça e arrastar). */
import { html, render, img, raw, videoUrl, videoPoster, clamp } from "../core/utils.js";

const svg = (body, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICON = {
  zoom: svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21M10.5 8v5M8 10.5h5"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  prev: svg('<path d="m15 5-7 7 7 7"/>'),
  next: svg('<path d="m9 5 7 7-7 7"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  play: `<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>`,
};

const ZOOM_LENS = 2.6;   // aumento da lupa
const ZOOM_MAX = 5;      // aumento máximo na tela cheia
const LENS_SIZE = 168;   // diâmetro da lupa (px) — igual ao CSS

/** Junta fotos e vídeos do produto numa lista só: fotos primeiro, vídeos depois. */
export const mediaItems = (p) => [
  ...(p.images || []).filter(Boolean).map((url) => ({ type: "image", url })),
  ...(p.videos || []).filter(Boolean).map((url) => ({ type: "video", url })),
];

const vsrc = (u) => videoUrl(u) + (videoPoster(u) ? "" : "#t=0.001");   // "#t" força o primeiro quadro como capa
const label = (m, i) => `${m.type === "video" ? "Vídeo" : "Foto"} ${i + 1}`;

const thumbInner = (m) => m.type === "video"
  ? html`${videoPoster(m.url) ? html`<img src="${videoPoster(m.url)}" alt="" loading="lazy" draggable="false">` : html`<video src="${vsrc(m.url)}" muted playsinline preload="metadata"></video>`}<span class="pg-play">${raw(ICON.play)}</span>`
  : html`<img src="${img(m.url, 200)}" alt="" loading="lazy" draggable="false">`;

/** HTML da galeria. Depois de inserir na página, chame initGallery(). */
export function galleryView(items, name) {
  if (!items.length) return html`<div class="pg"><div class="pg-stage chanfro" data-kind="image"></div></div>`;
  const multi = items.length > 1;
  return html`
  <div class="pg" id="pg">
    <div class="pg-stage chanfro" data-kind="${items[0].type}" tabindex="0" role="group" aria-roledescription="galeria" aria-label="Fotos e vídeos de ${name}">
      ${items.map((m, i) => m.type === "video"
        ? html`<div class="pg-slide pg-video ${i === 0 ? "on" : ""}"><video src="${vsrc(m.url)}" poster="${videoPoster(m.url)}" controls playsinline preload="metadata"></video></div>`
        : html`<div class="pg-slide ${i === 0 ? "on" : ""}"><img src="${img(m.url, 1100)}" alt="${name} — foto ${i + 1}" ${raw(i === 0 ? 'fetchpriority="high"' : 'loading="lazy"')} decoding="async" draggable="false"></div>`)}
      <div class="pg-lens" aria-hidden="true"></div>
      <span class="pg-hint">Passe o mouse para ampliar</span>
      ${multi ? html`<span class="pg-count" aria-live="polite">1 / ${items.length}</span>
        <button type="button" class="pg-btn pg-nav prev" data-nav="-1" aria-label="Anterior">${raw(ICON.prev)}</button>
        <button type="button" class="pg-btn pg-nav next" data-nav="1" aria-label="Próximo">${raw(ICON.next)}</button>` : ""}
      <button type="button" class="pg-btn pg-expand" data-expand aria-label="Ampliar foto (lupa)">${raw(ICON.zoom)}</button>
    </div>
    ${multi ? html`<div class="pg-thumbs">${items.map((m, i) => html`<button type="button" class="pg-thumb" data-t="${i}" aria-current="${i === 0}" aria-label="${label(m, i)}">${thumbInner(m)}</button>`)}</div>` : ""}
  </div>`;
}

export function initGallery(root, items, name) {
  const g = root.querySelector("#pg");
  if (!g || !items.length) return;
  const stage = g.querySelector(".pg-stage");
  const slides = [...g.querySelectorAll(".pg-slide")];
  const thumbs = [...g.querySelectorAll(".pg-thumb")];
  const thumbBox = g.querySelector(".pg-thumbs");
  const lens = g.querySelector(".pg-lens");
  const count = g.querySelector(".pg-count");
  const n = items.length;
  let cur = 0;

  function go(i) {
    cur = (i + n) % n;
    slides.forEach((s, k) => { s.classList.toggle("on", k === cur); if (k !== cur) s.querySelector("video")?.pause(); });
    thumbs.forEach((t, k) => t.setAttribute("aria-current", String(k === cur)));
    if (thumbBox && thumbs[cur]) thumbBox.scrollTo({ left: thumbs[cur].offsetLeft - (thumbBox.clientWidth - thumbs[cur].offsetWidth) / 2, behavior: "smooth" });
    if (count) count.textContent = `${cur + 1} / ${n}`;
    stage.dataset.kind = items[cur].type;
    lens.classList.remove("on");
  }

  /* ----- lupa (mouse) ----- */
  const preloaded = new Set();
  function moveLens(e) {
    if (e.pointerType !== "mouse" || items[cur].type !== "image") return lens.classList.remove("on");
    if (e.target.closest(".pg-btn")) return lens.classList.remove("on");
    const im = slides[cur].querySelector("img");
    if (!im?.naturalWidth) return;
    const hi = img(items[cur].url, 2000);
    if (!preloaded.has(hi)) { preloaded.add(hi); new Image().src = hi; }
    const r = stage.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const sc = Math.max(r.width / im.naturalWidth, r.height / im.naturalHeight);   // object-fit: cover
    const dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
    const ox = (r.width - dw) / 2, oy = (r.height - dh) / 2;
    lens.style.backgroundImage = `url("${hi.replace(/"/g, "%22")}")`;
    lens.style.backgroundSize = `${dw * ZOOM_LENS}px ${dh * ZOOM_LENS}px`;
    lens.style.backgroundPosition = `${LENS_SIZE / 2 - (x - ox) * ZOOM_LENS}px ${LENS_SIZE / 2 - (y - oy) * ZOOM_LENS}px`;
    lens.style.transform = `translate(${x - LENS_SIZE / 2}px, ${y - LENS_SIZE / 2}px)`;
    lens.classList.add("on");
  }
  stage.addEventListener("pointermove", moveLens);
  stage.addEventListener("pointerleave", () => lens.classList.remove("on"));

  const open = (i) => openLightbox({ items, name, start: i, onClose: (idx) => { go(idx); stage.focus({ preventScroll: true }); } });   // a galeria acompanha a última foto vista

  /* ----- toque: deslizar troca a foto, tocar abre a tela cheia ----- */
  let sx = 0, sy = 0, swiped = false;
  stage.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; swiped = false; });
  stage.addEventListener("pointerup", (e) => {
    if (e.pointerType === "mouse" || n < 2) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = true; go(cur + (dx < 0 ? 1 : -1)); }
  });

  stage.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b?.dataset.nav) return go(cur + Number(b.dataset.nav));
    if (b?.hasAttribute("data-expand")) return open(cur);
    if (swiped || b || e.target.closest("video")) return;
    if (items[cur].type === "image") open(cur);
  });
  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") go(cur - 1);
    else if (e.key === "ArrowRight") go(cur + 1);
    else if ((e.key === "Enter" || e.key === " ") && e.target === stage && items[cur].type === "image") { e.preventDefault(); open(cur); }
  });
  thumbs.forEach((t) => t.addEventListener("click", () => go(Number(t.dataset.t))));
}

/** Tela cheia com zoom. `extra` = html opcional na barra do topo (ex.: preço + botão da visualização rápida). */
export function openLightbox({ items, name, start = 0, extra = "", onClose } = {}) {
  const n = items.length;
  if (!n) return;
  const dlg = document.createElement("dialog");
  dlg.className = "lb";
  dlg.setAttribute("aria-label", `Galeria de ${name}`);
  render(dlg, html`
    <div class="lb-top">
      <span class="lb-count"></span>
      <span class="lb-name">${name}</span>
      ${extra}
      <div class="lb-tools">
        <button type="button" data-z="-1" aria-label="Diminuir zoom">${raw(ICON.minus)}</button>
        <button type="button" data-z="0" class="lb-pct" aria-label="Voltar ao tamanho normal">100%</button>
        <button type="button" data-z="1" aria-label="Aumentar zoom">${raw(ICON.plus)}</button>
      </div>
      <button type="button" class="lb-x" data-close aria-label="Fechar">${raw(ICON.close)}</button>
    </div>
    <div class="lb-stage"></div>
    ${n > 1 ? html`<button type="button" class="lb-nav prev" data-nav="-1" aria-label="Anterior">${raw(ICON.prev)}</button><button type="button" class="lb-nav next" data-nav="1" aria-label="Próximo">${raw(ICON.next)}</button>
      <div class="lb-thumbs">${items.map((m, i) => html`<button type="button" class="pg-thumb" data-t="${i}" aria-label="${label(m, i)}">${thumbInner(m)}</button>`)}</div>` : ""}
    <p class="lb-tip">Clique ou use a roda do mouse para dar zoom · arraste para mover</p>`);
  document.body.append(dlg);
  document.documentElement.classList.add("lb-open");

  const area = dlg.querySelector(".lb-stage");
  const pct = dlg.querySelector(".lb-pct");
  const lbThumbs = [...dlg.querySelectorAll(".pg-thumb")];
  let idx = start, el = null, st = { s: 1, x: 0, y: 0 };

  function apply(animate = true) {
    if (!el || el.tagName !== "IMG") return;
    const r = area.getBoundingClientRect();
    const lx = Math.max(0, (el.offsetWidth * st.s - r.width) / 2), ly = Math.max(0, (el.offsetHeight * st.s - r.height) / 2);
    st.x = st.s <= 1 ? 0 : clamp(st.x, -lx, lx);
    st.y = st.s <= 1 ? 0 : clamp(st.y, -ly, ly);
    area.classList.toggle("anim", animate);
    area.classList.toggle("zoomed", st.s > 1.01);
    el.style.transform = `translate(${st.x}px, ${st.y}px) scale(${st.s})`;
    pct.textContent = `${Math.round(st.s * 100)}%`;
  }
  /** Dá zoom mantendo o ponto (px,py), medido a partir do centro da área, parado sob o dedo/mouse. */
  function zoomTo(s2, px = 0, py = 0, animate = true) {
    s2 = clamp(s2, 1, ZOOM_MAX);
    const k = s2 / st.s;
    st = { s: s2, x: px - (px - st.x) * k, y: py - (py - st.y) * k };
    apply(animate);
  }
  const rel = (cx, cy) => { const r = area.getBoundingClientRect(); return [cx - (r.left + r.width / 2), cy - (r.top + r.height / 2)]; };

  function show(i) {
    idx = (i + n) % n;
    const m = items[idx];
    el?.pause?.();
    area.replaceChildren();
    st = { s: 1, x: 0, y: 0 };
    dlg.classList.toggle("is-video", m.type === "video");
    if (m.type === "video") {
      el = document.createElement("video");
      el.className = "lb-vid";
      Object.assign(el, { src: vsrc(m.url), controls: true, autoplay: true, playsInline: true });
      if (videoPoster(m.url)) el.poster = videoPoster(m.url);
    } else {
      el = document.createElement("img");
      el.className = "lb-img"; el.draggable = false; el.alt = `${name} — foto ${idx + 1}`;
      el.src = img(m.url, 1100);                                  // já está em cache: aparece na hora
      const hi = new Image(); const mine = el;
      hi.onload = () => { if (el === mine) mine.src = hi.src; }; // troca pela versão grande quando carregar
      hi.src = img(m.url, 2200);
    }
    area.append(el);
    area.classList.remove("zoomed");
    pct.textContent = "100%";
    dlg.querySelector(".lb-count").textContent = `${idx + 1} / ${n}`;
    lbThumbs.forEach((t, k) => t.setAttribute("aria-current", String(k === idx)));
    const t = lbThumbs[idx], box = dlg.querySelector(".lb-thumbs");
    if (t && box) box.scrollTo({ left: t.offsetLeft - (box.clientWidth - t.offsetWidth) / 2, behavior: "smooth" });
  }

  /* ponteiros: arrastar, pinça, toque */
  const pts = new Map();
  let moved = 0, ox = 0, oy = 0, px0 = 0, py0 = 0, dx = 0, dy = 0, d0 = 1, s0 = 1;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  const mid = () => { const [a, b] = [...pts.values()]; return rel((a.x + b.x) / 2, (a.y + b.y) / 2); };
  area.addEventListener("pointerdown", (e) => {
    if (el?.tagName === "VIDEO") return;
    area.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) { moved = 0; dx = dy = 0; px0 = e.clientX; py0 = e.clientY; ox = st.x; oy = st.y; }
    if (pts.size === 2) { d0 = dist(); s0 = st.s; moved = 99; }
    area.classList.remove("anim"); area.classList.add("drag");
  });
  area.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [mx, my] = mid(); const k = clamp(s0 * dist() / d0, 1, ZOOM_MAX) / st.s; st = { s: st.s * k, x: mx - (mx - st.x) * k, y: my - (my - st.y) * k }; apply(false); }
    else if (pts.size === 1) {
      dx = e.clientX - px0; dy = e.clientY - py0; moved = Math.max(moved, Math.hypot(dx, dy));
      if (st.s > 1) { st.x = ox + dx; st.y = oy + dy; apply(false); }
    }
  });
  const end = (e) => {
    if (!pts.has(e.pointerId)) return;
    const single = pts.size === 1;
    pts.delete(e.pointerId);
    if (pts.size === 1) { const [p] = pts.values(); px0 = p.x; py0 = p.y; ox = st.x; oy = st.y; moved = 99; }
    if (pts.size > 0) return;
    area.classList.remove("drag");
    if (!single || e.type === "pointercancel") return apply();
    if (moved < 6) { const [px, py] = rel(e.clientX, e.clientY); zoomTo(st.s > 1.01 ? 1 : ZOOM_LENS, px, py); }
    else if (st.s <= 1.01 && n > 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) show(idx + (dx < 0 ? 1 : -1));
    else apply();
  };
  area.addEventListener("pointerup", end);
  area.addEventListener("pointercancel", end);
  area.addEventListener("wheel", (e) => {
    if (el?.tagName !== "IMG") return;
    e.preventDefault();
    const [px, py] = rel(e.clientX, e.clientY);
    zoomTo(st.s * (e.deltaY < 0 ? 1.18 : 1 / 1.18), px, py);
  }, { passive: false });

  dlg.addEventListener("click", (e) => {
    if (e.target.closest("a[href]")) return dlg.close();      // links (ex.: "Ver produto") fecham a janela
    const b = e.target.closest("button");
    if (b?.dataset.nav) show(idx + Number(b.dataset.nav));
    else if (b?.dataset.t !== undefined) show(Number(b.dataset.t));
    else if (b?.dataset.z !== undefined) { const z = Number(b.dataset.z); z === 0 ? zoomTo(1) : zoomTo(st.s * (z > 0 ? 1.5 : 1 / 1.5)); }
    else if (b?.hasAttribute("data-close")) dlg.close();
  });
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" && n > 1) show(idx - 1);
    else if (e.key === "ArrowRight" && n > 1) show(idx + 1);
    else if (e.key === "+" || e.key === "=") zoomTo(st.s * 1.5);
    else if (e.key === "-") zoomTo(st.s / 1.5);
    else if (e.key === "0") zoomTo(1);
  });
  const onResize = () => apply(false);
  const onHash = () => dlg.close();                            // botão "voltar" do navegador
  addEventListener("resize", onResize);
  addEventListener("hashchange", onHash);
  dlg.addEventListener("close", () => {
    removeEventListener("resize", onResize);
    removeEventListener("hashchange", onHash);
    document.documentElement.classList.remove("lb-open");
    el?.pause?.();
    dlg.remove();
    onClose?.(idx);
  });

  show(start);
  dlg.showModal();
}
