import "../../components/domain/maintenance-item.js";
import "../../components/field.js";
import "../../components/icon.js";
import {
  fillMaintenanceForm,
  maintenanceFormError,
  maintenanceFormFields,
  readMaintenanceForm,
} from "../../components/domain/maintenance-form.js";
import { showToast } from "../../components/toast.js";
import { isDone } from "../../core/maintenance.js";
import {
  addMaintenance,
  deleteMaintenance,
  getMaintenance,
  setMaintenanceEstado,
  updateMaintenance,
} from "../../data/services.js";

const FILTERS = [
  { key: "todos", label: "Todos" },
  { key: "pendiente", label: "Pendientes" },
  { key: "hecho", label: "Hechos" },
];

class MaintenancePage extends HTMLElement {
  async connectedCallback() {
    this.classList.add("maintenance-page");
    this._filter = "todos";
    this._items = [];
    this._editingId = null;
    this.innerHTML = '<p class="empty">Cargando mantenimiento…</p>';

    this._items = await getMaintenance();
    if (!this.isConnected) return;

    this.render();
  }

  render() {
    this.innerHTML = `
      <header class="trips-head">
        <div>
          <p class="small muted">Taller</p>
          <h2>Mantenimiento</h2>
        </div>
        <button class="btn btn-accent" id="maint-new">
          <cl-icon name="plus"></cl-icon>
          Nuevo mantenimiento
        </button>
      </header>

      <div class="filter-bar" id="maint-filters" role="group" aria-label="Filtrar mantenimiento"></div>
      <div class="stack" id="maint-list"></div>
      <p class="empty" id="maint-empty" hidden></p>

      <dialog class="dialog dialog-wide" id="maint-dialog">
        <form class="dialog-body" id="maint-form">
          <h3 id="maint-dialog-title">Nuevo mantenimiento</h3>
          ${maintenanceFormFields()}
          <p class="form-error" id="maint-error" role="alert" hidden></p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-outline" data-close>Cancelar</button>
            <button type="submit" class="btn btn-primary" id="maint-submit">Crear mantenimiento</button>
          </div>
        </form>
      </dialog>
    `;

    this.paintFilters();
    this.paintList();
    this.bindEvents();
  }

