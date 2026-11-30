/**
 * Regras de negócio sobre os dados: categorias, produtos, configurações do site e pedidos.
 * As telas só usam estes serviços — nunca falam direto com o banco.
 */
import { repo } from "../core/repo.js";
import { slugify } from "../core/utils.js";

const memo = new Map();
const cached = (k, fn) => {
  if (!memo.has(k)) memo.set(k, fn().catch((e) => { memo.delete(k); throw e; }));
  return memo.get(k);
};
const bust = (...keys) => keys.forEach((k) => memo.delete(k));
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const byOrder = (a, b) => num(a.order, 999) - num(b.order, 999) || String(a.name).localeCompare(String(b.name), "pt-BR");
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

async function uniqueId(col, base) {
  const ids = new Set((await repo.list(col)).map((d) => d.id));
  let id = base || "item", n = 2;
  while (ids.has(id)) id = `${base}-${n++}`;
  return id;
}

/* ------------------------------ Categorias ------------------------------ */
export const Categories = {
  all: () => cached("cats", async () => (await repo.list("categories")).sort(byOrder)),
  async active() { return (await this.all()).filter((c) => c.active !== false); },
  async bySlug(slug) { return (await this.all()).find((c) => c.slug === slug) || null; },
  /** Categorias de topo, cada uma com `children`. */
  async tree({ onlyActive = true } = {}) {
    const all = onlyActive ? await this.active() : await this.all();
    return all.filter((c) => !c.parentId).map((c) => ({ ...c, children: all.filter((x) => x.parentId === c.id) }));
  },
  /** ids da categoria + subcategorias (para listar tudo de "Joias" incluindo "Correntes"). */
  async withDescendants(cat) {
    const all = await this.all();
    return [cat.id, ...all.filter((c) => c.parentId === cat.id).map((c) => c.id)];
  },
  async save(data, id) {
    const doc = {
      name: data.name.trim(), slug: id ? data.slug : slugify(data.slug || data.name),
      parentId: data.parentId || null, description: data.description?.trim() || "",
      order: num(data.order, 99), active: data.active !== false, showOnHome: !!data.showOnHome,
      cardImage: data.cardImage || "", hero: data.hero || { type: "none" },
    };
    if (!doc.name) throw new Error("Dê um nome para a categoria.");
    const finalId = id || (await uniqueId("categories", doc.slug));
    if (!id) doc.slug = finalId;
    await repo.save("categories", finalId, doc);
    bust("cats");
    return finalId;
  },
  async remove(id) {
    const [prods, cats] = await Promise.all([Products.all(), this.all()]);
    if (prods.some((p) => p.categoryId === id)) throw new Error("Esta categoria ainda tem produtos. Mova ou exclua os produtos antes.");
    if (cats.some((c) => c.parentId === id)) throw new Error("Esta categoria tem subcategorias. Exclua ou mova as subcategorias antes.");
    await repo.remove("categories", id);
    bust("cats");
  },
};

/* ------------------------------ Produtos ------------------------------ */
export const Products = {
  all: () => cached("prods", async () =>
    (await repo.list("products")).sort((a, b) => num(a.order, 999) - num(b.order, 999) || num(b.createdAt) - num(a.createdAt))),
  async active() { return (await this.all()).filter((p) => p.active !== false); },
  async bySlug(slug) { return (await this.all()).find((p) => p.slug === slug && p.active !== false) || null; },
  async byCategory(cat) {
    const ids = await Categories.withDescendants(cat);
    return (await this.active()).filter((p) => ids.includes(p.categoryId));
  },
  async featured(limit = 8) {
    const a = await this.active();
    const f = a.filter((p) => p.featured);
    return (f.length ? f : a).slice(0, limit);
  },
  async related(p, limit = 4) {
    return (await this.active()).filter((x) => x.id !== p.id && x.categoryId === p.categoryId).slice(0, limit);
  },
  async search(q) {
    const t = norm(q).split(/\s+/).filter(Boolean);
    if (!t.length) return [];
    const cats = new Map((await Categories.all()).map((c) => [c.id, c.name]));
    return (await this.active()).filter((p) => {
      const hay = norm(`${p.name} ${p.short} ${p.description} ${cats.get(p.categoryId) || ""}`);
      return t.every((w) => hay.includes(w));
    });
  },
  async save(data, id) {
    const price = num(data.price);
    if (!data.name?.trim()) throw new Error("Dê um nome para o produto.");
    if (!data.categoryId) throw new Error("Escolha a categoria do produto.");
    if (price <= 0) throw new Error("Informe um preço maior que zero.");
    const slug = id ? data.slug : slugify(data.name);
    const doc = {
      name: data.name.trim(), slug, categoryId: data.categoryId, price,
      oldPrice: num(data.oldPrice), stock: Math.max(0, Math.round(num(data.stock))),
      short: data.short?.trim() || "", description: data.description?.trim() || "",
      images: (data.images || []).filter(Boolean), videos: (data.videos || []).filter(Boolean).slice(0, 6), sizes: data.sizes || [],
      specs: (data.specs || []).filter((s) => s.k?.trim() && s.v?.trim()),
      badge: data.badge?.trim() || "", featured: !!data.featured, active: data.active !== false,
      order: num(data.order, 999), createdAt: data.createdAt || Date.now(), updatedAt: Date.now(),
    };
    const finalId = id || (await uniqueId("products", slug));
    if (!id) doc.slug = finalId;
    await repo.save("products", finalId, doc);
    bust("prods");
    return finalId;
  },
  async remove(id) { await repo.remove("products", id); bust("prods"); },
};

