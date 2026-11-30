/* Painel administrativo Diamond Sect — ponto de entrada. */
// Anti-clickjacking: o painel não abre dentro de iframe de outro site.
if (top !== self) { document.documentElement.hidden = true; try { top.location = self.location; } catch { /* bloqueado */ } }

import { mode, repo, setAudit } from "../core/repo.js";
import { config } from "../config.js";
import { createRouter } from "../core/router.js";
import { html, render, $, $$, raw } from "../core/utils.js";
import { MARK_SVG } from "../store/brand.js";
import { watchAuth, loginGoogle, loginEmail, logout, isAllowed, authMessage } from "./auth.js";
import { dashboardView } from "./views/dashboard.js";
import { categoriesView } from "./views/categories.js";
import { productsView } from "./views/products.js";
import { bannersView } from "./views/banners.js";
import { filmAdminView } from "./views/film.js";
import { ordersView } from "./views/orders.js";
import { settingsView } from "./views/settings.js";
import { paymentsView } from "./views/payments.js";
import { securityView } from "./views/security.js";

const gate = $("#gate");
const shell = $("#shell");
let started = false;

const NAV = [
  ["/", "Painel"], ["/categorias", "Categorias"], ["/produtos", "Produtos"],
  ["/destaques", "Destaques da home"], ["/video-da-marca", "Vídeo da marca"], ["/pedidos", "Pedidos"], ["/pagamentos", "Pagamentos"], ["/configuracoes", "Configurações"], ["/seguranca", "Segurança"],
];

const router = createRouter({
  routes: [
    ["/", dashboardView], ["/categorias", categoriesView], ["/produtos", productsView],
    ["/destaques", bannersView], ["/video-da-marca", filmAdminView], ["/pedidos", ordersView], ["/pagamentos", paymentsView], ["/configuracoes", settingsView], ["/seguranca", securityView],
  ],
  onRender(result, { path }) {
    const out = $("#outlet");
    const wrap = document.createElement("div");
    render(wrap, result ? result.view : html`<div class="panel">Página não encontrada.</div>`);
    out.replaceChildren(wrap);
    document.title = `${result?.title || "Painel"} · Diamond Sect`;
    $$("[data-nav]").forEach((a) => (a.dataset.nav === path ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    $("#side").classList.remove("open");
    result?.mount?.(wrap);
    scrollTo({ top: 0 });
  },
  onError(e) {
    const denied = /permission|insufficient/i.test(e.message);
    render($("#outlet"), html`<div class="alert err"><b>${denied ? "Sem permissão." : "Algo deu errado."}</b>
      ${denied ? " O Firestore recusou a operação. Confira se o seu e-mail está nas regras (firestore.rules) e se você entrou com ele." : ""}<br><small>${e.message}</small></div>`);
  },
});

let idleTimer;
function armIdle() {
  if (mode !== "firebase" || !config.idleMinutes) return;
  const reset = () => { clearTimeout(idleTimer); idleTimer = setTimeout(async () => { await logout(); showGate("Sessão encerrada por inatividade. Entre novamente."); }, config.idleMinutes * 60000); };
  ["pointerdown", "keydown", "scroll", "touchstart"].forEach((ev) => addEventListener(ev, reset, { passive: true }));
  reset();
}

function showShell(user) {
  gate.hidden = true; shell.hidden = false;
  // histórico de ações: tudo que for salvo/excluído no painel é registrado
  setAudit((e) => repo.save("auditLog", null, { ...e, uid: user.uid || "demo", email: user.email || "", at: Date.now() }).catch(() => {}));
  armIdle();
  render(shell, html`
    <div class="admin">
      <aside class="side" id="side">
        <div class="brand-mini"><span style="display:inline-flex">${raw(MARK_SVG)}</span>Diamond Sect</div>
        ${NAV.map(([p, n]) => html`<a class="nav-i" href="#${p}" data-nav="${p}">${n}</a>`)}
        <div class="spacer"></div>
        <a class="nav-i side-link" href="../index.html" target="_blank" rel="noopener">Ver a loja</a>
        ${mode === "firebase" ? html`<div class="who">${user.email}</div><button class="btn btn-sm" data-logout style="margin:0 12px">Sair</button>` : ""}
      </aside>
      <main class="main">
        <button class="btn btn-sm side-toggle" data-toggle aria-label="Abrir menu">☰ Menu</button>
        ${mode === "demo" ? html`<div class="banner-demo"><b>Modo demonstração.</b> O que você alterar aqui fica só neste navegador. Para publicar de verdade, preencha <code>js/config.js</code> com o Firebase e o Cloudinary.</div>` : ""}
        <div id="outlet"></div>
      </main>
    </div>`);
  shell.addEventListener("click", (e) => {
    if (e.target.closest("[data-toggle]")) $("#side").classList.toggle("open");
    if (e.target.closest("[data-logout]")) logout();
  });
  if (!started) { started = true; router.start(); } else router.start();
}

function showGate(message = "", user = null) {
  shell.hidden = true; gate.hidden = false;
  render(gate, html`
    <div class="gate-card">
      <div class="brand-mini"><span style="display:inline-flex">${raw(MARK_SVG)}</span><b style="font-family:var(--f-display);letter-spacing:.16em;text-transform:uppercase;color:var(--tinta)">Diamond Sect</b></div>
      <h1>Painel da loja</h1>
      <p class="muted">${user ? `Você entrou como ${user.email}, mas este e-mail não tem acesso.` : "Entre para gerenciar produtos, categorias e pedidos."}</p>
      ${message ? html`<div class="alert err">${message}</div>` : ""}
      ${user ? html`<div class="alert">Para liberar este acesso, copie o UID abaixo para <code>adminUids</code> em <code>js/config.js</code> e no <code>firestore.rules</code>. Faça isso só se a conta for sua.<br><code style="word-break:break-all;user-select:all">${user.uid}</code></div><button class="btn btn-block" data-out>Sair e usar outra conta</button>` : html`
        <button class="btn btn-primary btn-block" data-google>Entrar com Google</button>
        ${config.allowPasswordLogin ? html`<div class="sep">ou use e-mail e senha</div>
        <form id="login" novalidate>
          <div class="field"><label for="l-mail">E-mail</label><input class="input" id="l-mail" name="email" type="email" autocomplete="username" required></div>
          <div class="field"><label for="l-pass">Senha</label><input class="input" id="l-pass" name="password" type="password" autocomplete="current-password" required></div>
          <button class="btn btn-block" type="submit">Entrar</button>
        </form>` : ""}`}
    </div>`);
  const err = (e) => { const m = authMessage(e); if (m) showGate(m); };
  $("[data-google]", gate)?.addEventListener("click", () => loginGoogle().catch(err));
  $("[data-out]", gate)?.addEventListener("click", () => logout());
  $("#login", gate)?.addEventListener("submit", (e) => { e.preventDefault(); const f = e.target; loginEmail(f.email.value.trim(), f.password.value).catch(err); });
}

(function boot() {
  if (mode === "demo") return showShell({ email: "demonstração" });
  watchAuth((user) => {
    if (!user) return showGate();
    if (!isAllowed(user)) return showGate("Acesso negado.", user);
    showShell(user);
  }).catch((e) => showGate("Não foi possível iniciar o Firebase. Confira js/config.js. " + e.message));
})();
