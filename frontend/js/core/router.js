function currentPath() {
  const raw = window.location.hash.replace(/^#/, "") || "/";

  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function normalizePath(path) {
  const value = String(path ?? "").split("?")[0];
  if (!value || value === "/") return "/";
  return value.replace(/\/+$/, "") || "/";
}

function matchRoute(routes, path) {
  if (Object.prototype.hasOwnProperty.call(routes, path)) {
    return { route: routes[path], params: {} };
  }

  const segments = path.split("/").filter(Boolean);

  for (const [pattern, route] of Object.entries(routes)) {
    if (!pattern.includes(":")) continue;

    const patternSegments = pattern.split("/").filter(Boolean);
    if (patternSegments.length !== segments.length) continue;

    const params = {};
    let matched = true;

    for (let index = 0; index < patternSegments.length; index += 1) {
      const patternSegment = patternSegments[index];
      const value = segments[index];

      if (patternSegment.startsWith(":")) {
        const key = patternSegment.slice(1);
        if (!key) {
          matched = false;
          break;
        }
        params[key] = value;
      } else if (patternSegment !== value) {
        matched = false;
        break;
      }
    }

    if (matched) return { route, params };
  }

  return null;
}

export function createRouter({ outlet, routes, fallback = "/" }) {
  let activePage = null;
  let renderToken = 0;

  async function render() {
    const path = normalizePath(currentPath());
    const match = matchRoute(routes, path);

    if (!match) {
      if (path !== fallback) {
        window.location.replace(`#${fallback}`);
        return;
      }
      outlet.innerHTML = '<p class="empty">No se ha encontrado esta página.</p>';
      return;
    }

    const { route, params } = match;
    const token = ++renderToken;

    if (typeof route.guard === "function" && !route.guard(path, params)) {
      return;
    }

    try {
      await route.load();
    } catch (error) {
      console.error("No se pudo cargar la ruta", path, error);
      if (token === renderToken) {
        outlet.innerHTML = '<p class="empty">No se pudo cargar esta página.</p>';
      }
      return;
    }

    if (token !== renderToken) return;

    if (!customElements.get(route.tag)) {
      outlet.innerHTML = '<p class="empty">El componente de la página no está definido.</p>';
      return;
    }

    const page = document.createElement(route.tag);
    page.params = params;
    page.path = path;
    activePage?.remove();
    activePage = page;
    outlet.replaceChildren(page);

    const title = typeof route.title === "function" ? route.title(params) : route.title;
    document.title = title ? `${title} · CamperLog` : "CamperLog";
    window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", render);

  if (!window.location.hash) {
    window.location.hash = fallback;
  } else {
    render();
  }

  return { render };
}
