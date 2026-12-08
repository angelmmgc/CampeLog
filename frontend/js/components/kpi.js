import { escapeHtml } from "../core/format.js";

class ClKpi extends HTMLElement {
  static observedAttributes = ["label", "value", "unit", "detail", "featured"];

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  render() {
    const label = this.getAttribute("label") ?? "";
    const value = this.getAttribute("value") ?? "";
    const unit = this.getAttribute("unit");
    const detail = this.getAttribute("detail") ?? "";

    this.classList.add("kpi");
    this.classList.toggle("featured", this.hasAttribute("featured"));
    this.innerHTML = `
      <p>${escapeHtml(label)}</p>
      <strong>${escapeHtml(value)}${unit ? `<small>${escapeHtml(unit)}</small>` : ""}</strong>
      <p>${escapeHtml(detail)}</p>
    `;
  }
}

if (!customElements.get("cl-kpi")) {
  customElements.define("cl-kpi", ClKpi);
}
