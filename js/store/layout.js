/* Cabeçalho, menu, busca e rodapé da vitrine. */
import { html, render, $, $$, raw, safeHandle } from "../core/utils.js";
import { Cart } from "../core/cart.js";
import { brandMark, waLink } from "./components.js";
import { mode } from "../core/repo.js";
import { Customer } from "./customer.js";

const ICON = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.5-5.4 7-5.4s6.2 1.8 7 5.4"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
};

export function mountLayout({ site, tree }) {
  const top = $("#chrome-top");
  const bottom = $("#chrome-bottom");
  const links = tree.map((c) => html`<a href="#/c/${c.slug}" data-nav="/c/${c.slug}">${c.name}</a>`);

  render(top, html`
    ${site.topbar ? html`<div class="topbar">${site.topbar}</div>` : ""}
    <header class="header">
      <div class="container">
        <button class="icon-btn menu-btn" data-open-menu aria-label="Abrir menu">${raw(ICON.menu)}</button>
        <nav class="nav" aria-label="Principal">${links}<a href="#/sobre" data-nav="/sobre">Sobre</a></nav>
        <a class="brand" href="#/" aria-label="${site.brandName} — início">${brandMark(site)}<span class="brand-name">${site.brandName}</span></a>
        <div class="actions">
          <button class="icon-btn" data-toggle-search aria-label="Buscar">${raw(ICON.search)}</button>
          <a class="icon-btn" href="#/conta" aria-label="Minha conta" data-account>${raw(ICON.user)}<span class="acct-dot" hidden></span></a>
          <a class="icon-btn" href="#/carrinho" aria-label="Sacola">${raw(ICON.bag)}<span class="cart-count" data-cart-count hidden>0</span></a>
        </div>
      </div>
      <div class="search-bar" hidden><div class="container"><form data-search role="search">
        <input class="input" type="search" name="q" placeholder="Buscar terno, corrente, pulseira…" aria-label="Buscar produtos" autocomplete="off">
        <button class="btn btn-gold">Buscar</button></form></div></div>
    </header>
    <div class="drawer" data-drawer>
      <div class="drawer-bg" data-close-menu></div>
      <div class="drawer-panel">
        ${tree.map((c) => html`<a href="#/c/${c.slug}" data-close-menu>${c.name}</a>${c.children.map((s) => html`<a class="sub" href="#/c/${s.slug}" data-close-menu>${s.name}</a>`)}`)}
        <a href="#/sobre" data-close-menu>Sobre</a>
        <a href="#/conta" data-close-menu>Minha conta</a>
        <a href="#/carrinho" data-close-menu>Sacola</a>
      </div>
    </div>`);

  const wa = site.whatsapp ? waLink(site.whatsapp, `Olá! Vim pelo site da ${site.brandName}.`) : "";
  render(bottom, html`
    <div class="footer"><div class="container">
      <div class="footer-grid">
        <div>
          <a class="brand" href="#/">${brandMark(site)}<span class="brand-name">${site.brandName}</span></a>
          <p style="max-width:34ch">${site.tagline}</p>
        </div>
        <div><h4>Comprar</h4><ul>${tree.map((c) => html`<li><a href="#/c/${c.slug}">${c.name}</a></li>`)}<li><a href="#/carrinho">Sacola</a></li></ul></div>
        <div><h4>Atendimento</h4><ul>
          ${wa ? html`<li><a href="${wa}" target="_blank" rel="noopener">WhatsApp</a></li>` : ""}
          ${site.instagram ? html`<li><a href="https://instagram.com/${safeHandle(site.instagram)}" target="_blank" rel="noopener">Instagram</a></li>` : ""}
          ${site.email ? html`<li><a href="mailto:${site.email}">${site.email}</a></li>` : ""}
          <li><a href="#/sobre">Sobre a marca</a></li>
        </ul></div>
      </div>
      <small>© ${new Date().getFullYear()} ${site.brandName}. Todos os direitos reservados.</small>
    </div></div>
    ${mode === "demo" ? html`<div class="demo-flag">Modo demonstração</div>` : ""}`);

  // menu lateral (mobile)
  const drawer = $("[data-drawer]");
  top.addEventListener("click", (e) => {
    if (e.target.closest("[data-open-menu]")) drawer.classList.add("open");
    if (e.target.closest("[data-close-menu]")) drawer.classList.remove("open");
    if (e.target.closest("[data-toggle-search]")) {
      const bar = $(".search-bar", top);
      bar.hidden = !bar.hidden;
      if (!bar.hidden) $("input", bar).focus();
    }
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape") drawer.classList.remove("open"); });
  $("[data-search]", top).addEventListener("submit", (e) => {
    e.preventDefault();
    const q = new FormData(e.target).get("q").trim();
    if (q) { location.hash = `#/busca/${encodeURIComponent(q)}`; $(".search-bar", top).hidden = true; }
  });

  // contador da sacola
  const badge = $("[data-cart-count]", top);
  const sync = () => { const n = Cart.count(); badge.textContent = n; badge.hidden = n === 0; };
  Cart.onChange(sync); sync();
  const dot = $(".acct-dot", top);
  Customer.onChange((u) => { dot.hidden = !u; $("[data-account]", top).setAttribute("aria-label", u ? "Minha conta (conectado)" : "Entrar ou criar conta"); });
}

export function markCurrentNav(path) {
  $$("[data-nav]").forEach((a) => {
    const on = path === a.dataset.nav || (a.dataset.nav !== "/" && path.startsWith(a.dataset.nav + "/"));
    on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  });
}
