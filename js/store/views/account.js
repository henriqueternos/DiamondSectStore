import { Customer, authError } from "../customer.js";
import { Account } from "../../services/account.js";
import { Payments, ORDER_STATUS, ADDRESS_LABEL } from "../../services/catalog.js";
import { toast, confirmBox } from "../../core/ui.js";
import { html, render, money, dateTime, img } from "../../core/utils.js";
import { empty } from "../components.js";

const go = (h) => { location.hash = h; };
const nextAfterLogin = () => { const n = sessionStorage.getItem("ds_next"); sessionStorage.removeItem("ds_next"); return n || "#/conta"; };

/* ------------------------------- entrar / criar conta ------------------------------- */
export async function loginView() {
  await Customer.ready;
  if (Customer.user) return { title: "Entrar", view: html`<div class="skeleton"><div class="spinner"></div></div>`, mount: () => go(nextAfterLogin()) };
  const opt = Customer.options;
  let tab = "in";

  const view = html`<div class="container"><div class="auth-card" id="auth"></div></div>`;
  return {
    title: "Entrar", view,
    mount(root) {
      const box = root.querySelector("#auth");
      const social = html`${opt.google ? html`<button class="btn btn-block" data-social="google">Continuar com Google</button>` : ""}
        ${opt.apple ? html`<button class="btn btn-block" data-social="apple" style="margin-top:10px">Continuar com Apple</button>` : ""}
        ${opt.google || opt.apple ? html`<div class="sep"><span>ou com e-mail</span></div>` : ""}`;

      const draw = (msg = "", info = "") => render(box, html`
        <h1>${tab === "up" ? "Criar conta" : tab === "reset" ? "Recuperar senha" : "Entrar"}</h1>
        <p class="muted">${tab === "up" ? "Acompanhe seus pedidos e mantenha a sacola em qualquer aparelho." : tab === "reset" ? "Informe seu e-mail para receber o link de redefinição." : "Acompanhe seus pedidos e continue de onde parou."}</p>
        ${!Customer.real ? html`<div class="alert">Modo demonstração: as contas ficam só neste navegador.</div>` : ""}
        ${msg ? html`<div class="alert err" role="alert">${msg}</div>` : ""}${info ? html`<div class="alert" role="status">${info}</div>` : ""}
        ${tab !== "reset" ? social : ""}
        ${opt.password === false && tab !== "reset" ? "" : html`<form id="auth-form" novalidate>
          ${tab === "up" ? html`<div class="field"><label for="a-name">Nome</label><input class="input" id="a-name" name="name" autocomplete="name" required></div>` : ""}
          <div class="field"><label for="a-mail">E-mail</label><input class="input" id="a-mail" name="email" type="email" autocomplete="email" required></div>
          ${tab !== "reset" ? html`<div class="field"><label for="a-pass">Senha</label><input class="input" id="a-pass" name="password" type="password" autocomplete="${tab === "up" ? "new-password" : "current-password"}" ${tab === "up" ? 'minlength="8"' : ""} required>${tab === "up" ? html`<span class="hint">Mínimo de 8 caracteres.</span>` : ""}</div>` : ""}
          <button class="btn btn-primary btn-block" type="submit">${tab === "up" ? "Criar minha conta" : tab === "reset" ? "Enviar link" : "Entrar"}</button>
        </form>`}
        <p class="auth-links">
          ${tab === "in" ? html`<button class="link-btn" data-tab="reset" style="color:var(--suave)">Esqueci a senha</button> · <button class="link-btn" data-tab="up" style="color:var(--ouro)">Criar conta</button>` : html`<button class="link-btn" data-tab="in" style="color:var(--ouro)">Já tenho conta</button>`}
        </p>
        <p class="auth-links"><a href="#/carrinho">Continuar sem conta</a></p>`);
      draw();

      box.addEventListener("click", async (e) => {
        const t = e.target.closest("button"); if (!t) return;
        if (t.dataset.tab) { tab = t.dataset.tab; draw(); }
        if (t.dataset.social) {
          try { await Customer.social(t.dataset.social); go(nextAfterLogin()); }
          catch (err) { const m = authError(err); if (m) draw(m); }
        }
      });
      box.addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = new FormData(e.target), email = String(f.get("email")).trim().toLowerCase(), pass = String(f.get("password") || "");
        const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
        try {
          if (tab === "reset") { await Customer.reset(email); tab = "in"; return draw("", "Se este e-mail tiver conta, enviamos o link de redefinição. Confira também o spam."); }
          if (tab === "up") { const name = String(f.get("name")).trim(); if (name.length < 2) throw { message: "Informe seu nome." }; await Customer.signUp(email, pass, name); }
          else await Customer.signIn(email, pass);
          go(nextAfterLogin());
        } catch (err) { draw(authError(err)); }
      });
    },
  };
}

/* ------------------------------- minha conta ------------------------------- */
const STEPS = ["novo", "confirmado", "pago", "enviado", "entregue"];

