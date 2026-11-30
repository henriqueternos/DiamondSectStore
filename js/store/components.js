import { html, img, money, raw } from "../core/utils.js";
import { MARK_SVG } from "./brand.js";

export const brandMark = (site) =>
  site.logoUrl ? html`<img src="${img(site.logoUrl, 160)}" alt="">` : html`<span style="color:var(--ouro-2);display:inline-flex">${raw(MARK_SVG)}</span>`;

export function priceTag(p) {
  return html`<span class="price">${p.oldPrice > p.price ? html`<s>${money(p.oldPrice)}</s>` : ""}${money(p.price)}</span>`;
}

export function productCard(p, catName = "") {
  const out = p.stock <= 0;
  return html`
  <a class="card" href="#/p/${p.slug}">
    <div class="card-img chanfro">
      ${out ? html`<span class="tag out">Esgotado</span>` : p.badge ? html`<span class="tag">${p.badge}</span>` : ""}
      ${p.images?.[0] ? html`<img src="${img(p.images[0], 600)}" alt="${p.name}" loading="lazy" decoding="async">` : ""}
      ${p.images?.[1] ? html`<img src="${img(p.images[1], 600)}" alt="" loading="lazy" decoding="async">` : ""}
    </div>
    <div class="card-info">
      <div class="card-name">${p.name}</div>
      ${priceTag(p)}
      ${catName ? html`<div class="card-cat">${catName}</div>` : ""}
    </div>
  </a>`;
}

export const empty = (title, text, link = "#/") =>
  html`<div class="container empty"><h2>${title}</h2><p class="muted">${text}</p><a class="btn btn-primary" href="${link}">Voltar para a loja</a></div>`;

/** Número no formato do wa.me (adiciona 55 quando o DDD veio sem país). */
export function waNumber(n) {
  const d = String(n || "").replace(/\D/g, "");
  return d.length === 10 || d.length === 11 ? "55" + d : d;
}
export const waLink = (number, text) => `https://wa.me/${waNumber(number)}?text=${encodeURIComponent(text)}`;
