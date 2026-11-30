import { html, img, money, raw } from "../core/utils.js";
import { MARK_SVG } from "./brand.js";

export const brandMark = (site) =>
  site.logoUrl ? html`<img src="${img(site.logoUrl, 160)}" alt="">` : html`<span style="color:var(--ouro-2);display:inline-flex">${raw(MARK_SVG)}</span>`;

export function priceTag(p) {
  return html`<span class="price">${p.oldPrice > p.price ? html`<s>${money(p.oldPrice)}</s>` : ""}${money(p.price)}</span>`;
}

const QV_ICON = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21M10.5 8v5M8 10.5h5"/></svg>`;

export function productCard(p, catName = "") {
  const out = p.stock <= 0;
  const hasMedia = p.images?.length || p.videos?.length;
  return html`
  <article class="card">
    <div class="card-media">
      <a class="card-link" href="#/p/${p.slug}" tabindex="-1" aria-hidden="true">
        <div class="card-img chanfro">
          ${out ? html`<span class="tag out">Esgotado</span>` : p.badge ? html`<span class="tag">${p.badge}</span>` : ""}
          ${p.images?.[0] ? html`<img src="${img(p.images[0], 600)}" alt="" loading="lazy" decoding="async">` : ""}
          ${p.images?.[1] ? html`<img src="${img(p.images[1], 600)}" alt="" loading="lazy" decoding="async">` : ""}
        </div>
      </a>
      ${p.videos?.length ? html`<span class="card-vid" title="Tem vídeo" aria-label="Este produto tem vídeo"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg></span>` : ""}
      ${hasMedia ? html`<button type="button" class="card-qv" data-qv="${p.id}" aria-label="Visualização rápida de ${p.name}">${raw(QV_ICON)}<span>Visualização rápida</span></button>` : ""}
    </div>
    <a class="card-info" href="#/p/${p.slug}">
      <div class="card-name">${p.name}</div>
      ${priceTag(p)}
      ${catName ? html`<div class="card-cat">${catName}</div>` : ""}
    </a>
  </article>`;
}

export const empty = (title, text, link = "#/") =>
  html`<div class="container empty"><h2>${title}</h2><p class="muted">${text}</p><a class="btn btn-primary" href="${link}">Voltar para a loja</a></div>`;

/** Número no formato do wa.me (adiciona 55 quando o DDD veio sem país). */
export function waNumber(n) {
  const d = String(n || "").replace(/\D/g, "");
  return d.length === 10 || d.length === 11 ? "55" + d : d;
}
export const waLink = (number, text) => `https://wa.me/${waNumber(number)}?text=${encodeURIComponent(text)}`;
