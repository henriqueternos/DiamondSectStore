import { Categories, Products } from "../../services/catalog.js";
import { openModal, confirmBox, toast } from "../../core/ui.js";
import { html, render, img, money, raw } from "../../core/utils.js";
import { galleryField, videoListField, val, checked } from "../forms.js";

const TERNO_SIZES = "46, 48, 50, 52, 54, 56, 58, 60";

export async function productsView() {
  const view = html`
    <div class="page-title"><h1>Produtos</h1><button class="btn btn-primary" data-new>Novo produto</button></div>
    <div class="filters">
      <input class="input" type="search" id="q" placeholder="Buscar por nome…" aria-label="Buscar produto">
      <select class="select" id="cat" aria-label="Filtrar por categoria"><option value="">Todas as categorias</option></select>
    </div>
    <div id="list"></div>`;

  return {
    title: "Produtos", view,
    async mount(root) {
      const list = root.querySelector("#list");
      const catSel = root.querySelector("#cat");
      const labelOf = (all) => {
        const by = new Map(all.map((c) => [c.id, c]));
        return (id) => { const c = by.get(id); if (!c) return "—"; const p = c.parentId ? by.get(c.parentId) : null; return p ? `${p.name} › ${c.name}` : c.name; };
      };
      const catOptions = (all, selected = "") => {
        const label = labelOf(all);
        return all.map((c) => html`<option value="${c.id}" ${selected === c.id ? "selected" : ""}>${label(c.id)}</option>`);
      };

      async function refresh() {
        const [all, prods] = await Promise.all([Categories.all(), Products.all()]);
        const label = labelOf(all);
        if (catSel.options.length === 1) render(catSel, html`<option value="">Todas as categorias</option>${catOptions(all)}`);
        const q = root.querySelector("#q").value.trim().toLowerCase();
        const ids = catSel.value ? await Categories.withDescendants(all.find((c) => c.id === catSel.value)) : null;
        const rows = prods.filter((p) => (!q || p.name.toLowerCase().includes(q)) && (!ids || ids.includes(p.categoryId)));
        render(list, html`<div class="table-wrap"><table class="tbl">
          <thead><tr><th></th><th>Produto</th><th>Categoria</th><th class="num">Preço</th><th class="num">Estoque</th><th>Status</th><th></th></tr></thead>
          <tbody>${rows.length ? rows.map((p) => html`<tr>
            <td>${p.images?.[0] ? html`<img class="thumb-s" src="${img(p.images[0], 120)}" alt="">` : html`<div class="thumb-s"></div>`}</td>
            <td><b>${p.name}</b>${p.featured ? html` <span class="pill warn">Destaque</span>` : ""}<div class="sub">${[p.badge, p.videos?.length ? `▶ ${p.videos.length} ${p.videos.length === 1 ? "vídeo" : "vídeos"}` : ""].filter(Boolean).join(" · ")}</div></td>
            <td>${label(p.categoryId)}</td><td class="num">${money(p.price)}</td>
            <td class="num">${p.stock <= 0 ? html`<span class="pill off">Esgotado</span>` : p.stock}</td>
            <td><span class="pill ${p.active === false ? "off" : "on"}">${p.active === false ? "Oculto" : "Visível"}</span></td>
            <td class="acts"><button class="btn btn-sm" data-edit="${p.id}">Editar</button> <button class="btn btn-sm" data-dup="${p.id}">Duplicar</button> <button class="btn btn-sm" data-del="${p.id}">Excluir</button></td>
          </tr>`) : html`<tr><td colspan="7" class="muted" style="padding:32px;text-align:center">${prods.length ? "Nenhum produto com esse filtro." : "Nenhum produto ainda. Crie uma categoria e depois o primeiro produto."}</td></tr>`}</tbody>
        </table></div>`);
      }

      async function openForm(prod, { asCopy = false } = {}) {
        const all = await Categories.all();
        if (!all.length) return toast("Crie uma categoria antes de cadastrar produtos.", "err");
        const isEdit = !!prod && !asCopy;
        const p = prod || { active: true, stock: 1, images: [], specs: [], sizes: [] };
        const gal = galleryField({ images: p.images || [] });
        const vids = videoListField({ videos: p.videos || [] });
        const specs = (p.specs?.length ? [...p.specs] : [{ k: "", v: "" }]);

        const m = openModal({
          title: isEdit ? `Editar ${p.name}` : asCopy ? "Duplicar produto" : "Novo produto", size: "lg",
          content: html`<form id="prod-form" novalidate>
            <div class="form-cols"><div>
              <div class="field"><label for="p-name">Nome</label><input class="input" id="p-name" name="name" value="${asCopy ? p.name + " (cópia)" : p.name || ""}" required></div>
              <div class="field"><label for="p-cat">Categoria</label><select class="select" id="p-cat" name="categoryId"><option value="">Escolha…</option>${catOptions(all, p.categoryId)}</select></div>
              <div class="grid-2">
                <div class="field"><label for="p-price">Preço (R$)</label><input class="input" id="p-price" name="price" type="number" step="0.01" min="0" value="${p.price ?? ""}"></div>
                <div class="field"><label for="p-old">Preço “de” (opcional)</label><input class="input" id="p-old" name="oldPrice" type="number" step="0.01" min="0" value="${p.oldPrice || ""}"><span class="hint">Aparece riscado ao lado do preço.</span></div>
                <div class="field"><label for="p-stock">Estoque</label><input class="input" id="p-stock" name="stock" type="number" min="0" step="1" value="${p.stock ?? 0}"></div>
                <div class="field"><label for="p-badge">Etiqueta</label><input class="input" id="p-badge" name="badge" list="badges" value="${p.badge || ""}"><datalist id="badges"><option value="Novo"><option value="Mais vendido"><option value="Edição limitada"></datalist></div>
              </div>
              <div class="field"><label for="p-short">Resumo (uma frase)</label><input class="input" id="p-short" name="short" value="${p.short || ""}"></div>
              <div class="field"><label for="p-desc">Descrição</label><textarea class="textarea" id="p-desc" name="description">${p.description || ""}</textarea><span class="hint">Deixe uma linha em branco para separar parágrafos.</span></div>
            </div><div>
              <div class="field"><span class="lbl">Fotos</span><div data-slot="gallery"></div></div>
              <div class="field"><span class="lbl">Vídeos (opcional)</span><div data-slot="videos"></div></div>
              <div class="field"><label for="p-sizes">Tamanhos disponíveis</label><input class="input" id="p-sizes" name="sizes" value="${(p.sizes || []).join(", ")}" placeholder="Ex.: 46, 48, 50 — vazio se não tiver">
                <button type="button" class="link-btn" data-sizes style="text-align:left;color:var(--ouro)">Usar tamanhos de terno (${TERNO_SIZES})</button></div>
              <div class="field"><span class="lbl">Características</span><div id="specs"></div><button type="button" class="btn btn-sm" data-addspec>+ Adicionar característica</button><span class="hint">Ex.: Material → Prata 925 · Fecho → Lagosta · Cor → Preto</span></div>
              <label class="check" style="margin-bottom:10px"><input type="checkbox" name="featured" ${p.featured ? "checked" : ""}> Mostrar em destaque na home</label>
              <label class="check"><input type="checkbox" name="active" ${p.active !== false ? "checked" : ""}> Visível na loja</label>
            </div></div>
            <div class="modal-foot"><button type="button" class="btn" data-close>Cancelar</button><button class="btn btn-primary" type="submit">Salvar produto</button></div>
          </form>`,
        });
        m.q('[data-slot="gallery"]').replaceWith(gal.el);
        m.q('[data-slot="videos"]').replaceWith(vids.el);

        const specBox = m.q("#specs");
        const drawSpecs = () => render(specBox, html`${specs.map((s, i) => html`<div class="spec-row"><input class="input" data-sk="${i}" value="${s.k}" placeholder="Nome" aria-label="Nome da característica"><input class="input" data-sv="${i}" value="${s.v}" placeholder="Valor" aria-label="Valor"><button type="button" class="btn btn-sm" data-rmspec="${i}" aria-label="Remover">×</button></div>`)}`);
        drawSpecs();
        specBox.addEventListener("input", (e) => {
          if (e.target.dataset.sk !== undefined) specs[+e.target.dataset.sk].k = e.target.value;
          if (e.target.dataset.sv !== undefined) specs[+e.target.dataset.sv].v = e.target.value;
        });
        m.el.addEventListener("click", (e) => {
          const t = e.target.closest("button"); if (!t) return;
          if (t.hasAttribute("data-addspec")) { specs.push({ k: "", v: "" }); drawSpecs(); }
          if (t.dataset.rmspec !== undefined) { specs.splice(+t.dataset.rmspec, 1); drawSpecs(); }
          if (t.hasAttribute("data-sizes")) m.q("#p-sizes").value = TERNO_SIZES;
        });

        m.q("#prod-form").addEventListener("submit", async (e) => {
          e.preventDefault();
          const f = e.target;
          if (vids.busy()) return toast("Aguarde o envio do vídeo terminar.", "err");
          try {
            await Products.save({
              name: val(f, "name"), slug: p.slug, categoryId: val(f, "categoryId"),
              price: val(f, "price"), oldPrice: val(f, "oldPrice"), stock: val(f, "stock"),
              badge: val(f, "badge"), short: val(f, "short"), description: val(f, "description"),
              images: gal.get(), videos: vids.get(), sizes: val(f, "sizes").split(",").map((s) => s.trim()).filter(Boolean),
              specs, featured: checked(f, "featured"), active: checked(f, "active"),
              order: p.order, createdAt: asCopy ? undefined : p.createdAt,
            }, isEdit ? p.id : null);
            toast("Produto salvo."); m.close(); refresh();
          } catch (err) { toast(err.message, "err"); }
        });
      }

      root.addEventListener("click", async (e) => {
        const t = e.target.closest("button"); if (!t) return;
        const find = async (id) => (await Products.all()).find((p) => p.id === id);
        if (t.hasAttribute("data-new")) openForm(null);
        if (t.dataset.edit) openForm(await find(t.dataset.edit));
        if (t.dataset.dup) openForm(await find(t.dataset.dup), { asCopy: true });
        if (t.dataset.del) {
          const p = await find(t.dataset.del);
          if (await confirmBox(`Excluir “${p.name}”? Esta ação não pode ser desfeita. Se quiser só tirar da loja, desmarque “Visível na loja”.`, { confirmLabel: "Excluir", danger: true })) {
            try { await Products.remove(p.id); toast("Produto excluído."); refresh(); } catch (err) { toast(err.message, "err"); }
          }
        }
      });
      root.querySelector("#q").addEventListener("input", refresh);
      catSel.addEventListener("change", refresh);
      await refresh();
    },
  };
}
