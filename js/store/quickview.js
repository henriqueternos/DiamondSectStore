/* Visualização rápida: abre as fotos/vídeos do produto em tela cheia direto do card, sem sair da lista. */
import { Products } from "../services/catalog.js";
import { html } from "../core/utils.js";
import { priceTag } from "./components.js";
import { openLightbox, mediaItems } from "./gallery.js";

export function initQuickView() {
  document.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-qv]");
    if (!btn) return;
    e.preventDefault();
    const p = (await Products.all()).find((x) => x.id === btn.dataset.qv);
    const items = p ? mediaItems(p) : [];
    if (!p || !items.length) return;
    const out = p.stock <= 0;
    openLightbox({
      items, name: p.name,
      extra: html`<span class="lb-price">${priceTag(p)}</span><a class="btn btn-gold btn-sm lb-cta" href="#/p/${p.slug}">${out ? "Ver detalhes" : "Ver produto"}</a>`,
      onClose: () => btn.focus({ preventScroll: true }),
    });
  });
}
