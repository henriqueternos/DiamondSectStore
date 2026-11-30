import { Site, Products, Orders, Payments, ADDRESS_LABEL } from "../../services/catalog.js";
import { Cart } from "../../core/cart.js";
import { toast } from "../../core/ui.js";
import { Customer } from "../customer.js";
import { Account } from "../../services/account.js";
import { html, img, money, digits, raw, render } from "../../core/utils.js";
import { waLink } from "../components.js";

export async function cartView() {
  const [site, products, pays] = await Promise.all([Site.get(), Products.active(), Payments.available().catch(() => [])]);
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines = () => Cart.items().map((i) => ({ ...i, p: byId.get(i.id) })).filter((l) => l.p);
  const totalOf = (ls) => ls.reduce((s, l) => s + l.p.price * l.qty, 0);

  const body = () => {
    const ls = lines();
    if (!ls.length) return html`<div class="empty"><h2>Sua sacola está vazia</h2><p class="muted">Escolha uma peça e ela aparece aqui.</p><a class="btn btn-primary" href="#/">Ver a loja</a></div>`;
    return html`
    <div class="cart-layout">
      <div>${ls.map((l) => html`
        <div class="line">
          <a class="line-img" href="#/p/${l.p.slug}">${l.p.images?.[0] ? html`<img src="${img(l.p.images[0], 300)}" alt="">` : ""}</a>
          <div>
            <h3><a href="#/p/${l.p.slug}">${l.p.name}</a></h3>
            ${l.size ? html`<small>Tamanho ${l.size}</small>` : ""}
            <div class="qty"><button data-dec="${l.id}" data-size="${l.size}" aria-label="Diminuir">−</button><span>${l.qty}</span><button data-inc="${l.id}" data-size="${l.size}" aria-label="Aumentar">+</button></div>
          </div>
          <div class="line-end"><b>${money(l.p.price * l.qty)}</b><button class="link-btn" data-rm="${l.id}" data-size="${l.size}">Remover</button></div>
        </div>`)}</div>
      <form class="summary" id="checkout" novalidate>
        <h2>Finalizar pedido</h2>
        <div class="acct-note" data-acct></div>
        <div class="field"><label for="c-name">Seu nome</label><input class="input" id="c-name" name="name" required autocomplete="name"></div>
        <div class="field"><label for="c-wa">Seu WhatsApp</label><input class="input" id="c-wa" name="whatsapp" type="tel" inputmode="tel" placeholder="(DDD) 9 0000-0000" required autocomplete="tel"></div>
        <div class="field"><label for="c-notes">Endereço de entrega ou observações</label><textarea class="textarea" id="c-notes" name="notes" style="min-height:84px"></textarea></div>
        ${pays.length ? html`<fieldset class="pay"><legend>Forma de pagamento</legend>${pays.map((m, i) => html`
          <label class="pay-opt"><input type="radio" name="pay" value="${m.id}" ${i === 0 ? "checked" : ""}><span><b>${m.name}${m.network ? ` · ${m.network}` : ""}</b>${m.discountPercent > 0 ? html`<small class="disc">${m.discountPercent}% de desconto</small>` : ""}</span></label>`)}</fieldset>` : ""}
        <div class="hp" aria-hidden="true"><label>Não preencha<input name="website" tabindex="-1" autocomplete="off"></label></div>
        <div class="totals" data-totals></div>
        <label class="check" data-saveprof hidden style="margin-top:14px"><input type="checkbox" name="saveprof" checked> Salvar meus dados para os próximos pedidos</label>
        <button class="btn btn-gold btn-block" type="submit" style="margin-top:16px">Enviar pedido</button>
        <p class="muted" style="font-size:.85rem;margin:14px 0 0">O pagamento e o frete são combinados com a loja pelo WhatsApp.</p>
      </form>
    </div>`;
  };

  const view = html`<div class="container"><h1 style="font-size:clamp(2rem,4vw,3rem);margin:40px 0 24px">Sacola</h1><div id="cart-body"></div></div>`;

  return {
    title: "Sacola", view,
    mount(root) {
      const box = root.querySelector("#cart-body");
      const picked = () => pays.find((m) => m.id === box.querySelector('input[name="pay"]:checked')?.value) || null;
      const calc = () => {
        const sub = totalOf(lines()), pct = picked()?.discountPercent || 0;
        const off = Math.round(sub * pct) / 100;
        return { sub, pct, off, total: Math.round((sub - off) * 100) / 100 };
      };
      const totals = () => {
        const t = box.querySelector("[data-totals]"); if (!t) return;
        const c = calc();
        render(t, html`${c.pct ? html`<div><span>Subtotal</span><span>${money(c.sub)}</span></div><div><span>Desconto ${c.pct}%</span><span>− ${money(c.off)}</span></div>` : ""}
          <div class="total-row" style="border:0;margin:0;padding:6px 0 0"><span>Total</span><b>${money(c.total)}</b></div>`);
      };
      // conta do cliente: aviso, preenchimento automático e "salvar meus dados"
      const acct = async () => {
        const note = box.querySelector("[data-acct]"); if (!note) return;
        const u = Customer.user;
        render(note, u ? html`<p>Você está conectado como <b>${u.email}</b>. O pedido fica em “Meus pedidos”.</p>`
                       : html`<p>Quer acompanhar o pedido? <a href="#/entrar" data-needlogin>Entre ou crie sua conta</a>. Ou finalize sem conta, é só preencher abaixo.</p>`);
        box.querySelector("[data-saveprof]").hidden = !u;
        if (!u) return;
        const p = (await Account.getProfile(u.uid).catch(() => null)) || {};
        const f = box.querySelector("#checkout"); if (!f) return;
        if (!f.elements.name.value) f.elements.name.value = p.name || u.name || "";
        if (!f.elements.whatsapp.value) f.elements.whatsapp.value = p.whatsapp || "";
        if (!f.elements.notes.value) f.elements.notes.value = p.address || "";
      };
      const draw = () => { render(box, body()); totals(); acct(); };
      draw();
      Customer.onChange(() => { if (box.isConnected) acct(); });
      box.addEventListener("click", (e) => { if (e.target.closest("[data-needlogin]")) sessionStorage.setItem("ds_next", "#/carrinho"); });
      box.addEventListener("change", (e) => { if (e.target.name === "pay") totals(); });

      box.addEventListener("click", (e) => {
        const t = e.target.closest("button");
        if (!t) return;
        const find = (id, size) => Cart.items().find((i) => i.id === id && i.size === size);
        if (t.dataset.inc) { const it = find(t.dataset.inc, t.dataset.size); const max = byId.get(t.dataset.inc)?.stock ?? 99; if (it && it.qty < max) Cart.setQty(it.id, it.size, it.qty + 1); else toast("Quantidade máxima em estoque.", "err"); draw(); }
        if (t.dataset.dec) { const it = find(t.dataset.dec, t.dataset.size); if (it) Cart.setQty(it.id, it.size, it.qty - 1); draw(); }
        if (t.dataset.rm) { Cart.remove(t.dataset.rm, t.dataset.size); draw(); }
      });

      box.addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const name = String(f.get("name")).trim(), phone = String(f.get("whatsapp")).trim();
        if (name.length < 2) return toast("Informe seu nome.", "err");
        if (digits(phone).length < 10) return toast("Informe um WhatsApp com DDD.", "err");

        if (String(f.get("website") || "")) { Cart.clear(); return; }               // robô preencheu a isca: descarta em silêncio
        const last = Number(localStorage.getItem("ds_last_order") || 0);
        if (Date.now() - last < 30000) return toast("Aguarde alguns segundos antes de enviar outro pedido.", "err");

        const ls = lines();
        const items = ls.map((l) => ({ productId: l.id, name: l.p.name, size: l.size || "", qty: l.qty, price: l.p.price }));
        const pay = picked(), c = calc(), total = c.total;
        const payment = pay ? { id: pay.id, label: `${pay.name}${pay.network ? ` · ${pay.network}` : ""}`, network: pay.network || "", discountPercent: c.pct } : null;
        const btn = e.target.querySelector("button[type=submit]");
        btn.disabled = true; btn.textContent = "Enviando…";

        let order = null;
        try { order = await Orders.create({ customer: { name, whatsapp: phone, notes: String(f.get("notes")).trim() }, items, total, payment, uid: Customer.user?.uid }); }
        catch (err) { console.error(err); toast("Não foi possível registrar o pedido no sistema. Envie pelo WhatsApp mesmo assim.", "err"); }

        const code = order ? order.id.slice(0, 6).toUpperCase() : "";
        const msg = [
          `*Novo pedido — ${site.brandName}*${code ? `  #${code}` : ""}`,
          `Cliente: ${name}`, `WhatsApp: ${phone}`, "",
          ...items.map((i) => `• ${i.name}${i.size ? ` (tam. ${i.size})` : ""} × ${i.qty} — ${money(i.price * i.qty)}`),
          ...(payment ? ["", `Pagamento: ${payment.label}`] : []),
          ...(c.pct ? [`Desconto ${c.pct}%: − ${money(c.off)}`] : []),
          "", `*Total: ${money(total)}*`,
          ...(String(f.get("notes")).trim() ? ["", `Obs.: ${String(f.get("notes")).trim()}`] : []),
        ].join("\n");
        const link = site.whatsapp ? waLink(site.whatsapp, msg) : "";

        if (Customer.user && f.get("saveprof")) Account.saveProfile(Customer.user.uid, { name, whatsapp: phone, address: String(f.get("notes")).trim() }).catch(() => {});
        localStorage.setItem("ds_last_order", String(Date.now()));
        Cart.clear();
        render(root, html`<div class="container"><div class="done">
          <h1>Pedido recebido</h1>
          ${code ? html`<p class="muted">Código <b>#${code}</b></p>` : ""}
          ${pay?.address ? html`<div class="paybox">
            <h2>Pague com ${payment.label}</h2>
            <p style="margin:0 0 6px">Valor do pedido: <b>${money(total)}</b>${pay.kind === "crypto" ? html`<br><small class="muted">O valor em ${pay.symbol || "cripto"} segue a cotação do momento. Confirme o valor exato com a loja no WhatsApp antes de enviar.</small>` : ""}</p>
            ${pay.network ? html`<p style="margin:10px 0 0"><b>Rede:</b> ${pay.network}</p>` : ""}
            <p style="margin:10px 0 0"><b>${ADDRESS_LABEL[pay.kind] || "Dados"}:</b></p>
            <code id="pay-addr">${pay.address}</code>
            <button class="btn btn-sm" type="button" data-copy>Copiar</button>
            ${pay.memo ? html`<p style="margin:12px 0 0"><b>Memo/Tag:</b> <code style="display:inline">${pay.memo}</code></p>` : ""}
            ${pay.qrImage ? html`<img class="qr" src="${img(pay.qrImage, 360)}" alt="QR Code do pagamento">` : ""}
            ${pay.instructions ? html`<p style="margin:12px 0 0">${pay.instructions}</p>` : ""}
            ${pay.kind === "crypto" ? html`<p class="warn">Envie somente pela rede indicada. Valores enviados por outra rede podem ser perdidos. O pedido é confirmado após a conferência do pagamento.</p>` : ""}
          </div>` : ""}
          <p>${link ? "Falta só um passo: envie o pedido pelo WhatsApp para a loja confirmar valores, prazo e pagamento." : "A loja vai entrar em contato com você pelo WhatsApp informado."}</p>
          <div class="row gap" style="justify-content:center;flex-wrap:wrap">
            ${link ? html`<a class="btn btn-gold" href="${link}" target="_blank" rel="noopener">Enviar pelo WhatsApp</a>` : ""}
            ${Customer.user ? html`<a class="btn" href="#/conta">Acompanhar meu pedido</a>` : ""}
            <a class="btn" href="#/">Continuar comprando</a>
          </div></div></div>`);
        root.querySelector("[data-copy]")?.addEventListener("click", async (ev) => {
          try { await navigator.clipboard.writeText(pay.address); ev.target.textContent = "Copiado ✓"; } catch { toast("Não foi possível copiar. Selecione e copie manualmente.", "err"); }
        });
        if (link) window.open(link, "_blank", "noopener");
        scrollTo({ top: 0 });
      });
    },
  };
}
