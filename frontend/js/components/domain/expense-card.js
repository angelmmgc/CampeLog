import "../icon.js";
import { categoryMeta } from "../../core/expenses.js";
import { escapeHtml, euro, formatDateRange } from "../../core/format.js";

class ClExpenseCard extends HTMLElement {
  set expense(value) {
    this._expense = value;
    if (this.isConnected) this.render();
  }

  set showTrip(value) {
    this._showTrip = Boolean(value);
    if (this.isConnected) this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this._expense) return;

    const expense = this._expense;
    const meta = categoryMeta(expense.categoria);
    const note = String(expense.nota ?? "").trim();
    const details = [formatDateRange(expense.fecha, expense.fecha), note]
      .filter(Boolean)
      .map((value) => escapeHtml(value))
      .join(" · ");
    const trip = this._showTrip && expense.viajeNombre
      ? `<p class="expense-trip">${escapeHtml(expense.viajeNombre)}</p>`
      : "";

    this.classList.add("expense-row");
    this.innerHTML = `
      <span class="ico expense-icon" aria-hidden="true">${escapeHtml(meta.icon)}</span>
      <div class="grow expense-main">
        <b>${escapeHtml(meta.label)}</b>
        <p class="expense-meta">${details}</p>
        ${trip}
      </div>
      <b class="expense-amount">${euro(expense.importe)}</b>
      <div class="expense-actions">
        <button
          class="expense-edit"
          type="button"
          data-expense-edit="${escapeHtml(expense.id)}"
          aria-label="Editar gasto de ${escapeHtml(meta.label)} de ${euro(expense.importe)}"
          title="Editar gasto">
          <cl-icon name="edit"></cl-icon>
        </button>
        <button
          class="expense-delete"
          type="button"
          data-expense-delete="${escapeHtml(expense.id)}"
          aria-label="Eliminar gasto de ${escapeHtml(meta.label)} de ${euro(expense.importe)}"
          title="Eliminar gasto">
          <cl-icon name="trash"></cl-icon>
        </button>
      </div>
    `;
  }
}

if (!customElements.get("cl-expense-card")) {
  customElements.define("cl-expense-card", ClExpenseCard);
}
