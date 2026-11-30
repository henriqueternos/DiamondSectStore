/* Carrega o SDK do Firebase sob demanda (só quando há configuração). Sem build, direto do CDN oficial. */
import { config } from "../config.js";

const CDN = "https://www.gstatic.com/firebasejs/10.12.2/";
let appP, fsP, authP;

const app = () => (appP ??= (async () => {
  const a = (await import(CDN + "firebase-app.js")).initializeApp(config.firebase);
  // App Check: só aceita requisições vindas do seu site verdadeiro (precisa da chave reCAPTCHA v3 no config.js)
  if (config.appCheckSiteKey) {
    const ac = await import(CDN + "firebase-app-check.js");
    ac.initializeAppCheck(a, { provider: new ac.ReCaptchaV3Provider(config.appCheckSiteKey), isTokenAutoRefreshEnabled: true });
  }
  return a;
})());

export const firestore = () =>
  (fsP ??= Promise.all([app(), import(CDN + "firebase-firestore.js")]).then(([a, fs]) => ({ fs, db: fs.getFirestore(a) })));

export const authKit = () =>
  (authP ??= Promise.all([app(), import(CDN + "firebase-auth.js")]).then(([a, au]) => ({ au, auth: au.getAuth(a) })));