/* ------------------------------ Configurações do site ------------------------------ */
export const THEME_DEFAULTS = { accent: "#b8944a", accentLight: "#d6b873", dark: "#181b22" };
const SITE_DEFAULTS = {
  brandName: "Diamond Sect", tagline: "Ternos e joias em prata 925", topbar: "", whatsapp: "", instagram: "", email: "",
  logoUrl: "", aboutTitle: "Sobre a Diamond Sect", aboutText: "", heroSlides: [],
  theme: { ...THEME_DEFAULTS },
  animations: true,
  brandFilm: { enabled: false, url: "", poster: "", kicker: "Conheça a marca", title: "", text: "", ctaLabel: "Assistir ao filme", placement: "top", autoplay: true },
  sections: { collections: true, featured: true, seal: true },
  sealTitle: "Prata 925, de verdade",
  sealText: "O número 925 é o carimbo da prata de lei: a cada mil partes da peça, 925 são de prata pura. O restante é uma liga, geralmente de cobre, que dá a resistência necessária para o uso diário sem perder o brilho.",
  sealTips: ["Guarde a peça seca e longe de produtos químicos.", "Passe o perfume antes de colocar a joia.", "Limpe com uma flanela macia sempre que quiser devolver o brilho."],
};
export const Site = {
  get: () => cached("site", async () => {
    const d = (await repo.get("settings", "site")) || {};
    return { ...SITE_DEFAULTS, ...d, theme: { ...THEME_DEFAULTS, ...(d.theme || {}) }, brandFilm: { ...SITE_DEFAULTS.brandFilm, ...(d.brandFilm || {}) }, sections: { ...SITE_DEFAULTS.sections, ...(d.sections || {}) } };
  }),
  async save(data) { await repo.save("settings", "site", data); bust("site"); },
};

/* ------------------------------ Formas de pagamento ------------------------------ */
export const PAY_KINDS = { crypto: "Criptomoeda", pix: "Pix", outro: "Outro" };
export const ADDRESS_LABEL = { crypto: "Endereço da carteira", pix: "Chave Pix", outro: "Dados para pagamento" };
const ADDR_RX = /^[A-Za-z0-9:._@\-+]{10,200}$/;
export const Payments = {
  all: () => cached("pays", async () => (await repo.list("paymentMethods")).sort(byOrder)),
  /** Só o que o cliente pode usar: ativo E com o endereço preenchido. */
  async available() { return (await this.all()).filter((m) => m.active === true && m.address); },
  async save(data, id) {
    const kind = PAY_KINDS[data.kind] ? data.kind : "crypto";
    const doc = {
      name: String(data.name || "").trim(), kind, symbol: String(data.symbol || "").trim().toUpperCase(),
      network: String(data.network || "").trim(), address: String(data.address || "").replace(/\s+/g, ""),
      memo: String(data.memo || "").trim(), instructions: String(data.instructions || "").trim(),
      qrImage: data.qrImage || "", active: !!data.active, order: num(data.order, 99),
      discountPercent: Math.min(50, Math.max(0, num(data.discountPercent))),
    };
    if (!doc.name) throw new Error("Dê um nome para a forma de pagamento.");
    if (doc.active && !doc.address) throw new Error("Para deixar ativa, preencha o endereço/chave. Sem ele, mantenha desativada.");
    if (doc.address && !ADDR_RX.test(doc.address)) throw new Error("O endereço parece inválido (use só letras, números e : . _ - @ +, sem espaços). Copie e cole direto da sua carteira.");
    const finalId = id || (await uniqueId("paymentMethods", slugify(`${doc.name}-${doc.network}`)));
    await repo.save("paymentMethods", finalId, doc);
    bust("pays");
    return finalId;
  },
  async remove(id) { await repo.remove("paymentMethods", id); bust("pays"); },
};

/* ------------------------------ Pedidos ------------------------------ */
export const ORDER_STATUS = {
  novo: "Novo", confirmado: "Confirmado", pago: "Pago", enviado: "Enviado", entregue: "Entregue", cancelado: "Cancelado",
};
export const Orders = {
  async create({ customer, items, total, payment, uid }) {
    const doc = { customer, items, total, status: "novo", createdAt: Date.now(), ...(payment ? { payment } : {}), ...(uid ? { uid } : {}) };
    const id = await repo.save("orders", null, doc);
    return { id, ...doc };
  },
  async all() { return (await repo.list("orders")).sort((a, b) => num(b.createdAt) - num(a.createdAt)); },
  async setStatus(order, status) { const { id, ...rest } = order; await repo.save("orders", id, { ...rest, status }); },
  async remove(id) { await repo.remove("orders", id); },
};

export const clearCache = () => memo.clear();
