import { Site, Categories } from "../../services/catalog.js";
import { toast } from "../../core/ui.js";
import { html, render } from "../../core/utils.js";
import { mediaField } from "../forms.js";

export async function bannersView() {
  const [site, cats] = await Promise.all([Site.get(), Categories.active()]);
  const view = html`
    <div class="page-title"><h1>Destaques da home</h1><button class="btn" data-add>Adicionar destaque</button></div>
    <p class="muted" style="max-width:72ch;margin-bottom:20px">São as imagens ou vídeos grandes que aparecem no topo da página inicial. Com mais de um, eles passam sozinhos. Use fotos horizontais (16:9) com a pessoa à direita, porque o texto fica à esquerda.</p>
    <div id="slides"></div>
    <div class="sticky-save"><button class="btn btn-primary" data-save>Salvar destaques</button></div>
    <datalist id="links">${cats.map((c) => html`<option value="#/c/${c.slug}">${c.name}</option>`)}<option value="#/sobre">Sobre</option></datalist>`;

  return {
    title: "Destaques", view,
    mount(root) {
      const box = root.querySelector("#slides");
      // cada destaque guarda seu campo de mídia; os textos são lidos dos inputs ao salvar
      let slides = (site.heroSlides || []).map((s) => ({ ...s, field: mediaField({ value: s, video: true }) }));

      const sync = () => {
        box.querySelectorAll("[data-i]").forEach((card) => {
          const s = slides[+card.dataset.i];
          card.querySelectorAll("[data-k]").forEach((inp) => { s[inp.dataset.k] = inp.value; });
        });
      };
      function draw() {
        if (!slides.length) { render(box, html`<div class="panel muted" style="text-align:center">Nenhum destaque. A home mostrará apenas o nome da marca. Clique em “Adicionar destaque”.</div>`); return; }
        render(box, html`${slides.map((s, i) => html`
          <div class="slide-card" data-i="${i}">
            <div class="slide-head"><span>Destaque ${i + 1}</span>
              <span class="row gap"><button class="btn btn-sm" data-mv="-1" ${i === 0 ? "disabled" : ""} aria-label="Subir">↑</button><button class="btn btn-sm" data-mv="1" ${i === slides.length - 1 ? "disabled" : ""} aria-label="Descer">↓</button><button class="btn btn-sm" data-rm>Remover</button></span></div>
            <div data-slot></div>
            <div>
              <div class="field"><label>Título</label><input class="input" data-k="title" value="${s.title || ""}"></div>
              <div class="field"><label>Frase de apoio</label><input class="input" data-k="subtitle" value="${s.subtitle || ""}"></div>
              <div class="grid-2">
                <div class="field"><label>Texto do botão</label><input class="input" data-k="ctaLabel" value="${s.ctaLabel || ""}" placeholder="Vazio = sem botão"></div>
                <div class="field"><label>Link do botão</label><input class="input" data-k="ctaLink" list="links" value="${s.ctaLink || ""}" placeholder="#/c/ternos"></div>
              </div>
            </div>
          </div>`)}`);
        box.querySelectorAll("[data-i]").forEach((card) => card.querySelector("[data-slot]").replaceWith(slides[+card.dataset.i].field.el));
      }
      draw();

      root.addEventListener("click", (e) => {
        const t = e.target.closest("button"); if (!t) return;
        if (t.hasAttribute("data-add")) { sync(); slides.push({ title: "", subtitle: "", ctaLabel: "", ctaLink: "", field: mediaField({ video: true }) }); draw(); }
        const card = t.closest("[data-i]");
        if (card && t.hasAttribute("data-rm")) { sync(); slides.splice(+card.dataset.i, 1); draw(); }
        if (card && t.dataset.mv) { sync(); const i = +card.dataset.i, j = i + +t.dataset.mv; [slides[i], slides[j]] = [slides[j], slides[i]]; draw(); }
        if (t.hasAttribute("data-save")) save();
      });

      async function save() {
        sync();
        if (slides.some((s) => !s.field.get().url)) return toast("Todo destaque precisa de uma imagem ou vídeo. Remova os vazios.", "err");
        try {
          const heroSlides = slides.map((s) => {
            const m = s.field.get();
            return { type: m.type, url: m.url, title: s.title?.trim() || "", subtitle: s.subtitle?.trim() || "", ctaLabel: s.ctaLabel?.trim() || "", ctaLink: s.ctaLink?.trim() || "" };
          });
          await Site.save({ ...(await Site.get()), heroSlides });
          toast("Destaques salvos. Já estão no site.");
        } catch (err) { toast(err.message, "err"); }
      }
    },
  };
}
