import "../icon.js";
import { euro, escapeHtml, integer } from "../../core/format.js";

class ClTripRow extends HTMLElement {
  set trip(value) {
    this._trip = value;
    if (this.isConnected) this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this._trip) return;
    const { nombre, fecha, km, coste } = this._trip;

    this.classList.add("card", "row");
    this.innerHTML = `
      <span class="ico"><cl-icon name="pin"></cl-icon></span>
      <div class="grow">
        <b>${escapeHtml(nombre)}</b>
        <p class="small muted">${escapeHtml(fecha)} · ${integer(km)} km</p>
      </div>
      <b>${euro(coste)}</b>
    `;
  }
}

if (!customElements.get("cl-trip-row")) {
  customElements.define("cl-trip-row", ClTripRow);
}
