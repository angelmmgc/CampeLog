import "../icon.js";
import { breakdownWhenLabel, isRepaired } from "../../core/breakdowns.js";
import { escapeHtml, euro } from "../../core/format.js";

class ClBreakdownCard extends HTMLElement {
  set breakdown(value) {
    this._breakdown = value;
    if (this.isConnected) this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this._breakdown) return;

    const { id, desc, estado, taller, coste, notas } = this._breakdown;
    const repaired = isRepaired(this._breakdown);
    const meta = [];

    if (taller) meta.push(escapeHtml(taller));
    if (Number(coste) > 0) meta.push(`<b>${euro(coste)}</b>`);

    this.classList.add("card", "bd-item");
    this.innerHTML = `
      <div class="bd-main">
        <span class="ico"><cl-icon name="alert"></cl-icon></span>
        <div class="grow">
          <div class="bd-title">
            <b>${escapeHtml(desc)}</b>
            <span class="tag ${repaired ? "" : "tag-danger"}">${escapeHtml(estado)}</span>
          </div>
          <p class="small muted">${escapeHtml(breakdownWhenLabel(this._breakdown))}</p>
          ${meta.length ? `<p class="small muted">${meta.join(" · ")}</p>` : ""}
          ${notas ? `<p class="small bd-note">${escapeHtml(notas)}</p>` : ""}
        </div>
      </div>
      <div class="bd-actions">
        <button
          type="button"
          class="bd-action"
          data-breakdown-toggle="${escapeHtml(id)}"
          aria-label="${repaired ? "Reabrir" : "Marcar como reparada"}"
          title="${repaired ? "Reabrir" : "Marcar como reparada"}">
          <cl-icon name="${repaired ? "back" : "check"}"></cl-icon>
        </button>
        <button
          type="button"
          class="bd-action"
          data-breakdown-edit="${escapeHtml(id)}"
          aria-label="Editar ${escapeHtml(desc)}"
          title="Editar avería">
          <cl-icon name="edit"></cl-icon>
        </button>
        <button
          type="button"
          class="bd-action bd-delete"
          data-breakdown-delete="${escapeHtml(id)}"
          aria-label="Eliminar ${escapeHtml(desc)}"
          title="Eliminar avería">
          <cl-icon name="trash"></cl-icon>
        </button>
      </div>
    `;
  }
}

if (!customElements.get("cl-breakdown-card")) {
  customElements.define("cl-breakdown-card", ClBreakdownCard);
}
