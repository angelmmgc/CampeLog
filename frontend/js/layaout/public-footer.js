class ClPublicFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <footer class="public-footer">
        <div class="public-footer-inner">
          <p class="logo">CamperLog</p>
          <p>Tu autocaravana, al día. · Maqueta con datos de ejemplo.</p>
        </div>
      </footer>
    `;
  }
}

if (!customElements.get("cl-public-footer")) {
  customElements.define("cl-public-footer", ClPublicFooter);
}
