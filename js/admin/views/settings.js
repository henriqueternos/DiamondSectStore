import { Site, clearCache, THEME_DEFAULTS } from "../../services/catalog.js";
import { config, isCloudinaryConfigured } from "../../config.js";
import { repo, mode, resetDemo, loadSeed } from "../../core/repo.js";
import { confirmBox, toast } from "../../core/ui.js";
import { html } from "../../core/utils.js";
import { mediaField, val, checked } from "../forms.js";

export async function settingsView() {
  const site = await Site.get();
  const logo = mediaField({ value: { type: "image", url: site.logoUrl }, shape: "square" });

  const view = html`
    <div class="page-title"><h1>Configurações</h1></div>
    <form class="panel" id="site-form" novalidate>
      <h2>Dados da loja</h2>
      <div class="form-cols"><div>
        <div class="field"><label for="s-brand">Nome da marca</label><input class="input" id="s-brand" name="brandName" value="${site.brandName}"></div>
        <div class="field"><label for="s-tag">Frase da marca</label><input class="input" id="s-tag" name="tagline" value="${site.tagline}"></div>
        <div class="field"><label for="s-top">Faixa no topo do site</label><input class="input" id="s-top" name="topbar" value="${site.topbar}"><span class="hint">Deixe vazio para esconder.</span></div>
        <div class="field"><label for="s-wa">WhatsApp da loja</label><input class="input" id="s-wa" name="whatsapp" value="${site.whatsapp}" placeholder="(77) 99999-9999"><span class="hint">É para este número que os pedidos são enviados.</span></div>
        <div class="grid-2">
          <div class="field"><label for="s-ig">Instagram</label><input class="input" id="s-ig" name="instagram" value="${site.instagram}" placeholder="@diamondsect"></div>
          <div class="field"><label for="s-mail">E-mail</label><input class="input" id="s-mail" name="email" type="email" value="${site.email}"></div>
        </div>
      </div><div>
        <div class="field"><span class="lbl">Logo</span><div data-slot="logo"></div><span class="hint">Use PNG com fundo transparente, em dourado ou branco. Sem logo, aparece o símbolo padrão.</span></div>
        <div class="field"><label for="s-at">Título da página “Sobre”</label><input class="input" id="s-at" name="aboutTitle" value="${site.aboutTitle}"></div>
        <div class="field"><label for="s-ax">Texto da página “Sobre”</label><textarea class="textarea" id="s-ax" name="aboutText" style="min-height:150px">${site.aboutText}</textarea></div>
      </div></div>
      <h2 style="margin-top:8px">Aparência e seções da home</h2>
      <div class="form-cols"><div>
        <div class="row gap wrap" style="margin-bottom:16px">
          <div class="field" style="margin:0"><label for="t-a">Cor de destaque</label><input id="t-a" name="accent" type="color" value="${site.theme.accent}" style="width:70px;height:44px;border:1px solid var(--linha);background:none"></div>
          <div class="field" style="margin:0"><label for="t-b">Destaque claro</label><input id="t-b" name="accentLight" type="color" value="${site.theme.accentLight}" style="width:70px;height:44px;border:1px solid var(--linha);background:none"></div>
          <div class="field" style="margin:0"><label for="t-c">Cor escura</label><input id="t-c" name="dark" type="color" value="${site.theme.dark}" style="width:70px;height:44px;border:1px solid var(--linha);background:none"></div>
          <button type="button" class="link-btn" data-theme-reset style="align-self:end;margin-bottom:12px">Voltar às cores originais</button>
        </div>
        <label class="check" style="margin-bottom:10px"><input type="checkbox" name="animations" ${site.animations !== false ? "checked" : ""}> Animações de rolagem no site</label>
        <label class="check" style="margin-bottom:10px"><input type="checkbox" name="sec_collections" ${site.sections.collections ? "checked" : ""}> Mostrar “Escolha por onde começar” (cartões das categorias)</label>
        <label class="check" style="margin-bottom:10px"><input type="checkbox" name="sec_featured" ${site.sections.featured ? "checked" : ""}> Mostrar “Em destaque” (produtos)</label>
        <label class="check" style="margin-bottom:16px"><input type="checkbox" name="sec_seal" ${site.sections.seal ? "checked" : ""}> Mostrar a seção do selo 925</label>
      </div><div>
        <div class="field"><label for="x-t">Título do selo 925</label><input class="input" id="x-t" name="sealTitle" value="${site.sealTitle}"></div>
        <div class="field"><label for="x-x">Texto do selo 925</label><textarea class="textarea" id="x-x" name="sealText">${site.sealText}</textarea></div>
        <div class="field"><label for="x-d">Dicas de cuidado (uma por linha)</label><textarea class="textarea" id="x-d" name="sealTips" style="min-height:90px">${(site.sealTips || []).join("\n")}</textarea></div>
      </div></div>
      <div class="row"><button class="btn btn-primary" type="submit">Salvar configurações</button></div>
    </form>

    <div class="panel">
      <h2>Conexões</h2>
      <dl class="kv">
        <dt>Banco de dados</dt><dd>${mode === "firebase" ? html`<span class="pill on">Firestore conectado</span> projeto <b>${config.firebase.projectId}</b>` : html`<span class="pill warn">Modo demonstração</span> dados salvos só neste navegador`}</dd>
        <dt>Imagens e vídeos</dt><dd>${isCloudinaryConfigured() ? html`<span class="pill on">Cloudinary conectado</span> conta <b>${config.cloudinary.cloudName}</b>` : html`<span class="pill warn">Cloudinary não configurado</span> envio de vídeo indisponível`}</dd>
      </dl>
      ${mode === "firebase" ? html`<p class="muted">Primeira vez no Firestore? Importe as categorias e produtos de exemplo para ver a loja funcionando e depois edite à vontade.</p><button class="btn" data-import>Importar dados de exemplo</button>`
        : html`<p class="muted">Quer voltar ao estado inicial da demonstração?</p><button class="btn" data-reset>Restaurar demonstração</button>`}
    </div>`;

  return {
    title: "Configurações", view,
    mount(root) {
      root.querySelector('[data-slot="logo"]').replaceWith(logo.el);
      root.querySelector("#site-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = e.target;
        try {
          await Site.save({
            ...(await Site.get()),
            brandName: val(f, "brandName").trim() || "Diamond Sect", tagline: val(f, "tagline").trim(), topbar: val(f, "topbar").trim(),
            whatsapp: val(f, "whatsapp").trim(), instagram: val(f, "instagram").trim(), email: val(f, "email").trim(),
            aboutTitle: val(f, "aboutTitle").trim(), aboutText: val(f, "aboutText").trim(), logoUrl: logo.get().url,
            theme: { accent: val(f, "accent"), accentLight: val(f, "accentLight"), dark: val(f, "dark") },
            animations: checked(f, "animations"),
            sections: { collections: checked(f, "sec_collections"), featured: checked(f, "sec_featured"), seal: checked(f, "sec_seal") },
            sealTitle: val(f, "sealTitle").trim(), sealText: val(f, "sealText").trim(),
            sealTips: val(f, "sealTips").split("\n").map((t) => t.trim()).filter(Boolean),
          });
          toast("Configurações salvas.");
        } catch (err) { toast(err.message, "err"); }
      });
      root.querySelector("[data-theme-reset]").addEventListener("click", () => {
        const f = root.querySelector("#site-form");
        f.elements.accent.value = THEME_DEFAULTS.accent; f.elements.accentLight.value = THEME_DEFAULTS.accentLight; f.elements.dark.value = THEME_DEFAULTS.dark;
      });
      root.querySelector("[data-reset]")?.addEventListener("click", async () => {
        if (await confirmBox("Apagar tudo o que você alterou na demonstração e voltar ao conteúdo de exemplo?", { confirmLabel: "Restaurar", danger: true })) { resetDemo(); clearCache(); toast("Demonstração restaurada."); setTimeout(() => location.reload(), 600); }
      });
      root.querySelector("[data-import]")?.addEventListener("click", async () => {
        if (!(await confirmBox("Isto cria (ou sobrescreve) as categorias e produtos de exemplo no seu Firestore. Continuar?", { confirmLabel: "Importar" }))) return;
        try {
          const seed = await loadSeed();
          await repo.saveMany("categories", seed.categories);
          await repo.saveMany("products", seed.products);
          await repo.saveMany("settings", seed.settings);
          await repo.saveMany("paymentMethods", seed.paymentMethods || {});
          clearCache(); toast("Dados de exemplo importados."); setTimeout(() => location.reload(), 700);
        } catch (err) { toast(err.message, "err"); }
      });
    },
  };
}
