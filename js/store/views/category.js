import { Site, Categories, Products } from "../../services/catalog.js";
import { html, media, raw } from "../../core/utils.js";
import { productCard, empty } from "../components.js";

const SORTS = {
  relevancia: ["Relevância", null],
  menor: ["Menor preço", (a, b) => a.price - b.price],
  maior: ["Maior preço", (a, b) => b.price - a.price],
  nome: ["Nome (A–Z)", (a, b) => a.name.localeCompare(b.name, "pt-BR")],
};

export async function categoryView({ params }) {
  const [site, cat, all] = await Promise.all([Site.get(), Categories.bySlug(params.slug), Categories.active()]);
  if (!cat || cat.active === false) return { title: "Não encontrado", view: empty("Categoria não encontrada", "Ela pode ter sido removida ou o endereço está incorreto.") };

  const parent = cat.parentId ? all.find((c) => c.id === cat.parentId) : null;
  const root = parent || cat;
  const kids = all.filter((c) => c.parentId === root.id);
  const heroSrc = [cat, parent].find((c) => c?.hero && c.hero.type !== "none" && c.hero.url)?.hero;
  const title = cat.hero?.title || cat.name;
  const subtitle = cat.hero?.subtitle || cat.description;
  const products = await Products.byCategory(cat);
  const names = new Map(all.map((c) => [c.id, c.name]));

  const grid = (sort) => {
    const fn = SORTS[sort]?.[1];
    const list = fn ? [...products].sort(fn) : products;
    return list.length
      ? html`<div class="grid">${list.map((p) => productCard(p, names.get(p.categoryId) !== cat.name ? names.get(p.categoryId) : ""))}</div>`
      : html`<div class="empty"><h2>Nada por aqui ainda</h2><p class="muted">Estamos preparando novas peças para esta categoria.</p></div>`;
  };

  const view = html`
    <section class="page-hero ${heroSrc ? "" : "plain"}" style="${heroSrc ? "" : "background:var(--noite)"}">
      ${heroSrc ? media(heroSrc, { cls: "hero-media", w: 1600, eager: true }) : ""}
      <div class="page-hero-copy"><div class="container"><h1>${title}</h1>${subtitle ? html`<p>${subtitle}</p>` : ""}</div></div>
    </section>
    <div class="container">
      <div class="toolbar">
        <div class="chips">${kids.length ? [root, ...kids].map((c) => html`<a class="chip" href="#/c/${c.slug}" aria-current="${c.id === cat.id}">${c.id === root.id ? "Tudo" : c.name}</a>`) : html`<span class="muted">${products.length} ${products.length === 1 ? "produto" : "produtos"}</span>`}</div>
        <label class="sr-only" for="sort">Ordenar</label>
        <select class="select" id="sort">${Object.entries(SORTS).map(([k, [n]]) => html`<option value="${k}">${n}</option>`)}</select>
      </div>
      <div id="grid" style="padding-bottom:88px">${grid("relevancia")}</div>
    </div>`;

  return {
    title: cat.name, view,
    mount(root) {
      root.querySelector("#sort").addEventListener("change", (e) => { root.querySelector("#grid").innerHTML = grid(e.target.value).s; });
    },
  };
}
