import "../icon.js";
import { escapeHtml, euro } from "../../core/format.js";
import { isDone, maintenanceWhenLabel } from "../../core/maintenance.js";

class ClMaintenanceItem extends HTMLElement {
  set item(value) {
    this._item = value;
    if (this.isConnected) this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this._item) return;

    const { id, tipo, estado, taller, coste, notas } = this._item;
    const done = isDone(this._item);
    const meta = [];

    if (taller) meta.push(escapeHtml(taller));
    if (Number(coste) > 0) meta.push(`<b>${euro(coste)}</b>`);

    this.classList.add("card", "maint-item");
    this.innerHTML = `
      <div class="maint-main">
        <span class="ico"><cl-icon name="wrench"></cl-icon></span>
        <div class="grow">
          <div class="maint-title">
            <b>${escapeHtml(tipo)}</b>
            <span class="tag ${done ? "" : "tag-accent"}">${escapeHtml(estado)}</span>
          </div>
          <p class="small muted">${escapeHtml(maintenanceWhenLabel(this._item))}</p>
          ${meta.length ? `<p class="small muted">${meta.join(" · ")}</p>` : ""}
          ${notas ? `<p class="small maint-note">${escapeHtml(notas)}</p>` : ""}
        </div>
      </div>
      <div class="maint-actions">
        <button
          type="button"
          class="maint-action"
          data-maint-toggle="${escapeHtml(id)}"
          aria-label="${done ? "Reabrir" : "Marcar como hecho"}"
          title="${done ? "Reabrir" : "Marcar como hecho"}">
          <cl-icon name="${done ? "back" : "check"}"></cl-icon>
        </button>
        <button
          type="button"
          class="maint-action"
          data-maint-edit="${escapeHtml(id)}"
          aria-label="Editar ${escapeHtml(tipo)}"
          title="Editar mantenimiento">
          <cl-icon name="edit"></cl-icon>
        </button>
        <button
          type="button"
          class="maint-action maint-delete"
          data-maint-delete="${escapeHtml(id)}"
          aria-label="Eliminar ${escapeHtml(tipo)}"
          title="Eliminar mantenimiento">
          <cl-icon name="trash"></cl-icon>
        </button>
      </div>
    `;
  }
}

if (!customElements.get("cl-maintenance-item")) {
  customElements.define("cl-maintenance-item", ClMaintenanceItem);
}
