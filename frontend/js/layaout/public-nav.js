class ClPublicNav extends HTMLElement {
  connectedCallback() {
    this.render();
    this._onHashChange = () => this.updateActive();
    window.addEventListener("hashchange", this._onHashChange);
    this.updateActive();
  }

  disconnectedCallback() {
    window.removeEventListener("hashchange", this._onHashChange);
  }

  render() {
    this.innerHTML = `
      <header class="public-nav">
        <a class="logo" href="#/">CamperLog</a>
        <nav aria-label="Navegación principal">
          <a href="#/" data-route="/">Inicio</a>
          <a href="#/acerca" data-route="/acerca">Acerca de</a>
          <a href="login.html">Iniciar sesión</a>
          <a class="btn btn-accent" href="#/registro" data-route="/registro">Crear cuenta</a>
        </nav>
      </header>
    `;
  }

  updateActive() {
    const path = window.location.hash.replace(/^#/, "") || "/";

    this.querySelectorAll("a[data-route]").forEach((link) => {
      const active = link.dataset.route === path;
      link.classList.toggle("active", active);
      if (active) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }
}

if (!customElements.get("cl-public-nav")) {
  customElements.define("cl-public-nav", ClPublicNav);
}
