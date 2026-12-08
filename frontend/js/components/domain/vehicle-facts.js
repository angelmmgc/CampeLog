import { escapeHtml } from "../../core/format.js";

class ClVehicleFacts extends HTMLElement {
  set vehicle(value) {
    this._vehicle = value;
    if (this.isConnected) this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this._vehicle) return;

    this.classList.add("card", "list");
    this.innerHTML = Object.entries(this._vehicle)
      .map(
        ([label, value]) => `
          <div>
            <span class="muted">${escapeHtml(label)}</span>
            <b>${escapeHtml(value)}</b>
          </div>
        `
      )
      .join("");
  }
}

if (!customElements.get("cl-vehicle-facts")) {
  customElements.define("cl-vehicle-facts", ClVehicleFacts);
}
