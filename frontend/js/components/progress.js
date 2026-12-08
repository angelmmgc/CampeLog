class ClProgress extends HTMLElement {
  static observedAttributes = ["value"];

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  render() {
    const value = Math.max(0, Math.min(100, Number(this.getAttribute("value")) || 0));
    this.classList.add("progress");
    this.innerHTML = `<span style="width:${value}%"></span>`;
  }
}

if (!customElements.get("cl-progress")) {
  customElements.define("cl-progress", ClProgress);
}
