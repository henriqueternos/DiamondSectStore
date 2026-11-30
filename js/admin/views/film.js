import { Site } from "../../services/catalog.js";
import { toast } from "../../core/ui.js";
import { html } from "../../core/utils.js";
import { mediaField, val, checked } from "../forms.js";

const DEFAULTS = { enabled: false, url: "", poster: "", kicker: "Conheça a marca", title: "", text: "", ctaLabel: "Assistir ao filme", placement: "top", autoplay: true };

export async function filmAdminView() {
  const site = await Site.get();
  const f = { ...DEFAULTS, ...(site.brandFilm || {}) };
  const video = mediaField({ value: { type: "video", url: f.url }, videoOnly: true });
  const poster = mediaField({ value: { type: "image", url: f.poster } });

  const view = html`
    <div class="page-title"><h1>Vídeo da marca</h1><a class="btn" href="../#/" target="_blank" rel="noopener">Ver o site</a></div>
    <p class="muted" style="max-width:72ch;margin-bottom:20px">Um vídeo de apresentação da marca na página inicial. Ele toca sozinho, sem som e em loop, como fundo; o cliente clica em <b>“${f.ctaLabel || "Assistir ao filme"}”</b> para ver em tela cheia, com som e controles.</p>
    <form class="panel" id="film-form" novalidate>
      <label class="check" style="margin-bottom:18px"><input type="checkbox" name="enabled" ${f.enabled ? "checked" : ""}> <b>Mostrar o vídeo no site</b></label>
      <div class="form-cols"><div>
        <div class="field"><span class="lbl">Vídeo</span><div data-slot="video"></div>
          <span class="hint">MP4, horizontal (16:9), até 100 MB. Para tocar de fundo, o ideal é de 15 a 40 segundos e sem depender do som.</span></div>
        <div class="field"><span class="lbl">Capa (opcional)</span><div data-slot="poster"></div>
          <span class="hint">Imagem que aparece antes do vídeo carregar. Se ficar vazia, usamos o primeiro quadro do vídeo.</span></div>
      </div><div>
        <div class="field"><label for="f-k">Chamada pequena</label><input class="input" id="f-k" name="kicker" value="${f.kicker}" placeholder="Ex.: Conheça a marca"></div>
        <div class="field"><label for="f-t">Título</label><input class="input" id="f-t" name="title" value="${f.title}" placeholder="Vazio = nome da marca"></div>
        <div class="field"><label for="f-x">Texto de apoio</label><textarea class="textarea" id="f-x" name="text" style="min-height:90px" placeholder="Uma ou duas frases sobre a Diamond Sect.">${f.text}</textarea></div>
        <div class="field"><label for="f-c">Texto do botão</label><input class="input" id="f-c" name="ctaLabel" value="${f.ctaLabel}"></div>
        <div class="field"><label for="f-p">Onde aparece</label>
          <select class="select" id="f-p" name="placement">
            <option value="top" ${f.placement !== "below" ? "selected" : ""}>No topo do site (no lugar dos destaques)</option>
            <option value="below" ${f.placement === "below" ? "selected" : ""}>Logo abaixo dos destaques</option>
          </select>
          <span class="hint">No topo, o vídeo ocupa a primeira tela e os destaques da home ficam guardados (voltam se você mudar aqui).</span></div>
        <label class="check"><input type="checkbox" name="autoplay" ${f.autoplay ? "checked" : ""}> Tocar sozinho ao fundo (mudo, em loop)</label>
        <span class="hint" style="display:block;margin-top:4px">Desligue se o vídeo for longo: aí aparece só a capa e o vídeo só carrega quando o cliente clicar em assistir.</span>
      </div></div>
      <div class="row gap"><button class="btn btn-primary" type="submit">Salvar vídeo da marca</button></div>
    </form>`;

  return {
    title: "Vídeo da marca", view,
    mount(root) {
      root.querySelector('[data-slot="video"]').replaceWith(video.el);
      root.querySelector('[data-slot="poster"]').replaceWith(poster.el);
      root.querySelector("#film-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const form = e.target;
        const url = video.get().url;
        if (checked(form, "enabled") && !url) return toast("Envie o vídeo (ou cole o link) antes de ligar.", "err");
        try {
          await Site.save({
            ...(await Site.get()),
            brandFilm: {
              enabled: checked(form, "enabled"), url, poster: poster.get().url,
              kicker: val(form, "kicker").trim(), title: val(form, "title").trim(), text: val(form, "text").trim(),
              ctaLabel: val(form, "ctaLabel").trim() || "Assistir ao filme",
              placement: val(form, "placement") === "below" ? "below" : "top", autoplay: checked(form, "autoplay"),
            },
          });
          toast("Vídeo da marca salvo. Já está no site.");
        } catch (err) { toast(err.message, "err"); }
      });
    },
  };
}
