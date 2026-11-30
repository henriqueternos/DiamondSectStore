/* Vídeo de apresentação da marca: bloco na home (tocando mudo ao fundo) + player em tela cheia com som. */
import { html, render, img, raw, videoUrl, videoPoster } from "../core/utils.js";

const PLAY = `<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>`;
const CLOSE = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`;

export const FILM_DEFAULTS = {
  enabled: false, url: "", poster: "", kicker: "Conheça a marca", title: "", text: "",
  ctaLabel: "Assistir ao filme", placement: "top", autoplay: true,
};

/** Só mostra o bloco se estiver ligado e tiver vídeo. */
export const activeFilm = (site) => {
  const f = { ...FILM_DEFAULTS, ...(site.brandFilm || {}) };
  return f.enabled && f.url ? f : null;
};

const posterOf = (f) => (f.poster ? img(f.poster, 1600) : videoPoster(f.url));
const bgSrc = (f) => videoUrl(f.url) + (posterOf(f) ? "" : "#t=0.001");

function inner(f, site, top) {
  const title = f.title || site.brandName;
  const copy = html`
    ${f.kicker ? html`<span class="film-kicker">${f.kicker}</span>` : ""}
    ${top ? html`<h1>${title}</h1>` : html`<h2>${title}</h2>`}
    ${f.text ? html`<p>${f.text}</p>` : ""}
    <button type="button" class="film-play" data-film-play><span class="film-ring">${raw(PLAY)}</span><span class="film-lbl">${f.ctaLabel || "Assistir ao filme"}</span></button>`;
  return html`
    <video class="film-bg" src="${bgSrc(f)}" poster="${posterOf(f)}" muted loop playsinline preload="metadata" aria-hidden="true" tabindex="-1" data-film-bg ${raw(f.autoplay ? "data-autoplay" : "")}></video>
    <div class="film-shade"></div>
    <div class="film-copy ${top ? "hero-copy" : ""}">${top ? html`<div class="container">${copy}</div>` : html`<div class="film-pad">${copy}</div>`}</div>`;
}

/** top = bloco do tamanho da tela no início da home (no lugar dos destaques); senão, seção logo abaixo dos destaques. */
export function filmView(f, site, { top = true } = {}) {
  return top
    ? html`<section class="hero film-hero" aria-label="Apresentação da marca" data-film>${inner(f, site, true)}</section>`
    : html`<section class="section film-sec" aria-label="Apresentação da marca" data-film><div class="container"><div class="film chanfro">${inner(f, site, false)}</div></div></section>`;
}

export function initFilm(root, f) {
  const block = root.querySelector("[data-film]");
  if (!block || !f) return;
  const bg = block.querySelector("[data-film-bg]");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData;

  // toca ao fundo só enquanto está visível (economiza bateria e dados)
  let visible = true, paused = false;
  const sync = () => {
    if (!bg || !bg.hasAttribute("data-autoplay") || calm) return;
    if (visible && !paused && !document.hidden) bg.play().catch(() => {});
    else bg.pause();
  };
  if (bg && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold: 0.25 }).observe(block);
  }
  document.addEventListener("visibilitychange", sync);
  addEventListener("hashchange", () => document.removeEventListener("visibilitychange", sync), { once: true });
  sync();

  const playBtn = block.querySelector("[data-film-play]");
  playBtn.addEventListener("click", () => {
    paused = true; sync();
    openPlayer(f, "", () => { paused = false; sync(); playBtn.focus({ preventScroll: true }); });
  });
}

/** Player em tela cheia, com som e controles. */
export function openPlayer(f, title = "", onClose) {
  const dlg = document.createElement("dialog");
  dlg.className = "lb film-dlg";
  dlg.setAttribute("aria-label", "Vídeo de apresentação");
  render(dlg, html`
    <div class="lb-top"><span class="lb-name">${f.title || title}</span><button type="button" class="lb-x" data-close aria-label="Fechar vídeo">${raw(CLOSE)}</button></div>
    <div class="film-wrap"><video controls autoplay playsinline src="${videoUrl(f.url)}" poster="${posterOf(f)}"></video><p class="film-err" hidden>Não foi possível carregar o vídeo agora. Tente novamente em instantes.</p></div>`);
  document.body.append(dlg);
  document.documentElement.classList.add("lb-open");
  const v = dlg.querySelector("video");
  v.addEventListener("error", () => { v.hidden = true; dlg.querySelector(".film-err").hidden = false; });
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-close]") || e.target.classList.contains("film-wrap")) dlg.close(); });
  const onHash = () => dlg.close();
  addEventListener("hashchange", onHash);
  dlg.addEventListener("close", () => {
    removeEventListener("hashchange", onHash);
    document.documentElement.classList.remove("lb-open");
    v.pause(); dlg.remove(); onClose?.();
  });
  dlg.showModal();
}
