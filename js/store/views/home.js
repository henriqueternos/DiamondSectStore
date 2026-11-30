import { Site, Categories, Products } from "../../services/catalog.js";
import { html, media, img, raw, safeLink } from "../../core/utils.js";
import { productCard } from "../components.js";
import { filmView, initFilm, activeFilm } from "../film.js";

export async function homeView() {
  const [site, tree, featured, allCats] = await Promise.all([Site.get(), Categories.tree(), Products.featured(8), Categories.all()]);
  const catName = new Map(allCats.map((c) => [c.id, c.name]));
  const slides = (site.heroSlides || []).filter((s) => s.url);
  const film = activeFilm(site);
  const filmTop = film && film.placement !== "below";
  const panels = tree.filter((c) => c.showOnHome && (c.cardImage || c.hero?.url));

  const heroBlock = html`
    <section class="hero" aria-label="Destaques">
      ${slides.length ? slides.map((s, i) => html`
        <div class="hero-slide ${i === 0 ? "active" : ""}">
          ${media(s, { cls: "hero-media", w: 1600, eager: i === 0 })}
          <div class="hero-copy"><div class="container">
            <h1>${s.title || site.brandName}</h1>
            ${s.subtitle ? html`<p>${s.subtitle}</p>` : ""}
            ${s.ctaLabel ? html`<a class="btn btn-gold" href="${safeLink(s.ctaLink)}">${s.ctaLabel}</a>` : ""}
          </div></div>
        </div>`) : html`<div class="hero-slide active"><div class="hero-copy"><div class="container"><h1>${site.brandName}</h1><p>${site.tagline}</p></div></div></div>`}
      ${slides.length > 1 ? html`<div class="hero-dots">${slides.map((_, i) => html`<button aria-label="Destaque ${i + 1}" aria-current="${i === 0}" data-slide="${i}"></button>`)}</div>` : ""}
    </section>`;

  const view = html`
    ${filmTop ? filmView(film, site, { top: true }) : heroBlock}
    ${film && !filmTop ? filmView(film, site, { top: false }) : ""}

    ${panels.length && site.sections.collections ? html`<section class="section"><div class="container">
      <div class="section-head"><h2>Escolha por onde começar</h2></div>
      <div class="colecoes">${panels.map((c) => html`
        <a class="colecao chanfro" href="#/c/${c.slug}">
          <img src="${img(c.cardImage || c.hero.url, 900)}" alt="" loading="lazy">
          <div class="colecao-txt"><h3>${c.name}</h3>${c.description ? html`<p>${c.description}</p>` : ""}<span class="link-line">Ver coleção</span></div>
        </a>`)}</div>
    </div></section>` : ""}

    ${featured.length && site.sections.featured ? html`<section class="section" style="padding-top:0"><div class="container">
      <div class="section-head"><h2>Em destaque</h2>${tree[0] ? html`<a class="link-line" href="#/c/${tree[0].slug}">Ver tudo</a>` : ""}</div>
      <div class="grid">${featured.map((p) => productCard(p, catName.get(p.categoryId)))}</div>
    </div></section>` : ""}

    ${site.sections.seal ? html`<section class="section section-dark"><div class="container selo">
      <div class="carimbo" aria-hidden="true"><b>925</b></div>
      <div>
        <h2>${site.sealTitle}</h2>
        ${(site.sealText || "").split(/\n{2,}/).filter(Boolean).map((t) => html`<p>${t}</p>`)}
        ${site.sealTips?.length ? html`<ul class="cuidados">${site.sealTips.map((t) => html`<li>${t}</li>`)}</ul>` : ""}
      </div>
    </div></section>` : ""}`;

  return {
    title: site.brandName,
    view,
    mount(root) {
      initFilm(root, film);
      const slidesEl = [...root.querySelectorAll(".hero-slide")];
      const dots = [...root.querySelectorAll("[data-slide]")];
      if (slidesEl.length < 2) return;
      let cur = 0, timer;
      const go = (n) => {
        slidesEl[cur].classList.remove("active"); dots[cur]?.setAttribute("aria-current", "false");
        cur = (n + slidesEl.length) % slidesEl.length;
        slidesEl[cur].classList.add("active"); dots[cur]?.setAttribute("aria-current", "true");
        slidesEl[cur].querySelector("video")?.play?.().catch(() => {});
      };
      const start = () => { clearInterval(timer); if (!matchMedia("(prefers-reduced-motion: reduce)").matches) timer = setInterval(() => go(cur + 1), 7000); };
      dots.forEach((d) => d.addEventListener("click", () => { go(+d.dataset.slide); start(); }));
      start();
      // pára o intervalo quando o usuário sai da home
      addEventListener("hashchange", () => clearInterval(timer), { once: true });
    },
  };
}
