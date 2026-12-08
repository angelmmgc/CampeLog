const SPRITE_URL = "assets/icons.svg";

class ClIcon extends HTMLElement {
  static observedAttributes = ["name"];

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  render() {
    const name = String(this.getAttribute("name") ?? "pin").replace(/[^a-z-]/g, "");
    this.innerHTML = `
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
        <use href="${SPRITE_URL}#i-${name}"></use>
      </svg>
    `;
  }
}

if (!customElements.get("cl-icon")) {
  customElements.define("cl-icon", ClIcon);
}
