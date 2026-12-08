import "../../components/domain/expense-card.js";
import "../../components/field.js";
import "../../components/progress.js";
import { showToast } from "../../components/toast.js";
import {
  categoryMeta,
  groupExpensesByCategory,
  sumExpenses,
} from "../../core/expenses.js";
import { escapeHtml, euro, todayIso } from "../../core/format.js";
import {
  addExpense,
  deleteExpense,
  getExpenseCategories,
  getExpenses,
  getTrips,
  updateExpense,
} from "../../data/services.js";

class ExpensesPage extends HTMLElement {
  async connectedCallback() {
    this.classList.add("expenses-page");
    this._viajeId = "todos";
    this._deleting = new Set();
    this._editingExpenseId = null;
    this.innerHTML = '<p class="empty">Cargando gastos…</p>';

    const [expenses, categories, trips] = await Promise.all([
      getExpenses(),
      getExpenseCategories(),
      getTrips(),
    ]);

    if (!this.isConnected) return;
    this._expenses = expenses;
    this._categories = categories;
    this._trips = trips;

    this.render();
  }

  render() {
    const tripOptions = this._trips
      .map(
        (trip) =>
          `<option value="${escapeHtml(trip.id)}">${escapeHtml(trip.nombre)}</option>`
      )
      .join("");
    const categoryOptions = this._categories
      .map(
        (category) =>
          `<option value="${escapeHtml(category.label)}">${escapeHtml(category.icon)} ${escapeHtml(category.label)}</option>`
      )
      .join("");
    const canAdd = this._trips.length > 0;

    this.innerHTML = `
      <header class="page-head">
        <p class="small muted">Resumen de gastos</p>
        <h2>Gastos</h2>
      </header>

      <div class="expenses-toolbar">
        <label class="expense-filter">Viaje
          <select id="expense-trip-filter">
            <option value="todos">Todos los viajes</option>
            ${tripOptions}
          </select>
        </label>
        <button class="btn btn-primary" id="exp-add" type="button" ${canAdd ? "" : "disabled"}>
          <cl-icon name="plus"></cl-icon>
          Añadir gasto
        </button>
      </div>

      ${canAdd ? "" : '<p class="notice">Crea un viaje antes de registrar gastos.</p>'}

      <div class="expense-overview">
        <div class="card expense-total-card">
          <p class="small muted" id="exp-scope">Total de todos los viajes</p>
          <p class="num big" id="exp-total">0 €</p>
          <p class="small muted" id="exp-count"></p>
          <div class="bar" id="exp-bar"></div>
        </div>
        <div class="expense-category-list" id="exp-categories"></div>
      </div>

      <div class="section-heading expenses-list-head">
        <h3>Movimientos</h3>
        <span class="small muted" id="exp-movements"></span>
      </div>
      <div class="expense-list" id="exp-list"></div>

      <dialog class="dialog dialog-wide" id="expense-dialog">
        <form class="dialog-body" id="expense-form">
          <h3 id="expense-dialog-title">Añadir gasto</h3>
          <label>Viaje
            <select name="viajeId" required>
              ${tripOptions}
            </select>
          </label>
          <label>Categoría
            <select name="categoria">
              ${categoryOptions}
            </select>
          </label>
          <cl-field
            label="Importe (€)"
            name="importe"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0,00"
            required></cl-field>
          <cl-field
            label="Fecha"
            name="fecha"
            type="date"
            value="${todayIso()}"
            required></cl-field>
          <label>Nota (opcional)
            <textarea name="nota" rows="2" placeholder="Repostaje, camping, restaurante…"></textarea>
          </label>
          <p class="form-error" id="expense-error" role="alert" hidden></p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-outline" id="expense-close">Cancelar</button>
            <button type="submit" class="btn btn-primary" id="expense-submit">Guardar gasto</button>
          </div>
        </form>
      </dialog>
    `;

    this.paint();
    this.bindEvents();
  }

