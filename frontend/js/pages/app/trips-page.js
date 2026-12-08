import "../../components/domain/trip-card.js";
import "../../components/field.js";
import "../../components/icon.js";
import {
  fillTripForm,
  readTripForm,
  syncTripEndDate,
  tripFormError,
  tripFormFields,
} from "../../components/domain/trip-form.js";
import { showToast } from "../../components/toast.js";
import { todayIso } from "../../core/format.js";
import { getState as getTrackerState } from "../../core/route-tracker.js";
import { sortTrips, tripStatus } from "../../core/trips.js";
import {
  createTrip,
  deleteTrip,
  getTrips,
  updateTrip,
} from "../../data/services.js";

const FILTERS = [
  { key: "todos", label: "Todos" },
  { key: "en_curso", label: "En curso" },
  { key: "planificado", label: "Planificados" },
  { key: "finalizado", label: "Finalizados" },
];

class TripsPage extends HTMLElement {
  async connectedCallback() {
    this.classList.add("trips-page");
    this._filter = "todos";
    this._deleting = new Set();
    this._editingId = null;
    this.innerHTML = '<p class="empty">Cargando viajes…</p>';

    this._trips = await getTrips();
    if (!this.isConnected) return;

    this._sorted = sortTrips(this._trips);
    this.render();
  }

  render() {
    this.innerHTML = `
      <header class="trips-head">
        <div>
          <p class="small muted">Rutas y escapadas</p>
          <h2>Viajes</h2>
        </div>
        <button class="btn btn-accent" id="trip-new">
          <cl-icon name="plus"></cl-icon>
          Nuevo viaje
        </button>
      </header>

      <div class="filter-bar" id="trip-filters" role="group" aria-label="Filtrar viajes"></div>
      <div class="trip-grid" id="trip-list"></div>
      <p class="empty" id="trip-empty" hidden></p>

      <dialog class="dialog dialog-wide" id="trip-dialog">
        <form class="dialog-body" id="trip-form">
          <h3 id="trip-dialog-title">Nuevo viaje</h3>
          ${tripFormFields()}
          <p class="form-error" id="trip-error" role="alert" hidden></p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-outline" data-close>Cancelar</button>
            <button type="submit" class="btn btn-primary" id="trip-submit">Crear viaje</button>
          </div>
        </form>
      </dialog>
    `;

    this.paintFilters();
    this.paintList();
    this.bindEvents();
  }

