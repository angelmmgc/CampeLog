import "../../components/domain/breakdown-card.js";
import "../../components/field.js";
import "../../components/icon.js";
import {
  breakdownFormError,
  breakdownFormFields,
  fillBreakdownForm,
  readBreakdownForm,
} from "../../components/domain/breakdown-form.js";
import { showToast } from "../../components/toast.js";
import { isRepaired } from "../../core/breakdowns.js";
import {
  addBreakdown,
  deleteBreakdown,
  getBreakdowns,
  setBreakdownEstado,
  updateBreakdown,
} from "../../data/services.js";

const FILTERS = [
  { key: "todas", label: "Todas" },
  { key: "abierta", label: "Abiertas" },
  { key: "reparada", label: "Reparadas" },
];

class BreakdownsPage extends HTMLElement {
  async connectedCallback() {
    this.classList.add("breakdowns-page");
    this._filter = "todas";
    this._search = "";
    this._items = [];
    this._editingId = null;
    this.innerHTML = '<p class="empty">Cargando averías…</p>';

    this._items = await getBreakdowns();
    if (!this.isConnected) return;

    this.render();
  }

  render() {
    this.innerHTML = `
      <header class="trips-head">
        <div>
          <p class="small muted">Histórico</p>
          <h2>Averías</h2>
        </div>
        <button class="btn btn-accent" id="bd-new">
          <cl-icon name="plus"></cl-icon>
          Nueva avería
        </button>
      </header>

      <input
        class="search"
        id="bd-search"
        type="search"
        aria-label="Buscar en el histórico de averías"
        placeholder="Buscar por descripción, taller o notas…">

      <div class="filter-bar" id="bd-filters" role="group" aria-label="Filtrar averías"></div>
      <div class="stack" id="bd-list"></div>
      <p class="empty" id="bd-empty" hidden></p>

      <dialog class="dialog dialog-wide" id="bd-dialog">
        <form class="dialog-body" id="bd-form">
          <h3 id="bd-dialog-title">Nueva avería</h3>
          ${breakdownFormFields()}
          <p class="form-error" id="bd-error" role="alert" hidden></p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-outline" data-close>Cancelar</button>
            <button type="submit" class="btn btn-primary" id="bd-submit">Registrar avería</button>
          </div>
        </form>
      </dialog>
    `;

    this.paintFilters();
    this.paintList();
    this.bindEvents();
  }

