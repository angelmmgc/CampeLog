import "../components/icon.js";
import { homePath, isAdmin } from "../core/auth.js";

class ClMobileNav extends HTMLElement {
  connectedCallback() {
    const home = homePath();

    this.innerHTML = `
      <nav class="bottom-nav" aria-label="Navegación rápida">
        ${isAdmin() ? `<a href="#${home}" data-route="/inicio"><cl-icon name="dashboard"></cl-icon>Inicio</a>` : ""}
        <a href="#/viajes" data-route="/viajes"><cl-icon name="navigation"></cl-icon>Viajes</a>
        <a href="#/gastos" data-route="/gastos"><cl-icon name="wallet"></cl-icon>Gastos</a>
        <a href="#/mantenimiento" data-route="/mantenimiento"><cl-icon name="wrench"></cl-icon>Taller</a>
        <a href="#/vehiculo" data-route="/vehiculo"><cl-icon name="truck"></cl-icon>Camper</a>
      </nav>
    `;

    this._onHashChange = () => this.updateActive();
    window.addEventListener("hashchange", this._onHashChange);
    this.updateActive();
  }

  disconnectedCallback() {
    window.removeEventListener("hashchange", this._onHashChange);
  }

  updateActive() {
    const path = window.location.hash.replace(/^#/, "") || homePath();

    this.querySelectorAll("a[data-route]").forEach((link) => {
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

if (!customElements.get("cl-mobile-nav")) {
  customElements.define("cl-mobile-nav", ClMobileNav);
}
