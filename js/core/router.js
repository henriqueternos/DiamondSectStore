/* Roteador por hash (#/rota/:param). Funciona em qualquer hospedagem estática, inclusive GitHub Pages. */
export function createRouter({ routes, onRender, onError }) {
  const compiled = routes.map(([pattern, handler]) => {
    const keys = [];
    const rx = new RegExp("^" + pattern.replace(/:[^/]+/g, () => { keys.push(true); return "([^/]+)"; }) + "$");
    const names = [...pattern.matchAll(/:([^/]+)/g)].map((m) => m[1]);
    return { rx, names, handler };
  });
  let token = 0;
  async function resolve() {
    const my = ++token;
    const path = decodeURIComponent((location.hash.replace(/^#/, "") || "/").split("?")[0]) || "/";
    for (const r of compiled) {
      const m = path.match(r.rx);
      if (!m) continue;
      const params = Object.fromEntries(r.names.map((n, i) => [n, m[i + 1]]));
      try {
        const result = await r.handler({ params, path });
        if (my === token) onRender(result, { path, params });
      } catch (e) { console.error(e); if (my === token) onError?.(e); }
      return;
    }
    onRender(null, { path, params: {} });
  }
  addEventListener("hashchange", resolve);
  return { start: resolve, go: (p) => { location.hash = p; } };
}
