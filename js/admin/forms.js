/* Campos de formulário reutilizáveis do painel: envio de mídia (imagem/vídeo) e galeria de fotos. */
import { html, render, img, videoUrl } from "../core/utils.js";
import { uploadFile } from "../core/cloudinary.js";
import { toast } from "../core/ui.js";

const isVideoUrl = (u) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u) || /\/video\/upload\//.test(u);
const NONE = { type: "none", url: "" };

/** Escolhe 1 mídia. `video:true` permite vídeo. get() → {type,url}. */
export function mediaField({ value, video = false, shape = "", onChange } = {}) {
  let v = value?.url ? { type: value.type === "video" ? "video" : "image", url: value.url } : { ...NONE };
  let busy = false, pct = 0, linking = false;
  const el = document.createElement("div");
  el.className = `media-field ${shape}`;

  const set = (nv) => { v = nv; onChange?.(v); draw(); };
  function draw() {
    render(el, html`
      <div class="media-preview">${v.url
        ? (v.type === "video" ? html`<video src="${videoUrl(v.url)}" muted controls playsinline preload="metadata"></video>` : html`<img src="${img(v.url, 700)}" alt="">`)
        : html`<span>Nenhum arquivo</span>`}</div>
      ${busy ? html`<div class="progress"><i style="width:${Math.round(pct * 100)}%"></i></div><small class="muted">Enviando… ${Math.round(pct * 100)}%</small>` : ""}
      ${linking ? html`<div class="row gap"><input class="input" data-link placeholder="Cole o link https://…" aria-label="Link da mídia"><button type="button" class="btn btn-sm btn-primary" data-act="use">Usar</button><button type="button" class="btn btn-sm" data-act="cancel">Cancelar</button></div>` : ""}
      <div class="row gap wrap" ${busy || linking ? "hidden" : ""}>
        <button type="button" class="btn btn-sm" data-act="file">${v.url ? "Trocar" : "Enviar"} ${video ? "imagem ou vídeo" : "imagem"}</button>
        <button type="button" class="btn btn-sm" data-act="link">Colar link</button>
        ${v.url ? html`<button type="button" class="btn btn-sm" data-act="clear">Remover</button>` : ""}
      </div>`);
  }
  el.addEventListener("click", async (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!act) return;
    if (act === "clear") return set({ ...NONE });
    if (act === "link") { linking = true; draw(); return el.querySelector("[data-link]").focus(); }
    if (act === "cancel") { linking = false; return draw(); }
    if (act === "use") {
      const u = el.querySelector("[data-link]").value.trim();
      if (!/^https?:\/\//.test(u)) return toast("Cole um link que comece com https://", "err");
      linking = false;
      return set({ type: video && isVideoUrl(u) ? "video" : "image", url: u });
    }
    if (act === "file") {
      const inp = document.createElement("input");
      inp.type = "file"; inp.accept = video ? "image/*,video/*" : "image/*";
      inp.onchange = async () => {
        const f = inp.files[0]; if (!f) return;
        busy = true; pct = 0; draw();
        try { const r = await uploadFile(f, { onProgress: (p) => { pct = p; draw(); } }); busy = false; set({ type: r.type, url: r.url }); }
        catch (err) { busy = false; draw(); toast(err.message, "err"); }
      };
      inp.click();
    }
  });
  draw();
  return { el, get: () => v };
}

/** Galeria de fotos de produto: várias imagens, reordenar e remover. get() → string[]. */
export function galleryField({ images = [] } = {}) {
  let list = [...images];
  let busy = 0;
  const el = document.createElement("div");
  const draw = () => render(el, html`
    <div class="gallery">
      ${list.map((u, i) => html`<div class="g-item"><div class="img">${i === 0 ? html`<span class="first">Principal</span>` : ""}<img src="${img(u, 300)}" alt=""></div>
        <div class="row"><button type="button" data-mv="${i}" data-d="-1" aria-label="Mover para trás" ${i === 0 ? "disabled" : ""}>←</button><button type="button" data-mv="${i}" data-d="1" aria-label="Mover para frente" ${i === list.length - 1 ? "disabled" : ""}>→</button><button type="button" data-rm="${i}" aria-label="Remover foto">×</button></div></div>`)}
      <button type="button" class="g-add" data-add ${busy ? "disabled" : ""}>${busy ? `Enviando ${busy}…` : "+ Adicionar fotos"}</button>
    </div>
    <p class="muted" style="font-size:.8rem;margin:8px 0 0">A primeira foto é a capa. Use ← → para mudar a ordem.</p>`);
  el.addEventListener("click", async (e) => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.rm !== undefined) { list.splice(+t.dataset.rm, 1); draw(); }
    if (t.dataset.mv !== undefined) { const i = +t.dataset.mv, j = i + +t.dataset.d; [list[i], list[j]] = [list[j], list[i]]; draw(); }
    if (t.hasAttribute("data-add")) {
      const inp = document.createElement("input");
      inp.type = "file"; inp.accept = "image/*"; inp.multiple = true;
      inp.onchange = async () => {
        const files = [...inp.files]; busy = files.length; draw();
        for (const f of files) {
          try { const r = await uploadFile(f); list.push(r.url); }
          catch (err) { toast(err.message, "err"); }
          busy--; draw();
        }
      };
      inp.click();
    }
  });
  draw();
  return { el, get: () => list };
}

export const val = (form, name) => form.elements[name]?.value ?? "";
export const checked = (form, name) => !!form.elements[name]?.checked;
