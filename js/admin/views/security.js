import { config, isCloudinaryConfigured } from "../../config.js";
import { repo, mode } from "../../core/repo.js";
import { html, dateTime } from "../../core/utils.js";

export async function securityView() {
  const logs = (await repo.list("auditLog").catch(() => [])).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 60);
  const https = location.protocol === "https:" || location.hostname === "localhost";
  const csp = !!document.querySelector('meta[http-equiv="Content-Security-Policy"]');

  const auto = [
    [mode === "firebase", "Banco real conectado (Firestore)", "Sem Firebase você está no modo demonstração."],
    [config.adminUids.length > 0, "Só os UIDs autorizados entram no painel", "Preencha adminUids em js/config.js (a tela de acesso negado mostra o seu UID)."],
    [!config.allowPasswordLogin, "Login por senha desativado (só Google)", "Deixe allowPasswordLogin: false para reduzir a superfície de ataque."],
    [!!config.appCheckSiteKey, "App Check (reCAPTCHA) ligado no site", "Crie a chave reCAPTCHA v3 e preencha appCheckSiteKey."],
    [config.idleMinutes > 0 && config.idleMinutes <= 30, `Logout automático após ${config.idleMinutes} min parado`, "Defina idleMinutes entre 1 e 30."],
    [csp, "Política de segurança de conteúdo (CSP) ativa", "A meta CSP está faltando no HTML."],
    [https, "Conexão HTTPS", "Publique em HTTPS (o GitHub Pages já faz isso)."],
    [isCloudinaryConfigured(), "Uploads via Cloudinary (sem chave secreta no site)", "Configure o Cloudinary em js/config.js."],
  ];
  const manual = [
    ["Conta Google do admin com verificação em 2 etapas ou passkey", "É a camada mais forte, porque o painel usa o login do Google. Ative em myaccount.google.com/security."],
    ["Publicar o firestore.rules", "Firebase → Firestore → Regras. Sem isso o banco fica sem a proteção do projeto."],
    ["App Check em modo “Impor” (enforce)", "Firebase → App Check → Firestore → Impor. Só depois de validar que o site funciona."],
    ["Restringir a chave de API por domínio", "Google Cloud → APIs e serviços → Credenciais → sua chave → Restrições de sites (HTTP referrers): seu domínio do GitHub Pages."],
    ["Preset do Cloudinary restrito", "No preset unsigned: limite os formatos (jpg, png, webp, mp4), o tamanho máximo e fixe a pasta."],
    ["GitHub com verificação em 2 etapas", "Quem controla o repositório controla o site. Ative 2FA e proteção da branch main."],
    ["Alertas de gasto", "Google Cloud → Faturamento → Orçamentos e alertas, para ser avisado de uso anormal."],
  ];

  return {
    title: "Segurança",
    view: html`
      <div class="page-title"><h1>Segurança</h1></div>
      <div class="panel"><h2>Camadas verificadas automaticamente</h2>
        <ul class="todo">${auto.map(([ok, t, hint]) => html`<li><span class="dot ${ok ? "" : "pend"}"></span><div><b>${t}</b>${ok ? "" : html`<div class="muted" style="font-size:.88rem">${hint}</div>`}</div></li>`)}</ul></div>
      <div class="panel"><h2>Camadas que só você pode ligar</h2>
        <p class="muted">O site não consegue conferir isto sozinho. Marque mentalmente cada uma.</p>
        <ul class="todo">${manual.map(([t, d]) => html`<li><span class="dot pend"></span><div><b>${t}</b><div class="muted" style="font-size:.88rem">${d}</div></div></li>`)}</ul></div>
      <div class="panel"><h2>Histórico de ações do painel</h2>
        <p class="muted">Cada criação, edição e exclusão fica registrada. O histórico não pode ser alterado nem apagado pelo painel.</p>
        ${logs.length ? html`<div class="table-wrap"><table class="tbl"><thead><tr><th>Quando</th><th>Quem</th><th>Ação</th><th>Onde</th><th>Item</th></tr></thead>
          <tbody>${logs.map((l) => html`<tr><td>${dateTime(l.at)}</td><td>${l.email || l.uid}</td><td>${l.action}</td><td>${l.col}</td><td>${l.summary || l.docId}</td></tr>`)}</tbody></table></div>`
          : html`<p class="muted" style="margin:0">Nada registrado ainda.</p>`}</div>`,
  };
}