  bindEvents() {
    const dialog = this.querySelector("#maint-dialog");
    const form = this.querySelector("#maint-form");

    this.querySelector("#maint-new").addEventListener("click", () => {
      this.openDialog();
    });

    this.querySelector("#maint-filters").addEventListener("click", (event) => {
      const button = event.target.closest("[data-filter]");
      if (!button) return;

      this._filter = button.dataset.filter;
      this.paintFilters();
      this.paintList();
    });

    this.querySelector("#maint-list").addEventListener("click", (event) => {
      const toggle = event.target.closest("[data-maint-toggle]");
      if (toggle) {
        this.toggleItem(toggle.dataset.maintToggle);
        return;
      }

      const edit = event.target.closest("[data-maint-edit]");
      if (edit) {
        const item = this._items.find(
          (entry) => entry.id === edit.dataset.maintEdit
        );
        if (item) this.openDialog(item);
        return;
      }

      const remove = event.target.closest("[data-maint-delete]");
      if (remove) this.removeItem(remove.dataset.maintDelete);
    });

    this.querySelector("[data-close]").addEventListener("click", () => {
      dialog.close();
    });

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });

    dialog.addEventListener("close", () => {
      this._editingId = null;
    });

    form.addEventListener("submit", (event) => {
      this.handleSubmit(event);
    });
  }

  openDialog(item = null) {
    const dialog = this.querySelector("#maint-dialog");
    const form = this.querySelector("#maint-form");
    const title = this.querySelector("#maint-dialog-title");
    const submit = this.querySelector("#maint-submit");
    const error = this.querySelector("#maint-error");

    this._editingId = item?.id ?? null;
    fillMaintenanceForm(form, item);

    if (title) {
      title.textContent = item ? "Editar mantenimiento" : "Nuevo mantenimiento";
    }
    if (submit) {
      submit.textContent = item ? "Guardar cambios" : "Crear mantenimiento";
      submit.disabled = false;
    }
    if (error) error.hidden = true;

    dialog.showModal();
    form.querySelector('[name="tipo"]')?.focus();
  }

  async handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const error = this.querySelector("#maint-error");
    const dialog = this.querySelector("#maint-dialog");
    const submit = this.querySelector("#maint-submit");
    const values = readMaintenanceForm(form);
    const validation = maintenanceFormError(values);

    if (validation) {
      error.textContent = validation;
      error.hidden = false;
      return;
    }

    const editingId = this._editingId;
    error.hidden = true;
    if (submit) submit.disabled = true;

    try {
      if (editingId) {
        const updated = await updateMaintenance(editingId, values);
        if (!updated) {
          throw new Error("No se pudo guardar el mantenimiento.");
        }

        this._items = await getMaintenance();
        if (!this.isConnected) return;

        this._editingId = null;
        dialog.close();
        this.paintFilters();
        this.paintList();
        showToast("Mantenimiento actualizado");
        return;
      }

      await addMaintenance(values);
      this._items = await getMaintenance();
      if (!this.isConnected) return;

      dialog.close();
      this.paintFilters();
      this.paintList();
      showToast("Mantenimiento añadido");
    } catch (exception) {
      if (error) {
        error.textContent =
          exception.message || "No se pudo guardar el mantenimiento.";
        error.hidden = false;
      }
      if (submit) submit.disabled = false;
    }
  }

  async toggleItem(itemId) {
    const item = this._items.find((entry) => entry.id === itemId);
    if (!item) return;

    const nextState = isDone(item) ? "Pendiente" : "Hecho";

    try {
      const updated = await setMaintenanceEstado(itemId, nextState);
      if (!updated) {
        throw new Error("No se pudo actualizar el mantenimiento.");
      }

      this._items = await getMaintenance();
      if (!this.isConnected) return;

      this.paintFilters();
      this.paintList();
      showToast(
        nextState === "Hecho" ? "Marcado como hecho" : "Mantenimiento reabierto"
      );
    } catch (exception) {
      console.error("No se pudo actualizar el mantenimiento", exception);
      showToast("No se pudo actualizar el mantenimiento.");
    }
  }

  async removeItem(itemId) {
    const item = this._items.find((entry) => entry.id === itemId);
    if (!item) return;

    const confirmed = window.confirm(
      `¿Eliminar «${item.tipo}» del mantenimiento?`
    );
    if (!confirmed) return;

    try {
      const deleted = await deleteMaintenance(itemId);
      if (!deleted) {
        throw new Error("No se pudo eliminar el mantenimiento.");
      }

      this._items = await getMaintenance();
      if (!this.isConnected) return;

      this.paintFilters();
      this.paintList();
      showToast("Mantenimiento eliminado");
    } catch (exception) {
      console.error("No se pudo eliminar el mantenimiento", exception);
      showToast("No se pudo eliminar el mantenimiento.");
    }
  }

  paintFilters() {
    const container = this.querySelector("#maint-filters");
    if (!container) return;

    const counts = {
      todos: this._items.length,
      pendiente: this._items.filter((item) => !isDone(item)).length,
      hecho: this._items.filter((item) => isDone(item)).length,
    };

    container.innerHTML = FILTERS.map(
      (filter) => `
        <button
          class="filter-chip${this._filter === filter.key ? " active" : ""}"
          type="button"
          data-filter="${filter.key}"
          aria-pressed="${this._filter === filter.key}">
          ${filter.label}
          <span class="filter-count">${counts[filter.key]}</span>
        </button>
      `
    ).join("");
  }

  paintList() {
    const list = this.querySelector("#maint-list");
    const empty = this.querySelector("#maint-empty");
    if (!list || !empty) return;

    const matches = this._items.filter((item) => {
      if (this._filter === "todos") return true;
      return this._filter === "hecho" ? isDone(item) : !isDone(item);
    });

    list.replaceChildren();

    if (!matches.length) {
      empty.textContent =
        this._filter === "todos"
          ? "Todavía no hay mantenimientos. Crea el primero para llevar el taller al día."
          : this._filter === "hecho"
            ? "Todavía no hay mantenimientos hechos."
            : "No hay mantenimientos pendientes.";
      empty.hidden = false;
      return;
    }

    empty.hidden = true;

    matches.forEach((item) => {
      const card = document.createElement("cl-maintenance-item");
      card.item = item;
      list.append(card);
    });
  }
}

if (!customElements.get("maintenance-page")) {
  customElements.define("maintenance-page", MaintenancePage);
}
