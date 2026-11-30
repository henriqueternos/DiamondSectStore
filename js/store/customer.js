/**
 * Login do cliente (opcional). Dois "motores":
 *  - Firebase Authentication (quando o Firebase está configurado)
 *  - modo demonstração (contas só neste navegador, para você testar o fluxo)
 * A sacola é sincronizada com a conta ao entrar e a cada alteração.
 */
import { config, isFirebaseConfigured } from "../config.js";
import { authKit } from "../core/firebase.js";
import { Cart } from "../core/cart.js";
import { Account } from "../services/account.js";

const real = isFirebaseConfigured();
const DEMO_USERS = "ds_demo_customers", DEMO_SESSION = "ds_demo_customer";
const listeners = new Set();
let user = null, loggingOut = false, syncing = false, pushTimer;
let resolveReady;
const ready = new Promise((r) => { resolveReady = r; });
const emit = () => listeners.forEach((f) => f(user));
const toUser = (u) => (u ? { uid: u.uid, email: u.email || "", name: u.displayName || "" } : null);
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");

function mergeCarts(a, b) {
  const m = new Map();
  [...a, ...b].forEach((i) => { const k = `${i.id}|${i.size || ""}`; m.set(k, { ...i, qty: Math.max(m.get(k)?.qty || 0, i.qty) }); });
  return [...m.values()];
}
async function syncOnLogin() {
  try {
    const remote = await Account.getCart(user.uid);
    const merged = mergeCarts(Cart.items(), remote?.items || []);
    syncing = true; Cart.replace(merged); syncing = false;
    await Account.saveCart(user.uid, merged);
  } catch { syncing = false; }
}
Cart.onChange(() => {
  if (!user || syncing || loggingOut) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => Account.saveCart(user.uid, Cart.items()).catch(() => {}), 800);
});

export function authError(e) {
  const c = e?.code || "";
  if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request") return "";
  if (c === "auth/email-already-in-use") return "Já existe uma conta com este e-mail. Entre ou use “Esqueci a senha”.";
  if (c === "auth/weak-password") return "Senha fraca. Use pelo menos 8 caracteres.";
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c)) return "E-mail ou senha incorretos.";
  if (c === "auth/account-exists-with-different-credential") return "Este e-mail já está cadastrado com outro método de login. Entre pelo método original.";
  if (c === "auth/too-many-requests") return "Muitas tentativas. Aguarde alguns minutos.";
  if (c === "auth/operation-not-allowed") return "Este método de login ainda não foi ativado pela loja.";
  if (c === "auth/unauthorized-domain") return "Este endereço não está autorizado no Firebase (Authentication → Settings → Authorized domains).";
  if (c === "auth/requires-recent-login") return "Por segurança, saia, entre de novo e repita a ação.";
  return e?.message || "Não foi possível concluir. Tente novamente.";
}

export const Customer = {
  real,
  get user() { return user; },
  ready,
  options: config.customerLogin || {},
  onChange: (fn) => { listeners.add(fn); },

  async init() {
    if (!real) { user = read(DEMO_SESSION, null); if (user) await syncOnLogin(); resolveReady(); emit(); return; }
    try {
      const { au, auth } = await authKit();
      au.onAuthStateChanged(auth, async (u) => {
        if (loggingOut) return;
        user = toUser(u);
        if (user) await syncOnLogin();
        emit(); resolveReady();
      });
    } catch (e) { console.error(e); resolveReady(); }
  },

  async signUp(email, pass, name) {
    if (pass.length < 8) throw { code: "auth/weak-password" };
    if (!real) {
      const users = read(DEMO_USERS, {});
      if (users[email]) throw { code: "auth/email-already-in-use" };
      const uid = "demo-" + (await sha(email)).slice(0, 12);
      users[email] = { uid, name, h: await sha(pass) };
      localStorage.setItem(DEMO_USERS, JSON.stringify(users));
      user = { uid, email, name }; localStorage.setItem(DEMO_SESSION, JSON.stringify(user));
      await Account.saveProfile(uid, { name, whatsapp: "", address: "" }); await syncOnLogin(); emit(); return;
    }
    const { au, auth } = await authKit();
    const cred = await au.createUserWithEmailAndPassword(auth, email, pass);
    try { await au.updateProfile(cred.user, { displayName: name }); } catch { /* ignora */ }
    try { await Account.saveProfile(cred.user.uid, { name, whatsapp: "", address: "" }); } catch { /* ignora */ }
    try { await au.sendEmailVerification(cred.user); } catch { /* ignora */ }
  },

  async signIn(email, pass) {
    if (!real) {
      const u = read(DEMO_USERS, {})[email];
      if (!u || u.h !== (await sha(pass))) throw { code: "auth/invalid-credential" };
      user = { uid: u.uid, email, name: u.name }; localStorage.setItem(DEMO_SESSION, JSON.stringify(user));
      await syncOnLogin(); emit(); return;
    }
    const { au, auth } = await authKit();
    await au.signInWithEmailAndPassword(auth, email, pass);
  },

  async social(kind) {
    if (!real) throw { message: "Login com Google/Apple funciona depois que o Firebase estiver configurado." };
    const { au, auth } = await authKit();
    const provider = kind === "apple" ? new au.OAuthProvider("apple.com") : new au.GoogleAuthProvider();
    if (kind === "apple") { provider.addScope("email"); provider.addScope("name"); }
    await au.signInWithPopup(auth, provider);
  },

  async reset(email) {
    if (!real) return;
    const { au, auth } = await authKit();
    try { await au.sendPasswordResetEmail(auth, email); } catch (e) { if (e?.code !== "auth/user-not-found") throw e; }
  },

  async signOut() {
    loggingOut = true; clearTimeout(pushTimer);
    try {
      if (real) { const { au, auth } = await authKit(); await au.signOut(auth); } else localStorage.removeItem(DEMO_SESSION);
    } finally {
      user = null; Cart.clear(); loggingOut = false; emit();   // limpa a sacola do aparelho (privacidade em computador compartilhado)
    }
  },

  async deleteAccount() {
    const uid = user.uid;
    if (!real) {
      const users = read(DEMO_USERS, {}); delete users[user.email]; localStorage.setItem(DEMO_USERS, JSON.stringify(users));
      await Account.wipe(uid); return this.signOut();
    }
    const { au, auth } = await authKit();
    await Account.wipe(uid);                      // apaga perfil e sacola enquanto ainda há login
    await au.deleteUser(auth.currentUser);        // exige login recente; se falhar, o cliente entra de novo e repete
    loggingOut = true; user = null; Cart.clear(); loggingOut = false; emit();
  },
};