  bindEvents() {
    const dialog = this.querySelector("#trip-dialog");
    const form = this.querySelector("#trip-form");

    this.querySelector("#trip-new").addEventListener("click", () => this.openDialog());

    this.querySelector("#trip-filters").addEventListener("click", (event) => {
      const button = event.target.closest("[data-filter]");
      if (!button) return;

      this._filter = button.dataset.filter;
      this.paintFilters();
      this.paintList();
    });

    this.querySelector("#trip-list").addEventListener("click", (event) => {
      const editButton = event.target.closest("[data-edit]");
      if (editButton) {
        this.handleEdit(editButton.dataset.edit);
        return;
      }

      const button = event.target.closest("[data-delete]");
      if (!button) return;

      this.handleDelete(button.dataset.delete);
    });

    this.querySelector("[data-close]").addEventListener("click", () => dialog.close());

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });

    dialog.addEventListener("close", () => {
      this._editingId = null;
    });

    form.querySelector('cl-field[name="inicio"] input')?.addEventListener("change", () => {
      syncTripEndDate(form);
    });

    form.addEventListener("submit", (event) => {
      this.handleSubmit(event);
    });
  }

  openDialog(trip = null) {
    const dialog = this.querySelector("#trip-dialog");
    const form = this.querySelector("#trip-form");
    const title = this.querySelector("#trip-dialog-title");
    const submit = this.querySelector("#trip-submit");
    const error = this.querySelector("#trip-error");

    this._editingId = trip?.id ?? null;
    fillTripForm(form, trip, { defaultStart: todayIso() });

    if (title) title.textContent = trip ? "Editar viaje" : "Nuevo viaje";
    if (submit) {
      submit.textContent = trip ? "Guardar cambios" : "Crear viaje";
      submit.disabled = false;
    }

    if (error) error.hidden = true;

    dialog.showModal();
    form.querySelector('[name="nombre"]')?.focus();
  }

  handleEdit(tripId) {
    const trip = this._trips.find((entry) => entry.id === tripId);
    if (!trip) return;

    this.openDialog(trip);
  }

  async handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const error = this.querySelector("#trip-error");
    const dialog = this.querySelector("#trip-dialog");
    const submit = form.querySelector('button[type="submit"]');
    const values = readTripForm(form);
    const validation = tripFormError(values);

    if (validation) {
      error.textContent = validation;
      error.hidden = false;
      return;
    }

    const editingId = this._editingId;

    error.hidden = true;
    submit.disabled = true;

    try {
      if (editingId) {
        const trip = await updateTrip(editingId, values);
        if (!trip) {
          error.textContent = "No se pudo guardar el viaje.";
          error.hidden = false;
          submit.disabled = false;
          return;
        }

        this._trips = await getTrips();
        if (!this.isConnected) return;

        this._sorted = sortTrips(this._trips);
        this._editingId = null;
        dialog.close();
        this.paintFilters();
        this.paintList();
        showToast("Viaje actualizado");
        return;
      }

      const trip = await createTrip(values);
      if (!this.isConnected) return;
      dialog.close();
      window.location.hash = `#/viajes/${encodeURIComponent(trip.id)}`;
    } catch (exception) {
      error.textContent = exception.message || "No se pudo guardar el viaje.";
      error.hidden = false;
      submit.disabled = false;
    }
  }

  async handleDelete(tripId) {
    const trip = this._trips.find((entry) => entry.id === tripId);
    if (!trip || this._deleting.has(tripId)) return;

    const tracker = getTrackerState();
    if (tracker.active && tracker.tripId === tripId) {
      showToast("Detén la ruta GPS antes de eliminar el viaje.");
      return;
    }

    const confirmed = window.confirm(
      `¿Eliminar «${trip.nombre}»? También se borrarán sus rutas y gastos.`
    );
    if (!confirmed) return;

    this._deleting.add(tripId);

    try {
      const deleted = await deleteTrip(tripId);
      if (!deleted) {
        showToast("No se pudo eliminar el viaje.");
        return;
      }
      if (!this.isConnected) return;

      this._trips = this._trips.filter((entry) => entry.id !== tripId);
      this._sorted = sortTrips(this._trips);
      this.paintFilters();
      this.paintList();
      showToast("Viaje eliminado");
    } catch (error) {
      console.error("No se pudo eliminar el viaje", error);
      showToast("No se pudo eliminar el viaje.");
    } finally {
      this._deleting.delete(tripId);
    }
  }

  paintFilters() {
    const container = this.querySelector("#trip-filters");
    if (!container) return;

    const counts = {
      todos: this._trips.length,
      en_curso: 0,
      planificado: 0,
      finalizado: 0,
    };

    this._trips.forEach((trip) => {
      counts[tripStatus(trip)] += 1;
    });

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
    const list = this.querySelector("#trip-list");
    const empty = this.querySelector("#trip-empty");
    if (!list || !empty) return;

    const matches =
      this._filter === "todos"
        ? this._sorted
        : this._sorted.filter((trip) => tripStatus(trip) === this._filter);

    list.replaceChildren();

    if (!matches.length) {
      empty.textContent =
        this._filter === "todos"
          ? "Todavía no hay viajes. Crea el primero para empezar a registrar rutas."
          : "No hay viajes en este estado.";
      empty.hidden = false;
      return;
    }

    empty.hidden = true;

    matches.forEach((trip) => {
      const card = document.createElement("cl-trip-card");
      card.trip = trip;
      list.append(card);
    });
  }
}

if (!customElements.get("trips-page")) {
  customElements.define("trips-page", TripsPage);
}
