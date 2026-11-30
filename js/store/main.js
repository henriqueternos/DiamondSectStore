/* Vitrine Diamond Sect — ponto de entrada. */
import { Site, Categories } from "../services/catalog.js";
import { createRouter } from "../core/router.js";
import { html, render, $ } from "../core/utils.js";
import { mountLayout, markCurrentNav } from "./layout.js";
import { initMotion, initScrollEffects, setMotion } from "./motion.js";
import { homeView } from "./views/home.js";
import { categoryView } from "./views/category.js";
import { productView } from "./views/product.js";
import { cartView } from "./views/cart.js";
import { searchView, aboutView, notFoundView } from "./views/pages.js";
import { loginView, accountView } from "./views/account.js";
import { Customer } from "./customer.js";
import { initQuickView } from "./quickview.js";

const outlet = $("#view");
let brand = "Diamond Sect";

const router = createRouter({
  routes: [
    ["/", homeView],
    ["/c/:slug", categoryView],
    ["/p/:slug", productView],
    ["/busca/:q", searchView],
    ["/carrinho", cartView],
    ["/sobre", aboutView],
    ["/entrar", loginView],
    ["/conta", accountView],
    ["/conta/:tab", accountView],
  ],
  onRender(result, { path }) {
    const r = result || notFoundView();
    const wrap = document.createElement("div");   // contêiner novo a cada tela: evita acumular ouvintes de eventos
    render(wrap, r.view);
    outlet.replaceChildren(wrap);
    document.title = r.title && r.title !== brand ? `${r.title} · ${brand}` : brand;
    markCurrentNav(path);
    r.mount?.(wrap);
    initMotion(wrap);
    scrollTo({ top: 0, behavior: "instant" });
    outlet.focus({ preventScroll: true });
  },
  onError(e) {
    render(outlet, html`<div class="container empty"><h2>Não foi possível carregar a loja</h2>
      <p class="muted">${/permission|insufficient/i.test(e.message) ? "O banco de dados recusou a leitura. Confira as regras do Firestore (arquivo firestore.rules)." : "Verifique sua conexão e a configuração em js/config.js."}</p>
      <p class="muted" style="font-size:.85rem">${e.message}</p></div>`);
  },
});

(async () => {
  render(outlet, html`<div class="skeleton"><div class="spinner" role="status" aria-label="Carregando"></div></div>`);
  try {
    const [site, tree] = await Promise.all([Site.get(), Categories.tree()]);
    brand = site.brandName;
    const r = document.documentElement.style;            // cores definidas no painel (Aparência)
    const ok = (c) => /^#[0-9a-f]{6}$/i.test(c || "");
    if (ok(site.theme.accent)) r.setProperty("--ouro", site.theme.accent);
    if (ok(site.theme.accentLight)) r.setProperty("--ouro-2", site.theme.accentLight);
    if (ok(site.theme.dark)) r.setProperty("--noite", site.theme.dark);
    setMotion(site.animations !== false);
    initScrollEffects();
    mountLayout({ site, tree });
    Customer.init();
    initQuickView();
  } catch (e) {
    console.error(e);
    router.start();
    return;
  }
  router.start();
})();
