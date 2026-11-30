/* Pequenos componentes de interface: aviso (toast), janela (modal) e confirmação. */
import { html, render, $ } from "./utils.js";

export function toast(msg, type = "ok") {
  let box = $("#toasts");
  if (!box) {
    box = document.createElement("div");
    box.id = "toasts";
    box.setAttribute("role", "status");
    box.setAttribute("aria-live", "polite");
    document.body.append(box);
  }
  const t = document.createElement("div");
  t.className = `toast ${type}`;
  t.textContent = msg;
  box.append(t);
  setTimeout(() => t.classList.add("out"), 3600);
  setTimeout(() => t.remove(), 4000);
}

/** Abre uma janela. `content` é um html``. Retorna { el, close, q }. */
export function openModal({ title, content, size = "md", onClose }) {
  const dlg = document.createElement("dialog");
  dlg.className = `modal modal-${size}`;
  render(dlg, html`
    <div class="modal-head"><h2>${title}</h2><button type="button" class="modal-x" data-close aria-label="Fechar">×</button></div>
    <div class="modal-body">${content}</div>`);
  document.body.append(dlg);
  const close = () => dlg.open && dlg.close();
  dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest("[data-close]")) close(); });
  dlg.addEventListener("close", () => { dlg.remove(); onClose?.(); });
  dlg.showModal();
  return { el: dlg, close, q: (s) => dlg.querySelector(s) };
}

export function confirmBox(message, { confirmLabel = "Confirmar", danger = false } = {}) {
  return new Promise((resolve) => {
    let answer = false;
    const m = openModal({
      title: "Confirmar", size: "sm",
      content: html`<p>${message}</p>
        <div class="row end gap"><button class="btn" data-close>Cancelar</button>
        <button class="btn ${danger ? "btn-danger" : "btn-primary"}" data-yes>${confirmLabel}</button></div>`,
      onClose: () => resolve(answer),
    });
    m.q("[data-yes]").addEventListener("click", () => { answer = true; m.close(); });
  });
}