export async function accountView({ params }) {
  await Customer.ready;
  if (!Customer.user) { sessionStorage.setItem("ds_next", "#/conta"); return { title: "Entrar", view: html`<div class="skeleton"><div class="spinner"></div></div>`, mount: () => go("#/entrar") }; }
  const user = Customer.user;
  const tab = params.tab === "dados" ? "dados" : "pedidos";

  const view = html`<div class="container" style="padding-bottom:96px">
    <div class="acct-head"><div><h1>Minha conta</h1><p class="muted" style="margin:0">${user.name || user.email}</p></div><button class="btn btn-sm" data-logout>Sair</button></div>
    <nav class="chips" style="margin:22px 0 28px" aria-label="Minha conta">
      <a class="chip" href="#/conta" aria-current="${tab === "pedidos"}">Meus pedidos</a>
      <a class="chip" href="#/conta/dados" aria-current="${tab === "dados"}">Meus dados</a></nav>
    <div id="panel"></div></div>`;

  return {
    title: "Minha conta", view,
    async mount(root) {
      const panel = root.querySelector("#panel");
      root.querySelector("[data-logout]").addEventListener("click", async () => { await Customer.signOut(); toast("Você saiu da conta."); go("#/"); });
      render(panel, html`<div class="skeleton" style="min-height:30vh"><div class="spinner"></div></div>`);

      if (tab === "pedidos") {
        let orders = [], pays = [];
        try { [orders, pays] = await Promise.all([Account.orders(user.uid), Payments.available().catch(() => [])]); }
        catch (e) { return render(panel, html`<div class="alert err">Não foi possível carregar seus pedidos. ${e.message}</div>`); }
        if (!orders.length) return render(panel, html`<div class="empty"><h2>Você ainda não fez pedidos</h2><p class="muted">Quando fizer, o andamento aparece aqui.</p><a class="btn btn-primary" href="#/">Ver a loja</a></div>`);
        render(panel, html`${orders.map((o) => {
          const cancel = o.status === "cancelado";
          const at = STEPS.indexOf(o.status);
          const pm = pays.find((m) => m.id === o.payment?.id);
          const pending = !cancel && (o.status === "novo" || o.status === "confirmado") && pm;
          return html`<article class="order">
            <header><div><b>Pedido #${o.id.slice(0, 6).toUpperCase()}</b><div class="muted" style="font-size:.88rem">${dateTime(o.createdAt)}</div></div>
              <span class="pill ${cancel ? "off" : o.status === "entregue" ? "on" : "warn"}">${ORDER_STATUS[o.status] || o.status}</span></header>
            ${cancel ? html`<p class="alert err" style="margin:14px 0">Este pedido foi cancelado.</p>` : html`<ol class="track">${STEPS.map((s, i) => html`<li class="${i < at ? "done" : i === at ? "now" : ""}"><span></span>${ORDER_STATUS[s]}</li>`)}</ol>`}
            <ul class="o-items">${(o.items || []).map((i) => html`<li><span>${i.name}${i.size ? ` · tam. ${i.size}` : ""} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></li>`)}</ul>
            <div class="o-total"><span>${o.payment?.label ? `Pagamento: ${o.payment.label}` : ""}</span><b>${money(o.total)}</b></div>
            ${pending ? html`<details class="o-pay"><summary>Ver dados para pagamento</summary>
              <p style="margin:10px 0 4px"><b>${ADDRESS_LABEL[pm.kind] || "Dados"}</b>${pm.network ? ` (${pm.network})` : ""}</p><code>${pm.address}</code>
              ${pm.memo ? html`<p style="margin:8px 0 0">Memo/Tag: <code style="display:inline">${pm.memo}</code></p>` : ""}
              ${pm.qrImage ? html`<img class="qr" src="${img(pm.qrImage, 300)}" alt="QR Code" style="max-width:160px;margin-top:10px">` : ""}
              ${pm.kind === "crypto" ? html`<p class="muted" style="font-size:.85rem;margin-top:10px">Envie só pela rede indicada e confirme o valor em ${pm.symbol || "cripto"} com a loja.</p>` : ""}</details>` : ""}
          </article>`;
        })}`);
        return;
      }

      // ----- meus dados
      const prof = (await Account.getProfile(user.uid).catch(() => null)) || {};
      render(panel, html`<form class="auth-card" style="margin:0" id="prof" novalidate>
        <div class="field"><label>E-mail</label><input class="input" value="${user.email}" disabled></div>
        <div class="field"><label for="p-n">Nome</label><input class="input" id="p-n" name="name" value="${prof.name || user.name || ""}" autocomplete="name"></div>
        <div class="field"><label for="p-w">WhatsApp</label><input class="input" id="p-w" name="whatsapp" type="tel" value="${prof.whatsapp || ""}" autocomplete="tel"></div>
        <div class="field"><label for="p-a">Endereço de entrega</label><textarea class="textarea" id="p-a" name="address" style="min-height:90px" autocomplete="street-address">${prof.address || ""}</textarea></div>
        <button class="btn btn-primary" type="submit">Salvar meus dados</button>
        <hr style="border:0;border-top:1px solid var(--linha);margin:28px 0 18px">
        <p class="muted" style="font-size:.88rem">Você pode excluir sua conta e seus dados pessoais a qualquer momento. Os pedidos já feitos continuam registrados na loja para fins fiscais e de entrega.</p>
        <button class="btn btn-sm" type="button" data-del style="color:var(--erro)">Excluir minha conta</button>
      </form>`);
      panel.querySelector("#prof").addEventListener("submit", async (e) => {
        e.preventDefault();
        try { await Account.saveProfile(user.uid, Object.fromEntries(new FormData(e.target))); toast("Dados salvos."); } catch (err) { toast(err.message, "err"); }
      });
      panel.querySelector("[data-del]").addEventListener("click", async () => {
        if (!(await confirmBox("Excluir sua conta e seus dados pessoais? Esta ação não pode ser desfeita.", { confirmLabel: "Excluir conta", danger: true }))) return;
        try { await Customer.deleteAccount(); toast("Conta excluída."); go("#/"); } catch (err) { toast(authError(err), "err"); }
      });
    },
  };
}
