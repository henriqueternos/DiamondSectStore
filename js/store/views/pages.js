import { Site, Products } from "../../services/catalog.js";
import { html } from "../../core/utils.js";
import { productCard, empty } from "../components.js";

export async function searchView({ params }) {
  const q = params.q;
  const list = await Products.search(q);
  return {
    title: `Busca: ${q}`,
    view: html`<div class="container">
      <h1 style="font-size:clamp(1.8rem,3.4vw,2.6rem);margin:40px 0 24px">Resultados para “${q}”</h1>
      ${list.length ? html`<div class="grid" style="padding-bottom:88px">${list.map((p) => productCard(p))}</div>`
        : html`<div class="empty"><h2>Nada encontrado</h2><p class="muted">Tente outra palavra, como “terno”, “corrente” ou “pulseira”.</p></div>`}
    </div>`,
  };
}

export async function aboutView() {
  const site = await Site.get();
  const paragraphs = (site.aboutText || "").split(/\n{2,}/).filter(Boolean);
  return {
    title: "Sobre",
    view: html`<div class="container" style="padding:56px 0 96px">
      <h1 style="font-size:clamp(2rem,4.5vw,3.4rem);margin-bottom:28px;max-width:18ch">${site.aboutTitle}</h1>
      <div class="prose">${paragraphs.map((t) => html`<p>${t}</p>`)}</div>
    </div>`,
  };
}

export const notFoundView = () => ({ title: "Página não encontrada", view: empty("Página não encontrada", "O endereço que você abriu não existe.") });
