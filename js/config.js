/**
 * Diamond Sect — configuração central.
 * É o ÚNICO arquivo que você precisa editar para ligar o site ao Firebase e ao Cloudinary.
 * Enquanto estiver vazio, o site roda em MODO DEMONSTRAÇÃO (dados de exemplo, alterações salvas só no seu navegador).
 */
export const config = {
  // Firebase Console → Configurações do projeto → Seus apps → Web → "firebaseConfig"
  firebase: {
    apiKey: "AIzaSyBv_QohZWweNTAbcwFmHlOXgqyIXYmivsA",
    authDomain: "diamondsectstore-854a4.firebaseapp.com",
    projectId: "diamondsectstore-854a4",
    storageBucket: "diamondsectstore-854a4.firebasestorage.app",
    messagingSenderId: "496240844084",
    appId: "1:496240844084:web:59a8a397148a2c59201961",
  },

  // Cloudinary → Settings → Upload → Upload presets → criar um preset "Unsigned"
  cloudinary: {
    cloudName: "wpzvy7tf",
    uploadPreset: "diamondsect",
    folder: "diamondsect", // pasta onde as imagens/vídeos serão guardados
  },

  // SEGURANÇA DO PAINEL
  // UID(s) autorizados a administrar. Você descobre o seu UID entrando no /admin uma vez:
  // a tela de "acesso negado" mostra o UID. Use o MESMO UID no firestore.rules.
  // Enquanto estiver vazio, NINGUÉM entra no painel (falha segura).
  adminUids: ["hIJ279Of7WPlyir88U4ITpPpMxq1"],

  // Firebase App Check (reCAPTCHA v3): barra robôs e sites falsos de usarem o seu banco. Opcional, recomendado.
  appCheckSiteKey: "",

  // Desloga o painel após X minutos sem atividade.
  idleMinutes: 15,

  // ÁREA DO CLIENTE (login opcional na loja). Ligue só o que você ativou no Firebase → Authentication → Sign-in method.
  // Apple exige conta Apple Developer (paga) e configuração extra: deixe false até lá.
  customerLogin: { password: true, google: true, apple: false },

  // PAINEL ADMIN: false = só login com Google (recomendado: herda a verificação em 2 etapas da sua conta Google).
  allowPasswordLogin: false,
};

export const isFirebaseConfigured = () => !!(config.firebase.apiKey && config.firebase.projectId);
export const isCloudinaryConfigured = () => !!(config.cloudinary.cloudName && config.cloudinary.uploadPreset);
