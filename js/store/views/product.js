import { Site, Categories, Products } from "../../services/catalog.js";
import { Cart } from "../../core/cart.js";
import { toast } from "../../core/ui.js";
import { html, img, money, raw } from "../../core/utils.js";
import { productCard, priceTag, empty, waLink } from "../components.js";

export async function productView({ params }) {
  const [site, p, cats] = await Promise.all([Site.get(), Products.bySlug(params.slug), Categories.all()]);
  if (!p) return { title: "Não encontrado", view: empty("Produto não encontrado", "Ele pode ter saído de linha ou o endereço está incorreto.") };

  const cat = cats.find((c) => c.id === p.categoryId);
  const parent = cat?.parentId ? cats.find((c) => c.id === cat.parentId) : null;
  const related = await Products.related(p, 4);
  const out = p.stock <= 0;
  const images = p.images?.length ? p.images : [];
  const paragraphs = (p.description || "").split(/\n{2,}/).filter(Boolean);

  const view = html`
  <div class="container">
    <nav class="crumbs" aria-label="Você está em">
      <a href="#/">Início</a> / ${parent ? html`<a href="#/c/${parent.slug}">${parent.name}</a> / ` : ""}${cat ? html`<a href="#/c/${cat.slug}">${cat.name}</a> / ` : ""}${p.name}
    </nav>
    <div class="pdp">
      <div>
        <div class="gallery-main chanfro">${images[0] ? html`<img id="main-img" src="${img(images[0], 1100)}" alt="${p.name}" fetchpriority="high">` : ""}</div>
        ${images.length > 1 ? html`<div class="thumbs">${images.map((u, i) => html`<button class="thumb" data-img="${u}" aria-current="${i === 0}" aria-label="Foto ${i + 1}"><img src="${img(u, 200)}" alt=""></button>`)}</div>` : ""}
      </div>
      <div class="pdp-info">
        <h1>${p.name}</h1>
        <div class="pdp-price">${priceTag(p)}</div>
        ${p.short ? html`<p class="pdp-short">${p.short}</p>` : ""}
        ${p.sizes?.length ? html`<div class="field"><span class="lbl">Tamanho</span><div class="sizes" id="sizes">${p.sizes.map((s) => html`<button type="button" class="size" data-size="${s}" aria-pressed="false">${s}</button>`)}</div></div>` : ""}
        <div class="field"><span class="lbl">Quantidade</span>
          <div class="qty"><button type="button" data-q="-1" aria-label="Diminuir">−</button><span id="qty">1</span><button type="button" data-q="1" aria-label="Aumentar">+</button></div></div>
        <div class="buy-row">
          <button class="btn btn-primary btn-block" id="add" ${raw(out ? "disabled" : "")}>${out ? "Esgotado" : "Adicionar à sacola"}</button>
          ${site.whatsapp && !out ? html`<button class="btn btn-block" id="wa">Perguntar pelo WhatsApp</button>` : ""}
        </div>
        ${!out && p.stock <= 5 ? html`<p class="stock-note">${p.stock === 1 ? "Última unidade" : `Últimas ${p.stock} unidades`}</p>` : ""}
        ${p.specs?.length ? html`<dl class="specs">${p.specs.map((s) => html`<div><dt>${s.k}</dt><dd>${s.v}</dd></div>`)}</dl>` : ""}
        ${paragraphs.length ? html`<div class="desc">${paragraphs.map((t) => html`<p>${t}</p>`)}</div>` : ""}
      </div>
    </div>
    ${related.length ? html`<section style="padding-bottom:88px"><div class="section-head"><h2>Combine com</h2></div><div class="grid">${related.map((r) => productCard(r))}</div></section>` : ""}
  </div>`;

  return {
    title: p.name, view,
    mount(root) {
      let size = "", qty = 1;
      const qtyEl = root.querySelector("#qty");
      root.querySelectorAll(".thumb").forEach((t) => t.addEventListener("click", () => {
        root.querySelector("#main-img").src = img(t.dataset.img, 1100);
        root.querySelectorAll(".thumb").forEach((x) => x.setAttribute("aria-current", x === t ? "true" : "false"));
      }));
      root.querySelectorAll(".size").forEach((b) => b.addEventListener("click", () => {
        size = b.dataset.size;
        root.querySelectorAll(".size").forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      }));
      root.querySelectorAll("[data-q]").forEach((b) => b.addEventListener("click", () => {
        qty = Math.min(Math.max(1, qty + Number(b.dataset.q)), Math.max(1, p.stock));
        qtyEl.textContent = qty;
      }));
      const needSize = () => {
        if (p.sizes?.length && !size) {
          const box = root.querySelector("#sizes");
          box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
          toast("Escolha o tamanho antes de continuar.", "err");
          return true;
        }
        return false;
      };
      root.querySelector("#add")?.addEventListener("click", () => {
        if (needSize()) return;
        Cart.add({ id: p.id, size, qty });
        toast("Adicionado à sacola.");
      });
      root.querySelector("#wa")?.addEventListener("click", () => {
        if (needSize()) return;
        const msg = `Olá! Tenho interesse no ${p.name}${size ? ` (tamanho ${size})` : ""} — ${money(p.price)}.\n${location.href}`;
        window.open(waLink(site.whatsapp, msg), "_blank", "noopener");
      });
    },
  };
}
