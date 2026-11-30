import { Orders, ORDER_STATUS } from "../../services/catalog.js";
import { openModal, confirmBox, toast } from "../../core/ui.js";
import { html, render, money, dateTime, raw } from "../../core/utils.js";
import { waNumber } from "../../store/components.js";

export async function ordersView() {
  const view = html`<div class="page-title"><h1>Pedidos</h1></div><div id="list"></div>`;
  return {
    title: "Pedidos", view,
    async mount(root) {
      const list = root.querySelector("#list");
      let orders = [];
      const code = (o) => o.id.slice(0, 6).toUpperCase();

      async function refresh() {
        orders = await Orders.all();
        render(list, html`<div class="table-wrap"><table class="tbl">
          <thead><tr><th>Pedido</th><th>Data</th><th>Cliente</th><th class="num">Total</th><th>Status</th><th></th></tr></thead>
          <tbody>${orders.length ? orders.map((o) => html`<tr>
            <td><b>#${code(o)}</b></td><td>${dateTime(o.createdAt)}</td>
            <td>${o.customer?.name} ${o.uid ? html`<span class="pill">Conta</span>` : ""}<div class="sub">${o.customer?.whatsapp}</div></td>
            <td class="num">${money(o.total)}</td>
            <td><select class="select" data-status="${o.id}" style="min-height:36px;padding:4px 10px;width:auto" aria-label="Status do pedido ${code(o)}">${Object.entries(ORDER_STATUS).map(([k, n]) => html`<option value="${k}" ${o.status === k ? "selected" : ""}>${n}</option>`)}</select></td>
            <td class="acts"><button class="btn btn-sm" data-view="${o.id}">Ver pedido</button></td>
          </tr>`) : html`<tr><td colspan="6" class="muted" style="padding:32px;text-align:center">Nenhum pedido ainda. Quando um cliente finalizar a sacola, ele aparece aqui.</td></tr>`}</tbody>
        </table></div>`);
      }

      list.addEventListener("change", async (e) => {
        const id = e.target.dataset.status; if (!id) return;
        try { await Orders.setStatus(orders.find((o) => o.id === id), e.target.value); toast("Status atualizado."); refresh(); }
        catch (err) { toast(err.message, "err"); }
      });
      list.addEventListener("click", (e) => {
        const id = e.target.closest("[data-view]")?.dataset.view; if (!id) return;
        const o = orders.find((x) => x.id === id);
        const m = openModal({
          title: `Pedido #${code(o)}`,
          content: html`
            <dl class="kv"><dt>Data</dt><dd>${dateTime(o.createdAt)}</dd><dt>Cliente</dt><dd>${o.customer?.name}</dd>
              <dt>WhatsApp</dt><dd>${o.customer?.whatsapp} · <a href="https://wa.me/${waNumber(o.customer?.whatsapp)}" target="_blank" rel="noopener" style="color:var(--ouro);font-weight:600">Abrir conversa</a></dd>
              ${o.customer?.notes ? html`<dt>Observações</dt><dd style="white-space:pre-wrap">${o.customer.notes}</dd>` : ""}</dl>
            <table class="tbl"><tbody>${(o.items || []).map((i) => html`<tr><td>${i.name}${i.size ? html`<div class="sub">Tamanho ${i.size}</div>` : ""}</td><td class="num">${i.qty} × ${money(i.price)}</td><td class="num">${money(i.qty * i.price)}</td></tr>`)}
              <tr><td colspan="2" class="num"><b>Total</b></td><td class="num"><b>${money(o.total)}</b></td></tr></tbody></table>
            <div class="modal-foot"><button class="btn btn-danger" data-del>Excluir pedido</button><button class="btn" data-close>Fechar</button></div>`,
        });
        m.q("[data-del]").addEventListener("click", async () => {
          if (await confirmBox("Excluir este pedido definitivamente?", { confirmLabel: "Excluir", danger: true })) {
            await Orders.remove(o.id); m.close(); toast("Pedido excluído."); refresh();
          }
        });
      });
      await refresh();
    },
  };
}
