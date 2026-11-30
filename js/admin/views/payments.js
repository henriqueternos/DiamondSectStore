import { Payments, PAY_KINDS, ADDRESS_LABEL } from "../../services/catalog.js";
import { openModal, confirmBox, toast } from "../../core/ui.js";
import { html, render } from "../../core/utils.js";
import { mediaField, val, checked } from "../forms.js";

const short = (a) => (a ? (a.length > 18 ? `${a.slice(0, 8)}…${a.slice(-6)}` : a) : "");

export async function paymentsView() {
  const view = html`
    <div class="page-title"><h1>Formas de pagamento</h1><button class="btn btn-primary" data-new>Nova forma de pagamento</button></div>
    <p class="muted" style="max-width:74ch;margin-bottom:20px">Deixei vagas prontas para as principais criptomoedas, <b>todas desativadas e sem endereço</b>. Preencha o endereço da sua carteira e ative quando quiser. Só aparecem para o cliente as formas <b>ativas e com endereço preenchido</b>. Você também pode criar qualquer outra (outra moeda, rede, Pix…).</p>
    <div class="alert"><b>Cuidado com o endereço.</b> Um endereço errado significa dinheiro perdido, sem como recuperar. Copie e cole direto da carteira e faça um envio de teste pequeno. Toda alteração fica registrada no histórico (Segurança).</div>
    <div id="list"></div>`;

  return {
    title: "Pagamentos", view,
    async mount(root) {
      const list = root.querySelector("#list");

      async function refresh() {
        const all = await Payments.all();
        render(list, html`<div class="table-wrap"><table class="tbl">
          <thead><tr><th>Forma</th><th>Rede</th><th>Endereço / chave</th><th class="num">Desconto</th><th>Na loja</th><th></th></tr></thead>
          <tbody>${all.length ? all.map((m) => html`<tr>
            <td><b>${m.name}</b> ${m.symbol ? html`<span class="pill">${m.symbol}</span>` : ""}<div class="sub">${PAY_KINDS[m.kind] || ""}</div></td>
            <td>${m.network || html`<span class="muted">—</span>`}</td>
            <td>${m.address ? html`<code>${short(m.address)}</code>` : html`<span class="pill warn">Preencher</span>`}</td>
            <td class="num">${m.discountPercent ? `${m.discountPercent}%` : "—"}</td>
            <td><span class="pill ${m.active && m.address ? "on" : "off"}">${m.active && m.address ? "Ativa" : "Desativada"}</span></td>
            <td class="acts"><button class="btn btn-sm" data-paytoggle="${m.id}">${m.active ? "Desativar" : "Ativar"}</button> <button class="btn btn-sm" data-edit="${m.id}">Editar</button> <button class="btn btn-sm" data-del="${m.id}">Excluir</button></td>
          </tr>`) : html`<tr><td colspan="6" class="muted" style="padding:32px;text-align:center">Nenhuma forma cadastrada. Em Configurações você pode importar os modelos de exemplo.</td></tr>`}</tbody>
        </table></div>`);
      }

      async function openForm(m) {
        const isEdit = !!m;
        const p = m || { kind: "crypto", active: false, order: (await Payments.all()).length + 1, discountPercent: 0 };
        const qr = mediaField({ value: { type: "image", url: p.qrImage }, shape: "square" });
        const mod = openModal({
          title: isEdit ? `Editar ${p.name}` : "Nova forma de pagamento", size: "lg",
          content: html`<form id="pay-form" novalidate>
            <div class="form-cols"><div>
              <div class="field"><label for="m-kind">Tipo</label><select class="select" id="m-kind" name="kind">${Object.entries(PAY_KINDS).map(([k, n]) => html`<option value="${k}" ${p.kind === k ? "selected" : ""}>${n}</option>`)}</select></div>
              <div class="grid-2">
                <div class="field"><label for="m-name">Nome</label><input class="input" id="m-name" name="name" value="${p.name || ""}" placeholder="Ex.: USDT"></div>
                <div class="field"><label for="m-sym">Sigla</label><input class="input" id="m-sym" name="symbol" value="${p.symbol || ""}" placeholder="USDT"></div>
              </div>
              <div class="field"><label for="m-net">Rede</label><input class="input" id="m-net" name="network" value="${p.network || ""}" placeholder="Ex.: Tron (TRC-20)"><span class="hint">Confira a rede. É o erro mais comum e mais caro.</span></div>
              <div class="field"><label for="m-addr" id="addr-label">${ADDRESS_LABEL[p.kind] || "Endereço"}</label><input class="input" id="m-addr" name="address" value="${p.address || ""}" autocomplete="off" spellcheck="false" placeholder="Cole aqui o endereço da sua carteira"></div>
              <div class="field"><label for="m-memo">Memo / Tag (se a rede exigir)</label><input class="input" id="m-memo" name="memo" value="${p.memo || ""}"></div>
            </div><div>
              <div class="field"><span class="lbl">QR Code (opcional)</span><div data-slot="qr"></div><span class="hint">Gere o QR na sua própria carteira e envie a imagem.</span></div>
              <div class="field"><label for="m-ins">Instruções para o cliente</label><textarea class="textarea" id="m-ins" name="instructions" style="min-height:90px">${p.instructions || ""}</textarea></div>
              <div class="grid-2">
                <div class="field"><label for="m-disc">Desconto (%)</label><input class="input" id="m-disc" name="discountPercent" type="number" min="0" max="50" step="0.5" value="${p.discountPercent || 0}"><span class="hint">Aplicado no total do pedido. 0 = sem desconto.</span></div>
                <div class="field"><label for="m-ord">Ordem</label><input class="input" id="m-ord" name="order" type="number" value="${p.order ?? ""}"></div>
              </div>
              <label class="check"><input type="checkbox" name="active" ${p.active ? "checked" : ""}> Disponível na loja</label>
            </div></div>
            <div class="modal-foot"><button type="button" class="btn" data-close>Cancelar</button><button class="btn btn-primary" type="submit">Salvar</button></div>
          </form>`,
        });
        mod.q('[data-slot="qr"]').replaceWith(qr.el);
        mod.q("#m-kind").addEventListener("change", (e) => { mod.q("#addr-label").textContent = ADDRESS_LABEL[e.target.value] || "Endereço"; });

        mod.q("#pay-form").addEventListener("submit", async (e) => {
          e.preventDefault();
          const f = e.target;
          const newAddr = val(f, "address").replace(/\s+/g, "");
          try {
            // Mudar um endereço já existente é a ação mais sensível: exige conferência explícita.
            if (isEdit && p.address && newAddr !== p.address) {
              const ok = await confirmBox(`Você está TROCANDO o endereço de recebimento de ${p.name}.\n\nAntigo: ${p.address}\nNovo: ${newAddr || "(vazio)"}\n\nConfirme que o novo endereço é seu. A troca será registrada no histórico.`, { confirmLabel: "Sim, trocar endereço", danger: true });
              if (!ok) return;
            }
            await Payments.save({
              kind: val(f, "kind"), name: val(f, "name"), symbol: val(f, "symbol"), network: val(f, "network"),
              address: newAddr, memo: val(f, "memo"), instructions: val(f, "instructions"),
              qrImage: qr.get().url, discountPercent: val(f, "discountPercent"), order: val(f, "order"), active: checked(f, "active"),
            }, isEdit ? p.id : null);
            toast("Forma de pagamento salva."); mod.close(); refresh();
          } catch (err) { toast(err.message, "err"); }
        });
      }

      root.addEventListener("click", async (e) => {
        const t = e.target.closest("button"); if (!t) return;
        const find = async (id) => (await Payments.all()).find((m) => m.id === id);
        if (t.hasAttribute("data-new")) openForm(null);
        if (t.dataset.edit) openForm(await find(t.dataset.edit));
        if (t.dataset.paytoggle) {
          const m = await find(t.dataset.paytoggle);
          try { await Payments.save({ ...m, active: !m.active }, m.id); toast(m.active ? "Desativada." : "Ativada."); refresh(); }
          catch (err) { toast(err.message, "err"); }
        }
        if (t.dataset.del) {
          const m = await find(t.dataset.del);
          if (await confirmBox(`Excluir “${m.name}${m.network ? " · " + m.network : ""}”?`, { confirmLabel: "Excluir", danger: true })) {
            await Payments.remove(m.id); toast("Excluída."); refresh();
          }
        }
      });
      await refresh();
    },
  };
}