  bindEvents() {
    const dialog = this.querySelector("#bd-dialog");
    const form = this.querySelector("#bd-form");

    this.querySelector("#bd-new").addEventListener("click", () => {
      this.openDialog();
    });

    this.querySelector("#bd-search").addEventListener("input", (event) => {
      this._search = event.currentTarget.value;
      this.paintList();
    });

    this.querySelector("#bd-filters").addEventListener("click", (event) => {
      const button = event.target.closest("[data-filter]");
      if (!button) return;

      this._filter = button.dataset.filter;
      this.paintFilters();
      this.paintList();
    });

    this.querySelector("#bd-list").addEventListener("click", (event) => {
      const toggle = event.target.closest("[data-breakdown-toggle]");
      if (toggle) {
        this.toggleItem(toggle.dataset.breakdownToggle);
        return;
      }

      const edit = event.target.closest("[data-breakdown-edit]");
      if (edit) {
        const item = this._items.find(
          (entry) => entry.id === edit.dataset.breakdownEdit
        );
        if (item) this.openDialog(item);
        return;
      }

      const remove = event.target.closest("[data-breakdown-delete]");
      if (remove) this.removeItem(remove.dataset.breakdownDelete);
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
    const dialog = this.querySelector("#bd-dialog");
    const form = this.querySelector("#bd-form");
    const title = this.querySelector("#bd-dialog-title");
    const submit = this.querySelector("#bd-submit");
    const error = this.querySelector("#bd-error");

    this._editingId = item?.id ?? null;
    fillBreakdownForm(form, item);

    if (title) {
      title.textContent = item ? "Editar avería" : "Nueva avería";
    }
    if (submit) {
      submit.textContent = item ? "Guardar cambios" : "Registrar avería";
      submit.disabled = false;
    }
    if (error) error.hidden = true;

    dialog.showModal();
    form.querySelector('[name="desc"]')?.focus();
  }

  async handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const error = this.querySelector("#bd-error");
    const dialog = this.querySelector("#bd-dialog");
    const submit = this.querySelector("#bd-submit");
    const values = readBreakdownForm(form);
    const validation = breakdownFormError(values);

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
        const updated = await updateBreakdown(editingId, values);
        if (!updated) {
          throw new Error("No se pudo guardar la avería.");
        }

        this._items = await getBreakdowns();
        if (!this.isConnected) return;

        this._editingId = null;
        dialog.close();
        this.paintFilters();
        this.paintList();
        showToast("Avería actualizada");
        return;
      }

      await addBreakdown(values);
      this._items = await getBreakdowns();
      if (!this.isConnected) return;

      dialog.close();
      this.paintFilters();
      this.paintList();
      showToast("Avería registrada");
    } catch (exception) {
      if (error) {
        error.textContent =
          exception.message || "No se pudo guardar la avería.";
        error.hidden = false;
      }
      if (submit) submit.disabled = false;
    }
  }

  async toggleItem(itemId) {
    const item = this._items.find((entry) => entry.id === itemId);
    if (!item) return;

    const nextState = isRepaired(item) ? "Abierta" : "Reparada";

    try {
      const updated = await setBreakdownEstado(itemId, nextState);
      if (!updated) {
        throw new Error("No se pudo actualizar la avería.");
      }

      this._items = await getBreakdowns();
      if (!this.isConnected) return;

      this.paintFilters();
      this.paintList();
      showToast(
        nextState === "Reparada" ? "Avería marcada como reparada" : "Avería reabierta"
      );
    } catch (exception) {
      console.error("No se pudo actualizar la avería", exception);
      showToast("No se pudo actualizar la avería.");
    }
  }

  async removeItem(itemId) {
    const item = this._items.find((entry) => entry.id === itemId);
    if (!item) return;

    const confirmed = window.confirm(`¿Eliminar la avería «${item.desc}»?`);
    if (!confirmed) return;

    try {
      const deleted = await deleteBreakdown(itemId);
      if (!deleted) {
        throw new Error("No se pudo eliminar la avería.");
      }

      this._items = await getBreakdowns();
      if (!this.isConnected) return;

      this.paintFilters();
      this.paintList();
      showToast("Avería eliminada");
    } catch (exception) {
      console.error("No se pudo eliminar la avería", exception);
      showToast("No se pudo eliminar la avería.");
    }
  }

  paintFilters() {
    const container = this.querySelector("#bd-filters");
    if (!container) return;

    const counts = {
      todas: this._items.length,
      abierta: this._items.filter((item) => !isRepaired(item)).length,
      reparada: this._items.filter((item) => isRepaired(item)).length,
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
    const list = this.querySelector("#bd-list");
    const empty = this.querySelector("#bd-empty");
    if (!list || !empty) return;

    const term = this._search.trim().toLocaleLowerCase("es");
    const matches = this._items.filter((item) => {
      const byState =
        this._filter === "todas"
          ? true
          : this._filter === "reparada"
            ? isRepaired(item)
            : !isRepaired(item);

      if (!byState) return false;
      if (!term) return true;

      const haystack =
        `${item.desc} ${item.taller} ${item.estado} ${item.notas}`.toLocaleLowerCase(
          "es"
        );
      return haystack.includes(term);
    });

    list.replaceChildren();

    if (!matches.length) {
      empty.textContent = this._items.length
        ? "Sin resultados para la búsqueda o el filtro."
        : "Todavía no hay averías registradas. Añade la primera para llevar el histórico al día.";
      empty.hidden = false;
      return;
    }

    empty.hidden = true;

    matches.forEach((item) => {
      const card = document.createElement("cl-breakdown-card");
      card.breakdown = item;
      list.append(card);
    });
  }
}

if (!customElements.get("breakdowns-page")) {
  customElements.define("breakdowns-page", BreakdownsPage);
}
