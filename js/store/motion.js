/* Animações de rolagem: revelação dos blocos, parallax, barra de progresso e cabeçalho que esconde.
 * Respeita "reduzir movimento" do sistema e o interruptor em Admin → Configurações → Aparência. */
const SEL = ".section-head, .colecao, .card, .carimbo, .selo h2, .selo p, .cuidados li, .crumbs, .toolbar, .gallery-main, .pdp-info > *, .line, .summary, .prose p, .footer-grid > div, .empty > *";
let io;
let bound = false;

export const motionOn = () => document.documentElement.dataset.motion !== "off" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
export const setMotion = (on) => { document.documentElement.dataset.motion = on ? "on" : "off"; };

/** Chamar depois de cada tela renderizada. */
export function initMotion(root) {
  io?.disconnect();
  if (!motionOn() || !("IntersectionObserver" in window)) return;
  io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  const seen = new Map();
  root.querySelectorAll(SEL).forEach((el) => {
    const n = seen.get(el.parentElement) || 0;           // atraso escalonado entre irmãos
    seen.set(el.parentElement, n + 1);
    el.style.setProperty("--i", Math.min(n, 6));
    el.classList.add("rv");
    io.observe(el);
  });
}

/** Chamar uma única vez. */
export function initScrollEffects() {
  if (bound) return;
  bound = true;
  const bar = document.createElement("div");
  bar.className = "progress-top";
  document.body.append(bar);
  let last = scrollY, queued = false;

  const tick = () => {
    queued = false;
    const y = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    if (!motionOn()) return;

    const root = document.documentElement.style;
    root.setProperty("--hy", `${Math.min(y, 900)}px`);
    root.setProperty("--hp", String(Math.min(1, y / (innerHeight * 0.8))));
    document.querySelectorAll(".colecao img").forEach((img) => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      img.style.setProperty("--py", `${((r.top + r.height / 2 - innerHeight / 2) / innerHeight) * -34}px`);
    });

    const header = document.querySelector(".header");
    const open = document.querySelector("[data-drawer].open") || document.querySelector(".search-bar:not([hidden])");
    if (header) {
      if (y > 320 && y > last + 6 && !open) header.classList.add("hide");
      else if (y < last - 6 || y <= 320 || open) header.classList.remove("hide");
    }
    last = y;
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(tick); } }, { passive: true });
  tick();
}
