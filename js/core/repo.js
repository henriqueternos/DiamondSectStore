/**
 * Camada de dados única. Todo o site fala só com `repo`.
 *  - Firebase configurado → Firestore.
 *  - Sem configuração     → modo demonstração (data/seed.json + alterações no localStorage).
 * Trocar de banco no futuro = mexer apenas neste arquivo.
 */
import { isFirebaseConfigured } from "../config.js";
import { firestore } from "./firebase.js";
import { siteUrl } from "./utils.js";

let auditFn = null;
/** O painel registra aqui a função que grava o histórico de ações (auditLog). */
export const setAudit = (fn) => { auditFn = fn; };
const audit = (e, col) => { if (col !== "auditLog") try { auditFn?.(e); } catch { /* nunca quebra o fluxo */ } };

export const mode = isFirebaseConfigured() ? "firebase" : "demo";

const LS = "ds_demo_v2";
const clean = (o) => JSON.parse(JSON.stringify(o));
let demoP;

const demoDb = () => (demoP ??= (async () => {
  try { const s = JSON.parse(localStorage.getItem(LS) || "null"); if (s) return s; } catch { /* ignora */ }
  const res = await fetch(siteUrl("data/seed.json"));
  if (!res.ok) throw new Error("Não foi possível carregar data/seed.json");
  return res.json();
})());

function persist(db) {
  try { localStorage.setItem(LS, JSON.stringify(db)); }
  catch { throw new Error("O navegador ficou sem espaço no modo demonstração. Use links de imagem ou configure o Firebase."); }
}
export function resetDemo() { localStorage.removeItem(LS); demoP = null; }
export async function loadSeed() { return (await fetch(siteUrl("data/seed.json"))).json(); }

export const repo = {
  mode,

  async list(col) {
    if (mode === "demo") { const db = await demoDb(); return Object.entries(db[col] || {}).map(([id, v]) => ({ ...v, id })); }
    const { fs, db } = await firestore();
    const snap = await fs.getDocs(fs.collection(db, col));
    return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  },

  /** Documentos onde campo == valor (usado para "meus pedidos"). */
  async query(col, field, value) {
    if (mode === "demo") { const db = await demoDb(); return Object.entries(db[col] || {}).filter(([, v]) => v[field] === value).map(([id, v]) => ({ ...v, id })); }
    const { fs, db } = await firestore();
    const snap = await fs.getDocs(fs.query(fs.collection(db, col), fs.where(field, "==", value)));
    return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  },

  async get(col, id) {
    if (mode === "demo") { const db = await demoDb(); const v = (db[col] || {})[id]; return v ? { ...v, id } : null; }
    const { fs, db } = await firestore();
    const snap = await fs.getDoc(fs.doc(db, col, id));
    return snap.exists() ? { ...snap.data(), id: snap.id } : null;
  },

  /** Salva (substitui) um documento. Sem id → cria um novo e devolve o id. */
  async save(col, id, data) {
    const body = clean(data); delete body.id;
    if (mode === "demo") {
      const db = await demoDb();
      id ||= "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      (db[col] ||= {})[id] = body;
      persist(db);
      audit({ action: "salvar", col, docId: id, summary: body.name || body.brandName || "" }, col);
      return id;
    }
    const { fs, db } = await firestore();
    if (id) { await fs.setDoc(fs.doc(db, col, id), body); audit({ action: "salvar", col, docId: id, summary: body.name || body.brandName || "" }, col); return id; }
    const nid = (await fs.addDoc(fs.collection(db, col), body)).id;
    audit({ action: "salvar", col, docId: nid, summary: body.name || "" }, col);
    return nid;
  },

  async remove(col, id) {
    if (mode === "demo") { const db = await demoDb(); delete (db[col] || {})[id]; persist(db); audit({ action: "excluir", col, docId: id, summary: "" }, col); return; }
    const { fs, db } = await firestore();
    await fs.deleteDoc(fs.doc(db, col, id));
    audit({ action: "excluir", col, docId: id, summary: "" }, col);
  },

  /** Grava vários documentos de uma vez (usado para importar os dados de exemplo). */
  async saveMany(col, map) {
    if (mode === "demo") { const db = await demoDb(); db[col] = { ...(db[col] || {}), ...clean(map) }; persist(db); return; }
    const { fs, db } = await firestore();
    const batch = fs.writeBatch(db);
    Object.entries(map).forEach(([id, v]) => batch.set(fs.doc(db, col, id), clean(v)));
    await batch.commit();
  },
};
