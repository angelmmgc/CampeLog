import "../components/icon.js";
import { getSession, homePath, isAdmin } from "../core/auth.js";
import { escapeHtml, initials } from "../core/format.js";

class ClAppSidebar extends HTMLElement {
  connectedCallback() {
    this.render();
    this._onHashChange = () => this.updateActive();
    this._onSessionChange = () => this.updateUser();
    window.addEventListener("hashchange", this._onHashChange);
    window.addEventListener("camperlog:session", this._onSessionChange);
    this.updateActive();
  }

  disconnectedCallback() {
    window.removeEventListener("hashchange", this._onHashChange);
    window.removeEventListener("camperlog:session", this._onSessionChange);
  }

  render() {
    const session = getSession();
    const home = homePath();

    this.innerHTML = `
      <div class="brand">
        <a class="logo" href="#${home}">CamperLog</a>
        <p class="small muted">Fiat Ducato · 1234 LMN</p>
      </div>
      <nav class="side-nav" aria-label="Navegación principal">
        ${isAdmin() ? `<a href="#${home}" data-route="/inicio"><cl-icon name="dashboard"></cl-icon>Inicio</a>` : ""}
        <a href="#/viajes" data-route="/viajes"><cl-icon name="navigation"></cl-icon>Viajes</a>
        <a href="#/gastos" data-route="/gastos"><cl-icon name="wallet"></cl-icon>Gastos</a>
        <a href="#/mantenimiento" data-route="/mantenimiento"><cl-icon name="wrench"></cl-icon>Mantenimiento</a>
        <a href="#/averias" data-route="/averias"><cl-icon name="alert"></cl-icon>Averías</a>
        <a href="#/vehiculo" data-route="/vehiculo"><cl-icon name="truck"></cl-icon>Mi autocaravana</a>
        ${isAdmin()
          ? `<p class="nav-label">Administración</p>
        <a href="#/admin" data-route="/admin"><cl-icon name="shield"></cl-icon>Panel de administración</a>`
          : ""}
      </nav>
      <a class="profile" href="#/perfil" data-route="/perfil">
        <span class="avatar">${initials(session?.name)}</span>
        <div>
          <p class="strong" data-user-name>${escapeHtml(session?.name ?? "Mi perfil")}</p>
          <p class="small muted">Mi perfil</p>
        </div>
      </a>
    `;
  }

  updateUser() {
    const session = getSession();
    const nameNode = this.querySelector("[data-user-name]");
    const avatarNode = this.querySelector(".avatar");

    if (nameNode) nameNode.textContent = session?.name ?? "Mi perfil";
    if (avatarNode) avatarNode.textContent = initials(session?.name);
  }

  updateActive() {
    const path = window.location.hash.replace(/^#/, "") || homePath();

    this.querySelectorAll("[data-route]").forEach((link) => {
      const route = link.dataset.route;
      const active = path === route || path.startsWith(`${route}/`);
      link.classList.toggle("active", active);
      if (active) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }
}

if (!customElements.get("cl-app-sidebar")) {
  customElements.define("cl-app-sidebar", ClAppSidebar);
}
