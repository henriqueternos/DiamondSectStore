import { Categories, Products, Orders, Site } from "../../services/catalog.js";
import { config, isCloudinaryConfigured } from "../../config.js";
import { mode } from "../../core/repo.js";
import { html, money, dateTime } from "../../core/utils.js";

export async function dashboardView() {
  const [cats, prods, orders, site] = await Promise.all([Categories.all(), Products.all(), Orders.all().catch(() => []), Site.get()]);
  const novos = orders.filter((o) => o.status === "novo").length;
  const checks = [
    [mode === "firebase", "Firestore conectado", "Preencha js/config.js com os dados do seu projeto Firebase."],
    [isCloudinaryConfigured(), "Cloudinary conectado", "Preencha cloudName e uploadPreset em js/config.js."],
    [!!site.whatsapp, "WhatsApp da loja definido", "Informe o número em Configurações — os pedidos chegam por lá."],
    [cats.length > 0, "Categorias criadas", "Crie ao menos uma categoria."],
    [prods.some((p) => p.active !== false), "Produtos publicados", "Cadastre o primeiro produto."],
    [(site.heroSlides || []).length > 0, "Destaque da home definido", "Adicione uma imagem ou vídeo em Destaques da home."],
  ];
  const view = html`
    <div class="page-title"><h1>Painel</h1></div>
    <div class="stats">
      <div class="stat"><b>${prods.filter((p) => p.active !== false).length}</b><span>produtos na loja</span></div>
      <div class="stat"><b>${cats.length}</b><span>categorias</span></div>
      <div class="stat"><b>${novos}</b><span>pedidos novos</span></div>
      <div class="stat"><b>${prods.filter((p) => p.stock <= 0).length}</b><span>produtos esgotados</span></div>
    </div>
    <div class="panel"><h2>Para a loja estar pronta</h2>
      <ul class="todo">${checks.map(([ok, t, hint]) => html`<li><span class="dot ${ok ? "" : "pend"}"></span><div><b>${t}</b>${ok ? "" : html`<div class="muted" style="font-size:.88rem">${hint}</div>`}</div></li>`)}</ul></div>
    <div class="panel"><h2>Últimos pedidos</h2>
      ${orders.length ? html`<table class="tbl"><tbody>${orders.slice(0, 5).map((o) => html`<tr><td><b>#${o.id.slice(0, 6).toUpperCase()}</b></td><td>${o.customer?.name}</td><td>${dateTime(o.createdAt)}</td><td class="num">${money(o.total)}</td></tr>`)}</tbody></table>
      <p style="margin:14px 0 0"><a href="#/pedidos" class="link-line">Ver todos</a></p>` : html`<p class="muted" style="margin:0">Ainda não há pedidos.</p>`}</div>`;
  return { title: "Painel", view };
}
