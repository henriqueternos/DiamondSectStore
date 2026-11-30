import { config } from "../config.js";
import { authKit } from "../core/firebase.js";

export async function watchAuth(cb) { const { au, auth } = await authKit(); au.onAuthStateChanged(auth, cb); }
export async function loginGoogle() { const { au, auth } = await authKit(); await au.signInWithPopup(auth, new au.GoogleAuthProvider()); }
export async function logout() { const { au, auth } = await authKit(); await au.signOut(auth); }

/** FALHA SEGURA: sem UID cadastrado em js/config.js, ninguém entra. */
export const isAllowed = (user) => config.adminUids.includes(user.uid);

/* ----- bloqueio progressivo contra tentativas de senha (camada extra; o Firebase também limita no servidor) ----- */
const LK = "ds_login_lock";
const state = () => { try { return JSON.parse(localStorage.getItem(LK) || "{}"); } catch { return {}; } };
const store = (s) => { try { localStorage.setItem(LK, JSON.stringify(s)); } catch { /* ignora */ } };
export const lockedForMs = () => Math.max(0, (state().until || 0) - Date.now());

export async function loginEmail(email, pass) {
  if (!config.allowPasswordLogin) throw { code: "app/password-disabled" };
  if (lockedForMs() > 0) throw { code: "app/locked" };
  const { au, auth } = await authKit();
  try { await au.signInWithEmailAndPassword(auth, email, pass); store({}); }
  catch (e) {
    const s = state(); s.n = (s.n || 0) + 1;
    if (s.n >= 5) s.until = Date.now() + Math.min(30, 2 ** (s.n - 4)) * 60000;
    store(s); throw e;
  }
}

export function authMessage(e) {
  const c = e?.code || "";
  if (c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request") return "";
  if (c === "app/locked") return `Muitas tentativas. Tente de novo em ${Math.ceil(lockedForMs() / 60000)} min.`;
  if (c === "app/password-disabled") return "Login por senha está desativado. Use o Google.";
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c)) return "E-mail ou senha incorretos.";
  if (c === "auth/unauthorized-domain") return "Este endereço não está autorizado. No Firebase: Authentication → Settings → Authorized domains → adicione o domínio do seu site.";
  if (c === "auth/operation-not-allowed") return "Este método de login está desligado. No Firebase: Authentication → Sign-in method.";
  if (c === "auth/too-many-requests") return "Muitas tentativas. Aguarde alguns minutos.";
  return e?.message || "Não foi possível entrar.";
}
