/* Dados da conta do cliente: perfil, sacola salva e pedidos. Tudo ligado ao uid do cliente. */
import { repo } from "../core/repo.js";

export const Account = {
  async orders(uid) { return (await repo.query("orders", "uid", uid)).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); },
  getProfile: (uid) => repo.get("customers", uid),
  saveProfile: (uid, d) => repo.save("customers", uid, {
    name: String(d.name || "").trim().slice(0, 120), whatsapp: String(d.whatsapp || "").trim().slice(0, 30),
    address: String(d.address || "").trim().slice(0, 400), updatedAt: Date.now(),
  }),
  getCart: (uid) => repo.get("carts", uid),
  saveCart: (uid, items) => repo.save("carts", uid, {
    items: items.slice(0, 50).map((i) => ({ id: String(i.id), size: String(i.size || ""), qty: Number(i.qty) || 1 })), updatedAt: Date.now(),
  }),
  async wipe(uid) { await repo.remove("customers", uid).catch(() => {}); await repo.remove("carts", uid).catch(() => {}); },
};