  bindEvents() {
    const dialog = this.querySelector("#expense-dialog");
    const form = this.querySelector("#expense-form");

    this.querySelector("#expense-trip-filter")?.addEventListener("change", (event) => {
      this._viajeId = event.currentTarget.value;
      this.paint();
    });

    this.querySelector("#exp-add")?.addEventListener("click", () => this.openDialog());
    this.querySelector("#expense-close")?.addEventListener("click", () => dialog.close());

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });

    dialog.addEventListener("close", () => {
      this._editingExpenseId = null;
    });

    form.addEventListener("submit", (event) => {
      this.saveExpense(event);
    });

    this.querySelector("#exp-list").addEventListener("click", (event) => {
      const editButton = event.target.closest("[data-expense-edit]");
      if (editButton) {
        const expense = this._expenses.find(
          (entry) => entry.id === editButton.dataset.expenseEdit
        );
        if (expense) this.openDialog(expense);
        return;
      }

      const button = event.target.closest("[data-expense-delete]");
      if (!button) return;

      this.removeExpense(button.dataset.expenseDelete);
    });
  }

  openDialog(expense = null) {
    if (!this._trips.length) {
      showToast("Crea un viaje antes de registrar gastos.");
      return;
    }

    const dialog = this.querySelector("#expense-dialog");
    const form = this.querySelector("#expense-form");
    const title = this.querySelector("#expense-dialog-title");
    const submit = this.querySelector("#expense-submit");
    const error = this.querySelector("#expense-error");
    const tripSelect = form.querySelector('[name="viajeId"]');
    const categorySelect = form.querySelector('[name="categoria"]');
    const date = form.querySelector('cl-field[name="fecha"] input');
    const amount = form.querySelector('cl-field[name="importe"] input');
    const note = form.querySelector('[name="nota"]');

    this._editingExpenseId = expense?.id ?? null;
    form.reset();

    if (expense) {
      if (tripSelect) tripSelect.value = expense.viajeId;
      if (categorySelect) categorySelect.value = categoryMeta(expense.categoria).label;
      if (date) date.value = expense.fecha;
      if (amount) amount.value = expense.importe;
      if (note) note.value = expense.nota ?? "";
    } else {
      if (tripSelect && this._viajeId !== "todos") {
        tripSelect.value = this._viajeId;
      }
      if (date) date.value = todayIso();
      if (amount) amount.value = "";
    }

    if (title) title.textContent = expense ? "Editar gasto" : "Añadir gasto";
    if (submit) {
      submit.textContent = expense ? "Guardar cambios" : "Guardar gasto";
      submit.disabled = false;
    }
    if (error) error.hidden = true;

    dialog.showModal();
    amount?.focus();
    amount?.select();
  }

  async saveExpense(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const error = this.querySelector("#expense-error");
    const dialog = this.querySelector("#expense-dialog");
    const submit = this.querySelector('button[type="submit"]');
    const value = (name) => form.querySelector(`[name="${name}"]`)?.value ?? "";
    const viajeId = value("viajeId");
    const categoria = value("categoria");
    const importe = Number(value("importe"));
    const fecha = value("fecha");
    const nota = value("nota");
    const editingId = this._editingExpenseId;

    if (!viajeId || !(importe > 0) || !fecha) {
      if (error) {
        error.textContent = "Selecciona un viaje, un importe mayor que cero y una fecha.";
        error.hidden = false;
      }
      return;
    }

    if (error) error.hidden = true;
    if (submit) submit.disabled = true;

    try {
      const payload = { viajeId, categoria, importe, fecha, nota };

      if (editingId) {
        const updated = await updateExpense(editingId, payload);
        if (!updated) throw new Error("No se pudo guardar el gasto.");
      } else {
        await addExpense(payload);
      }

      this._expenses = await getExpenses();
      if (!this.isConnected) return;

      this._editingExpenseId = null;
      dialog.close();
      this.paint();
      form.reset();
      if (submit) submit.disabled = false;
      showToast(
        editingId
          ? `Gasto actualizado · ${euro(importe)}`
          : `Gasto añadido · ${euro(importe)}`
      );
    } catch (exception) {
      if (error) {
        error.textContent = exception.message || "No se pudo guardar el gasto.";
        error.hidden = false;
      }
      if (submit) submit.disabled = false;
    }
  }

  async removeExpense(expenseId) {
    const expense = this._expenses.find((entry) => entry.id === expenseId);
    if (!expense || this._deleting.has(expenseId)) return;

    const confirmed = window.confirm(
      `¿Eliminar el gasto de ${euro(expense.importe)} en ${expense.categoria}?`
    );
    if (!confirmed) return;

    this._deleting.add(expenseId);

    try {
      const deleted = await deleteExpense(expenseId);
      if (!deleted) {
        showToast("No se pudo eliminar el gasto.");
        return;
      }
      if (!this.isConnected) return;

      this._expenses = this._expenses.filter((entry) => entry.id !== expenseId);
      this.paint();
      showToast("Gasto eliminado");
    } catch (exception) {
      console.error("No se pudo eliminar el gasto", exception);
      showToast("No se pudo eliminar el gasto.");
    } finally {
      this._deleting.delete(expenseId);
    }
  }

  paint() {
    const filtered =
      this._viajeId === "todos"
        ? this._expenses
        : this._expenses.filter((expense) => expense.viajeId === this._viajeId);
    const total = sumExpenses(filtered);
    const groups = groupExpensesByCategory(filtered);
    const trip = this._trips.find((entry) => entry.id === this._viajeId);
    const scope = this.querySelector("#exp-scope");
    const totalNode = this.querySelector("#exp-total");
    const countNode = this.querySelector("#exp-count");
    const bar = this.querySelector("#exp-bar");
    const categories = this.querySelector("#exp-categories");
    const movements = this.querySelector("#exp-movements");
    const list = this.querySelector("#exp-list");

    if (!totalNode || !bar || !categories || !list) return;

    scope.textContent = trip ? `Total de ${trip.nombre}` : "Total de todos los viajes";
    totalNode.textContent = euro(total);
    countNode.textContent = `${filtered.length} gasto${filtered.length === 1 ? "" : "s"}`;
    movements.textContent = `${filtered.length} gasto${filtered.length === 1 ? "" : "s"}`;

    bar.innerHTML = groups
      .map(
        (group, index) =>
          `<span style="width:${group.percentage}%;opacity:${1 - index * 0.16}"></span>`
      )
      .join("");

    categories.innerHTML = groups.length
      ? groups
          .map(
            (group) => `
              <div class="expense-category">
                <div class="category-label">
                  <span>${escapeHtml(group.icon)} ${escapeHtml(group.label)}</span>
                  <span class="muted">${euro(group.importe)} · ${group.percentage} %</span>
                </div>
                <cl-progress value="${group.percentage}"></cl-progress>
              </div>
            `
          )
          .join("")
      : '<p class="empty">Sin gastos en este ámbito.</p>';

    list.replaceChildren();

    if (!filtered.length) {
      list.innerHTML = '<p class="empty">Todavía no hay gastos registrados.</p>';
      return;
    }

    filtered.forEach((expense) => {
      const card = document.createElement("cl-expense-card");
      card.showTrip = this._viajeId === "todos";
      card.expense = expense;
      list.append(card);
    });
  }
}

if (!customElements.get("expenses-page")) {
  customElements.define("expenses-page", ExpensesPage);
}
