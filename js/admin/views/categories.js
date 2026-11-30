import { Categories, Products } from "../../services/catalog.js";
import { openModal, confirmBox, toast } from "../../core/ui.js";
import { html, render, img, raw } from "../../core/utils.js";
import { mediaField, val, checked } from "../forms.js";

export async function categoriesView() {
  const view = html`
    <div class="page-title"><h1>Categorias</h1><button class="btn btn-primary" data-new>Nova categoria</button></div>
    <p class="muted" style="max-width:70ch;margin-bottom:20px">Crie coleções (como “Ternos”) e subcategorias (como “Correntes” dentro de “Joias Prata 925”). Cada categoria pode ter sua própria imagem ou vídeo no topo da página.</p>
    <div id="list"></div>`;

  return {
    title: "Categorias", view,
    async mount(root) {
      const list = root.querySelector("#list");

      async function refresh() {
        const [all, prods] = await Promise.all([Categories.all(), Products.all()]);
        const tops = all.filter((c) => !c.parentId);
        const rows = tops.flatMap((t) => [t, ...all.filter((c) => c.parentId === t.id)]);
        const count = (id) => prods.filter((p) => p.categoryId === id).length;
        render(list, html`<div class="table-wrap"><table class="tbl">
          <thead><tr><th>Categoria</th><th>Topo da página</th><th class="num">Produtos</th><th class="num">Ordem</th><th>Status</th><th></th></tr></thead>
          <tbody>${rows.length ? rows.map((c) => html`<tr>
            <td class="${c.parentId ? "indent" : ""}"><b>${c.name}</b><div class="sub">#/c/${c.slug}</div></td>
            <td>${c.hero?.type === "video" ? "Vídeo" : c.hero?.type === "image" ? "Imagem" : html`<span class="muted">Nenhum</span>`}</td>
            <td class="num">${count(c.id)}</td><td class="num">${c.order ?? "—"}</td>
            <td><span class="pill ${c.active === false ? "off" : "on"}">${c.active === false ? "Oculta" : "Visível"}</span>${c.showOnHome ? html` <span class="pill warn">Na home</span>` : ""}</td>
            <td class="acts"><button class="btn btn-sm" data-edit="${c.id}">Editar</button> <button class="btn btn-sm" data-del="${c.id}">Excluir</button></td>
          </tr>`) : html`<tr><td colspan="6" class="muted" style="padding:32px;text-align:center">Nenhuma categoria ainda. Clique em “Nova categoria”.</td></tr>`}</tbody>
        </table></div>`);
        list._all = all;
      }

      async function openForm(cat) {
        const all = await Categories.all();
        const isEdit = !!cat;
        const c = cat || { active: true, order: all.length + 1, hero: { type: "none" } };
        const hasKids = isEdit && all.some((x) => x.parentId === c.id);
        const parents = all.filter((x) => !x.parentId && x.id !== c.id);
        const card = mediaField({ value: { type: "image", url: c.cardImage }, shape: "tall" });
        const hero = mediaField({ value: c.hero, video: true });

        const m = openModal({
          title: isEdit ? `Editar ${c.name}` : "Nova categoria", size: "lg",
          content: html`<form id="cat-form" novalidate>
            <div class="form-cols"><div>
              <div class="field"><label for="f-name">Nome</label><input class="input" id="f-name" name="name" value="${c.name || ""}" required></div>
              <div class="field"><label for="f-parent">Dentro de</label>
                <select class="select" id="f-parent" name="parentId" ${hasKids ? "disabled" : ""}>
                  <option value="">Nenhuma — é uma coleção principal (aparece no menu)</option>
                  ${parents.map((p) => html`<option value="${p.id}" ${c.parentId === p.id ? "selected" : ""}>${p.name}</option>`)}
                </select>${hasKids ? html`<span class="hint">Esta categoria tem subcategorias, por isso não pode ficar dentro de outra.</span>` : ""}</div>
              <div class="field"><label for="f-desc">Descrição curta</label><textarea class="textarea" id="f-desc" name="description" style="min-height:80px">${c.description || ""}</textarea><span class="hint">Aparece no topo da página da categoria e no cartão da home.</span></div>
              <div class="grid-2"><div class="field"><label for="f-order">Ordem no menu</label><input class="input" id="f-order" name="order" type="number" value="${c.order ?? ""}"></div></div>
              <label class="check" style="margin-bottom:10px"><input type="checkbox" name="active" ${c.active !== false ? "checked" : ""}> Visível na loja</label>
              <label class="check"><input type="checkbox" name="showOnHome" ${c.showOnHome ? "checked" : ""}> Mostrar como cartão na página inicial</label>
            </div><div>
              <div class="field"><span class="lbl">Imagem do cartão da home</span><div data-slot="card"></div></div>
              <div class="field"><span class="lbl">Topo da página (imagem ou vídeo)</span><div data-slot="hero"></div>
                <span class="hint">Vídeos tocam sem som, em loop. Prefira arquivos curtos (até 15 s).</span></div>
              <div class="field"><label for="f-ht">Título sobre a imagem</label><input class="input" id="f-ht" name="heroTitle" value="${c.hero?.title || ""}" placeholder="Se vazio, usa o nome da categoria"></div>
              <div class="field"><label for="f-hs">Frase sobre a imagem</label><input class="input" id="f-hs" name="heroSubtitle" value="${c.hero?.subtitle || ""}"></div>
            </div></div>
            <div class="modal-foot"><button type="button" class="btn" data-close>Cancelar</button><button class="btn btn-primary" type="submit">Salvar categoria</button></div>
          </form>`,
        });
        m.q('[data-slot="card"]').replaceWith(card.el);
        m.q('[data-slot="hero"]').replaceWith(hero.el);

        m.q("#cat-form").addEventListener("submit", async (e) => {
          e.preventDefault();
          const f = e.target;
          const h = hero.get();
          try {
            await Categories.save({
              name: val(f, "name"), slug: c.slug, parentId: hasKids ? null : val(f, "parentId"),
              description: val(f, "description"), order: val(f, "order"),
              active: checked(f, "active"), showOnHome: checked(f, "showOnHome"),
              cardImage: card.get().url,
              hero: h.url ? { type: h.type, url: h.url, title: val(f, "heroTitle").trim(), subtitle: val(f, "heroSubtitle").trim() } : { type: "none", title: val(f, "heroTitle").trim(), subtitle: val(f, "heroSubtitle").trim() },
            }, isEdit ? c.id : null);
            toast("Categoria salva."); m.close(); refresh();
          } catch (err) { toast(err.message, "err"); }
        });
      }

      root.addEventListener("click", async (e) => {
        const t = e.target.closest("button"); if (!t) return;
        if (t.hasAttribute("data-new")) openForm(null);
        if (t.dataset.edit) openForm((await Categories.all()).find((c) => c.id === t.dataset.edit));
        if (t.dataset.del) {
          const c = (await Categories.all()).find((x) => x.id === t.dataset.del);
          if (await confirmBox(`Excluir a categoria “${c.name}”? Esta ação não pode ser desfeita.`, { confirmLabel: "Excluir", danger: true })) {
            try { await Categories.remove(c.id); toast("Categoria excluída."); refresh(); } catch (err) { toast(err.message, "err"); }
          }
        }
      });
      await refresh();
    },
  };
}
