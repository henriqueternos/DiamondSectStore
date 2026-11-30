/* Sacola de compras (guardada no navegador do cliente). */
const KEY = "ds_cart_v1";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
let items = read();
const listeners = new Set();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* ignora */ } listeners.forEach((f) => f()); };
const keyOf = (id, size) => `${id}|${size || ""}`;

export const Cart = {
  items: () => items,
  count: () => items.reduce((n, i) => n + i.qty, 0),
  add({ id, size = "", qty = 1 }) {
    const k = keyOf(id, size);
    const found = items.find((i) => keyOf(i.id, i.size) === k);
    if (found) found.qty += qty; else items.push({ id, size, qty });
    save();
  },
  setQty(id, size, qty) {
    const it = items.find((i) => keyOf(i.id, i.size) === keyOf(id, size));
    if (!it) return;
    if (qty <= 0) items = items.filter((i) => i !== it); else it.qty = Math.min(qty, 99);
    save();
  },
  remove(id, size) { items = items.filter((i) => keyOf(i.id, i.size) !== keyOf(id, size)); save(); },
  clear() { items = []; save(); },
  replace(list) { items = list.map((i) => ({ id: i.id, size: i.size || "", qty: Math.min(99, Math.max(1, +i.qty || 1)) })); save(); },
  onChange(fn) { listeners.add(fn); },
};
