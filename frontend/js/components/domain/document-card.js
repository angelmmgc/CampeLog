import "../icon.js";
import { documentStatus, documentWhenLabel } from "../../core/documents.js";
import { escapeHtml } from "../../core/format.js";

const TONE_CLASS = {
  danger: "tag-danger",
  accent: "tag-accent",
};

class ClDocumentCard extends HTMLElement {
  set document(value) {
    this._document = value;
    if (this.isConnected) this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this._document) return;

    const { id, nombre, notas } = this._document;
    const status = documentStatus(this._document);
    const tone = TONE_CLASS[status.tone] ?? "";

    this.classList.add("card", "row", "doc-item");
    this.innerHTML = `
      <span class="ico"><cl-icon name="shield"></cl-icon></span>
      <div class="grow">
        <div class="bd-title">
          <b>${escapeHtml(nombre)}</b>
          <span class="tag ${tone}">${escapeHtml(status.label)}</span>
        </div>
        <p class="small muted">${escapeHtml(documentWhenLabel(this._document))}</p>
        ${notas ? `<p class="small doc-note">${escapeHtml(notas)}</p>` : ""}
      </div>
      <div class="doc-actions">
        <button
          type="button"
          class="doc-action"
          data-document-edit="${escapeHtml(id)}"
          aria-label="Editar ${escapeHtml(nombre)}"
          title="Editar documento">
          <cl-icon name="edit"></cl-icon>
        </button>
        <button
          type="button"
          class="doc-action doc-delete"
          data-document-delete="${escapeHtml(id)}"
          aria-label="Eliminar ${escapeHtml(nombre)}"
          title="Eliminar documento">
          <cl-icon name="trash"></cl-icon>
        </button>
      </div>
    `;
  }
}

if (!customElements.get("cl-document-card")) {
  customElements.define("cl-document-card", ClDocumentCard);
}
