import "../icon.js";
import {
  decimalKm,
  escapeHtml,
  formatDuration,
  formatTime,
} from "../../core/format.js";

class ClRouteCard extends HTMLElement {
  set route(value) {
    this._route = value;
    if (this.isConnected) this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this._route) return;

    const { id, inicio, fin, km } = this._route;
    const distance = decimalKm(km);

    this.innerHTML = `
      <div class="route-card">
        <span class="ico"><cl-icon name="navigation"></cl-icon></span>
        <div class="grow">
          <b>${formatTime(inicio)} – ${formatTime(fin)}</b>
          <p class="small muted">${formatDuration(inicio, fin)}</p>
        </div>
        <strong class="route-km">${distance} km</strong>
        <button
          class="route-delete"
          type="button"
          data-route-delete="${escapeHtml(id)}"
          aria-label="Eliminar ruta de ${distance} km"
          title="Eliminar ruta">
          <cl-icon name="trash"></cl-icon>
        </button>
      </div>
    `;
  }
}

if (!customElements.get("cl-route-card")) {
  customElements.define("cl-route-card", ClRouteCard);
}
