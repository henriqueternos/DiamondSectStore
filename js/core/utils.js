/* Utilidades compartilhadas (loja + admin) */

// ---------- HTML seguro ----------
// Tudo que entra num template via ${} é escapado automaticamente.
// Para inserir HTML já pronto (resultado de outro html``) ele é reconhecido sozinho.
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(s);
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
const part = (v) => (v instanceof Raw ? v.s : Array.isArray(v) ? v.map(part).join("") : v == null || v === false ? "" : esc(v));
export function html(strings, ...vals) {
  let out = strings[0];
  vals.forEach((v, i) => { out += part(v) + strings[i + 1]; });
  return new Raw(out);
}
export const render = (el, tpl) => { el.innerHTML = tpl instanceof Raw ? tpl.s : String(tpl); return el; };

// ---------- DOM ----------
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- Formatação ----------
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const money = (n) => brl.format(Number(n) || 0);
export const dateTime = (ms) => (ms ? new Date(ms).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—");
export const digits = (s) => String(s ?? "").replace(/\D/g, "");

export function slugify(s) {
  return String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}
export const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

// ---------- Caminhos de arquivos locais ----------
// Imagens de demonstração são relativas à raiz do site, não importa de qual página (loja/admin) o código roda.
const ROOT = new URL("../../", import.meta.url);
export const siteUrl = (path) => new URL(path, ROOT).href;
export const resolveAsset = (u) => (!u ? "" : /^(https?:|data:|blob:)/.test(u) ? u : siteUrl(u));

// ---------- Cloudinary: URLs otimizadas ----------
const isCld = (u) => /^https?:\/\/res\.cloudinary\.com\//.test(u) && u.includes("/upload/");
/** Gera a URL de entrega com formato/qualidade automáticos e largura máxima. */
export function img(u, w = 800) {
  if (!u) return "";
  if (!isCld(u)) return resolveAsset(u);
  return u.replace("/upload/", `/upload/f_auto,q_auto,c_limit,w_${w}/`);
}
export function srcset(u, widths = [400, 800, 1200]) {
  if (!isCld(u)) return "";
  return widths.map((w) => `${img(u, w)} ${w}w`).join(", ");
}
export function videoUrl(u) {
  if (!u) return "";
  return isCld(u) ? u.replace("/upload/", "/upload/f_auto,q_auto/") : resolveAsset(u);
}
export function videoPoster(u) {
  if (!isCld(u)) return "";
  return u.replace("/upload/", "/upload/f_jpg,q_auto,so_0,w_1400/").replace(/\.\w+$/, ".jpg");
}

/** Renderiza uma mídia {type:'image'|'video', url} como <img> ou <video>. */
export function media(m, { cls = "", w = 1200, eager = false, alt = "" } = {}) {
  if (!m || !m.url || m.type === "none") return raw("");
  if (m.type === "video") {
    return html`<video class="${cls}" src="${videoUrl(m.url)}" poster="${videoPoster(m.url)}" autoplay muted loop playsinline preload="metadata" aria-hidden="true"></video>`;
  }
  const ss = srcset(m.url, [600, 1000, 1600]);
  return html`<img class="${cls}" src="${img(m.url, w)}" ${raw(ss ? `srcset="${esc(ss)}" sizes="100vw"` : "")} alt="${alt}" ${raw(eager ? 'fetchpriority="high"' : 'loading="lazy"')} decoding="async">`;
}

export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Segurança de links ----------
/** Só deixa passar links seguros (#rota, /caminho, https, mailto, tel). Bloqueia javascript: e similares. */
export const safeLink = (u, fallback = "#/") => {
  const v = String(u ?? "").trim();
  return /^(#|\/|https?:\/\/|mailto:|tel:)/i.test(v) ? v : fallback;
};
export const safeHandle = (u) => String(u ?? "").replace(/^@/, "").replace(/[^A-Za-z0-9._]/g, "");
