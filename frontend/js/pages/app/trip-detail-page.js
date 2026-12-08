import "../../components/domain/expense-card.js";
import "../../components/domain/route-card.js";
import "../../components/field.js";
import "../../components/icon.js";
import "../../components/progress.js";
import {
  fillTripForm,
  readTripForm,
  syncTripEndDate,
  tripFormError,
  tripFormFields,
} from "../../components/domain/trip-form.js";
import { showToast } from "../../components/toast.js";
import {
  categoryMeta,
  EXPENSE_CATEGORIES,
  groupExpensesByCategory,
} from "../../core/expenses.js";
import {
  decimalKm,
  escapeHtml,
  euro,
  formatDateRange,
  formatDay,
  formatDayLong,
  formatKm,
  formatTime,
  todayIso,
} from "../../core/format.js";
import {
  discardRoute as cancelRoute,
  getState as getTrackerState,
  startRoute as beginRoute,
  stopRoute as endRoute,
  subscribe,
} from "../../core/route-tracker.js";
import { groupRoutesByDay, statusMeta, tripDays, tripStatus } from "../../core/trips.js";
import {
  addExpense,
  addRoute,
  deleteExpense,
  deleteRoute,
  finalizeTrip,
  getTripDetail,
  updateExpense,
  updateTrip,
} from "../../data/services.js";

class TripDetailPage extends HTMLElement {
  async connectedCallback() {
    this.classList.add("trip-detail-page");
    this._tripId = this.params?.id ?? "";
    this._deletingExpenses = new Set();
    this._deletingRoutes = new Set();
    this._editingExpenseId = null;
    this.innerHTML = '<p class="empty">Cargando viaje…</p>';

    this._detail = await getTripDetail(this._tripId);
    if (!this.isConnected) return;

    if (!this._detail) {
      this.renderNotFound();
      return;
    }

    this.render();
    this._unsubscribe = subscribe((state) => this.paintTracker(state));
  }

  disconnectedCallback() {
    this._unsubscribe?.();
    this._unsubscribe = null;
  }

  render() {
    const { trip, routes, km, rutaCount, expenses, coste } = this._detail;
    const status = tripStatus(trip);
    const meta = statusMeta(status);
    const days = tripDays(trip);
    const expenseCount = expenses.length;
    const categoryOptions = EXPENSE_CATEGORIES.map(
      (category) =>
        `<option value="${escapeHtml(category.label)}">${escapeHtml(category.icon)} ${escapeHtml(category.label)}</option>`
    ).join("");
    const editButton = `
      <button class="btn btn-outline" id="trip-edit">
        <cl-icon name="edit"></cl-icon>Editar
      </button>
    `;
    const finalizeButton =
      status === "en_curso"
        ? `<button class="btn btn-outline" id="trip-finalize"><cl-icon name="flag"></cl-icon>Finalizar</button>`
        : "";
    document.title = `${trip.nombre} · CamperLog`;

    this.innerHTML = `
      <header class="trip-detail-head">
        <a class="back-link" href="#/viajes">
          <cl-icon name="back"></cl-icon>
          Volver a viajes
        </a>
        <div class="trip-detail-title">
          <div class="grow">
            <div class="trip-title-row">
              <h2>${escapeHtml(trip.nombre)}</h2>
              <span class="${meta.className}">${meta.label}</span>
            </div>
            <p class="trip-detail-meta">
              <span><cl-icon name="pin"></cl-icon>${escapeHtml(trip.destino || "Sin destino")}</span>
              <span><cl-icon name="calendar"></cl-icon>${escapeHtml(formatDateRange(trip.inicio, trip.fin))}</span>
            </p>
          </div>
          <div class="trip-detail-actions">
            ${editButton}
            ${finalizeButton}
          </div>
        </div>
        ${trip.notas ? `<p class="trip-notes">${escapeHtml(trip.notas)}</p>` : ""}
      </header>

      <div class="trip-summary">
        <div class="trip-summary-card">
          <p>Días</p>
          <strong>${days}</strong>
        </div>
        <div class="trip-summary-card">
          <p>Rutas</p>
          <strong>${rutaCount}</strong>
        </div>
        <div class="trip-summary-card">
          <p>Km registrados</p>
          <strong>${formatKm(km)}<small> km</small></strong>
        </div>
        <div class="trip-summary-card">
          <p>Gasto</p>
          <strong>${euro(coste)}</strong>
        </div>
      </div>

      <div class="trip-detail-grid">
        <section class="tracker-card" id="tracker-panel" aria-live="polite"></section>

        <section class="route-history-section">
          <div class="section-heading">
            <h3>Rutas por día</h3>
            <span class="small muted">${rutaCount} ruta${rutaCount === 1 ? "" : "s"}</span>
          </div>
          <div class="route-history" id="route-history"></div>
        </section>
      </div>

      <section class="trip-expenses-section" id="trip-expenses">
        <div class="section-heading">
          <h3>Gastos del viaje</h3>
          <button class="btn btn-outline btn-small" type="button" id="expense-add">
            <cl-icon name="plus"></cl-icon>
            Añadir gasto
          </button>
        </div>

        <div class="expense-overview">
          <div class="card expense-total-card">
            <p class="small muted">Total gastado</p>
            <p class="num big">${euro(coste)}</p>
            <p class="small muted">${expenseCount} gasto${expenseCount === 1 ? "" : "s"} registrado${expenseCount === 1 ? "" : "s"}</p>
          </div>
          <div class="expense-category-list" id="trip-expense-categories"></div>
        </div>

        <div class="expense-list" id="trip-expense-list"></div>

        <dialog class="dialog" id="expense-dialog">
          <form class="dialog-body" id="expense-form">
            <h3 id="expense-dialog-title">Añadir gasto</h3>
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
      </section>

      <dialog class="dialog dialog-wide" id="trip-edit-dialog">
        <form class="dialog-body" id="trip-edit-form">
          <h3>Editar viaje</h3>
          ${tripFormFields(trip)}
          <p class="form-error" id="trip-edit-error" role="alert" hidden></p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-outline" id="trip-edit-close">Cancelar</button>
            <button type="submit" class="btn btn-primary" id="trip-edit-submit">Guardar cambios</button>
          </div>
        </form>
      </dialog>
    `;

    this.bindEvents();
    this.paintHistory(routes);
    this.paintExpenses(expenses);
    this.paintTracker(getTrackerState());
  }

  bindEvents() {
    this.querySelector("#tracker-panel")?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-tracker-action]");
      if (!button) return;

      if (button.dataset.trackerAction === "start") this.startTracker();
      if (button.dataset.trackerAction === "stop") this.stopTracker();
      if (button.dataset.trackerAction === "discard") this.discardTracker();
    });

    this.querySelector("#trip-edit")?.addEventListener("click", () => {
      this.openTripEditDialog();
    });

    this.querySelector("#trip-finalize")?.addEventListener("click", () => {
      this.finishTrip();
    });

    this.bindTripEditDialog();

    this.querySelector("#route-history")?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-route-delete]");
      if (!button) return;

      this.removeRoute(button.dataset.routeDelete);
    });

    this.querySelector("#trip-expenses")?.addEventListener("click", (event) => {
      const editButton = event.target.closest("[data-expense-edit]");
      if (editButton) {
        const expense = this._detail?.expenses.find(
          (entry) => entry.id === editButton.dataset.expenseEdit
        );
        if (expense) this.openExpenseDialog(expense);
        return;
      }

      const deleteButton = event.target.closest("[data-expense-delete]");
      if (deleteButton) {
        this.removeExpense(deleteButton.dataset.expenseDelete);
        return;
      }

      if (event.target.closest("#expense-add")) this.openExpenseDialog();
    });

    this.bindExpenseDialog();
  }

  bindTripEditDialog() {
    const dialog = this.querySelector("#trip-edit-dialog");
    const form = this.querySelector("#trip-edit-form");
    if (!dialog || !form) return;

    this.querySelector("#trip-edit-close")?.addEventListener("click", () => dialog.close());

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });

    form.querySelector('cl-field[name="inicio"] input')?.addEventListener("change", () => {
      syncTripEndDate(form);
    });

    form.addEventListener("submit", (event) => {
      this.saveTripEdit(event);
    });
  }

  openTripEditDialog() {
    const trip = this._detail?.trip;
    const dialog = this.querySelector("#trip-edit-dialog");
    const form = this.querySelector("#trip-edit-form");
    if (!trip || !dialog || !form) return;

    const error = this.querySelector("#trip-edit-error");
    const submit = this.querySelector("#trip-edit-submit");

    fillTripForm(form, trip);
    if (error) error.hidden = true;
    if (submit) submit.disabled = false;

    dialog.showModal();
    form.querySelector('[name="nombre"]')?.focus();
  }

  async saveTripEdit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const dialog = this.querySelector("#trip-edit-dialog");
    const error = this.querySelector("#trip-edit-error");
    const submit = this.querySelector("#trip-edit-submit");
    const values = readTripForm(form);
    const validation = tripFormError(values);

    if (validation) {
      error.textContent = validation;
      error.hidden = false;
      return;
    }

    error.hidden = true;
    if (submit) submit.disabled = true;

    try {
      const updated = await updateTrip(this._tripId, values);
      if (!updated) {
        showToast("No se pudo guardar el viaje.");
        if (submit) submit.disabled = false;
        return;
      }

      this._detail = await getTripDetail(this._tripId);
      if (!this.isConnected || !this._detail) return;

      dialog.close();
      this.render();
      showToast("Viaje actualizado");
    } catch (exception) {
      error.textContent = exception.message || "No se pudo guardar el viaje.";
      error.hidden = false;
      if (submit) submit.disabled = false;
    }
  }

  bindExpenseDialog() {
    const dialog = this.querySelector("#expense-dialog");
    const form = this.querySelector("#expense-form");
    if (!dialog || !form) return;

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
  }

  openExpenseDialog(expense = null) {
    const dialog = this.querySelector("#expense-dialog");
    const form = this.querySelector("#expense-form");
    if (!dialog || !form) return;

    const title = this.querySelector("#expense-dialog-title");
    const submit = this.querySelector("#expense-submit");
    const categorySelect = form.querySelector('[name="categoria"]');
    const date = form.querySelector('cl-field[name="fecha"] input');
    const amount = form.querySelector('cl-field[name="importe"] input');
    const note = form.querySelector('[name="nota"]');
    const error = this.querySelector("#expense-error");

    this._editingExpenseId = expense?.id ?? null;
    form.reset();

    if (expense) {
      if (categorySelect) categorySelect.value = categoryMeta(expense.categoria).label;
      if (date) date.value = expense.fecha;
      if (amount) amount.value = expense.importe;
      if (note) note.value = expense.nota ?? "";
    } else {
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
    const submit = form.querySelector('button[type="submit"]');
    const value = (name) => form.querySelector(`[name="${name}"]`)?.value ?? "";
    const categoria = value("categoria");
    const importe = Number(value("importe"));
    const fecha = value("fecha");
    const nota = value("nota");
    const editingId = this._editingExpenseId;

    if (!(importe > 0) || !fecha) {
      if (error) {
        error.textContent = "Indica un importe mayor que cero y una fecha.";
        error.hidden = false;
      }
      return;
    }

    if (error) error.hidden = true;
    if (submit) submit.disabled = true;

    try {
      const payload = {
        viajeId: this._tripId,
        categoria,
        importe,
        fecha,
        nota,
      };

      if (editingId) {
        const updated = await updateExpense(editingId, payload);
        if (!updated) throw new Error("No se pudo guardar el gasto.");
      } else {
        await addExpense(payload);
      }

      this._detail = await getTripDetail(this._tripId);
      if (!this.isConnected || !this._detail) return;

      this._editingExpenseId = null;
      dialog.close();
      this.render();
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
    const expense = this._detail?.expenses.find((entry) => entry.id === expenseId);
    if (!expense || this._deletingExpenses.has(expenseId)) return;

    const confirmed = window.confirm(`¿Eliminar este gasto de ${euro(expense.importe)}?`);
    if (!confirmed) return;

    this._deletingExpenses.add(expenseId);

    try {
      const deleted = await deleteExpense(expenseId);
      if (!deleted) {
        showToast("No se pudo eliminar el gasto.");
        return;
      }
      if (!this.isConnected) return;

      this._detail = await getTripDetail(this._tripId);
      if (!this.isConnected || !this._detail) return;

      this.render();
      showToast("Gasto eliminado");
    } catch (exception) {
      console.error("No se pudo eliminar el gasto", exception);
      showToast("No se pudo eliminar el gasto.");
    } finally {
      this._deletingExpenses.delete(expenseId);
    }
  }

  paintExpenses(expenses) {
    const categoriesNode = this.querySelector("#trip-expense-categories");
    const list = this.querySelector("#trip-expense-list");
    if (!categoriesNode || !list) return;

    const groups = groupExpensesByCategory(expenses);

    categoriesNode.innerHTML = groups.length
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
      : '<p class="empty">El desglose por categoría aparecerá al añadir el primer gasto.</p>';

    list.replaceChildren();

    if (!expenses.length) {
      list.innerHTML = '<p class="empty">Todavía no hay gastos en este viaje.</p>';
      return;
    }

    expenses.forEach((expense) => {
      const card = document.createElement("cl-expense-card");
      card.expense = expense;
      list.append(card);
    });
  }

  paintHistory(routes) {
    const container = this.querySelector("#route-history");
    if (!container) return;

    const groups = groupRoutesByDay(routes);

    if (!groups.length) {
      container.innerHTML =
        '<p class="empty">Todavía no hay rutas registradas. Inicia el GPS para añadir la primera.</p>';
      return;
    }

    container.replaceChildren();

    groups.forEach((group) => {
      const section = document.createElement("section");
      section.className = "route-day";

      const heading = document.createElement("div");
      heading.className = "route-day-head";
      const count = group.routes.length;
      heading.innerHTML = `
        <h3>${escapeHtml(formatDayLong(group.date))}</h3>
        <span class="small muted">${count} ruta${count === 1 ? "" : "s"} · ${decimalKm(group.km)} km</span>
      `;

      const stack = document.createElement("div");
      stack.className = "stack";

      group.routes.forEach((route) => {
        const card = document.createElement("cl-route-card");
        card.route = route;
        stack.append(card);
      });

      section.append(heading, stack);
      container.append(section);
    });
  }

  paintTracker(state) {
    const panel = this.querySelector("#tracker-panel");
    const trip = this._detail?.trip;

    if (!panel || !trip) return;

    const status = tripStatus(trip);
    const activeHere = state.active && state.tripId === trip.id;
    const activeElsewhere = state.active && !activeHere;
    const modeLabel = state.mode === "simulated" ? "GPS simulado" : "GPS real";

    let statusText = "Listo para empezar";
    let hint = "Inicia una ruta y se guardará al detenerla.";
    let kmValue = "0,0";
    let kmLabel = "km en esta ruta";
    let action =
      '<button class="btn btn-accent full" data-tracker-action="start"><cl-icon name="play"></cl-icon>Iniciar ruta</button>';
    let dot = "";
    let mode = "";

    if (activeHere) {
      statusText = "Ruta en curso";
      hint = `${modeLabel} · desde las ${formatTime(state.startedAt)}`;
      kmValue = decimalKm(state.km);
      action = `
        <div class="tracker-actions">
          <button class="btn btn-danger full" data-tracker-action="stop">
            <cl-icon name="stop"></cl-icon>Detener ruta
          </button>
          <button class="btn btn-outline btn-small full" data-tracker-action="discard">
            <cl-icon name="trash"></cl-icon>Descartar ruta
          </button>
        </div>
      `;
      dot = '<span class="live-dot" aria-hidden="true"></span>';
      mode = `<span class="tracker-mode">${modeLabel}</span>`;
    } else if (activeElsewhere) {
      statusText = "Ruta en curso en otro viaje";
      hint = "Detén esa ruta para poder iniciar una nueva.";
      kmValue = decimalKm(state.km);
      kmLabel = "km en la ruta en curso";
      action = `
        <a class="btn btn-outline full" href="#/viajes/${encodeURIComponent(state.tripId)}">
          <cl-icon name="navigation"></cl-icon>
          Ir al viaje en curso
        </a>
      `;
      dot = '<span class="live-dot" aria-hidden="true"></span>';
      mode = `<span class="tracker-mode">${modeLabel}</span>`;
    } else if (status === "finalizado") {
      statusText = "Viaje finalizado";
      hint = "El historial de rutas queda como registro.";
      action = '<button class="btn btn-outline full" disabled>Registro cerrado</button>';
    } else if (status === "planificado") {
      statusText = "Viaje planificado";
      hint = `Disponible a partir del ${formatDay(trip.inicio)}.`;
      action = '<button class="btn btn-outline full" disabled>Disponible al empezar</button>';
    }

    panel.innerHTML = `
      <div class="tracker-top">
        <span class="ico tracker-icon"><cl-icon name="navigation"></cl-icon></span>
        <div class="grow">
          <p class="small tracker-kicker">Registro GPS</p>
          <b class="tracker-status">${statusText}${dot}</b>
        </div>
        ${mode}
      </div>
      <p class="km-live">${kmValue}</p>
      <p class="tracker-unit">${kmLabel}</p>
      <p class="tracker-hint">${escapeHtml(hint)}</p>
      ${action}
    `;
  }

  startTracker() {
    const result = beginRoute(this._tripId);

    if (!result.started) {
      showToast("Ya hay una ruta en curso en otro viaje.");
      return;
    }

    showToast("Ruta iniciada · registrando GPS");
  }

  async stopTracker() {
    const route = endRoute();
    if (!route) return;

    if (route.km < 0.01) {
      showToast("Ruta descartada: no se registró distancia suficiente.");
      this.paintTracker(getTrackerState());
      return;
    }

    try {
      await addRoute(this._tripId, route);
      if (!this.isConnected) return;

      this._detail = await getTripDetail(this._tripId);
      if (!this.isConnected || !this._detail) return;

      this.render();
      showToast(`Ruta guardada · ${decimalKm(route.km)} km`);
    } catch (error) {
      console.error("No se pudo guardar la ruta", error);
      showToast("No se pudo guardar la ruta.");
      this.paintTracker(getTrackerState());
    }
  }

  discardTracker() {
    const state = getTrackerState();

    if (!state.active || state.tripId !== this._tripId) return;

    const confirmed = window.confirm(
      "¿Descartar la ruta en curso? No se guardarán los kilómetros."
    );
    if (!confirmed) return;

    const discarded = cancelRoute();
    if (!discarded) return;

    this.paintTracker(getTrackerState());
    showToast("Ruta descartada");
  }

  async removeRoute(routeId) {
    const route = this._detail?.routes.find((entry) => entry.id === routeId);
    if (!route || this._deletingRoutes.has(routeId)) return;

    const confirmed = window.confirm(
      `¿Eliminar esta ruta de ${decimalKm(route.km)} km?`
    );
    if (!confirmed) return;

    this._deletingRoutes.add(routeId);

    try {
      const deleted = await deleteRoute(routeId);
      if (!deleted) {
        showToast("No se pudo eliminar la ruta.");
        return;
      }
      if (!this.isConnected) return;

      this._detail = await getTripDetail(this._tripId);
      if (!this.isConnected || !this._detail) return;

      this.render();
      showToast("Ruta eliminada");
    } catch (error) {
      console.error("No se pudo eliminar la ruta", error);
      showToast("No se pudo eliminar la ruta.");
    } finally {
      this._deletingRoutes.delete(routeId);
    }
  }

  async finishTrip() {
    const state = getTrackerState();

    if (state.active && state.tripId === this._tripId) {
      showToast("Detén la ruta GPS antes de finalizar el viaje.");
      return;
    }

    if (!window.confirm("¿Finalizar este viaje? No se podrán añadir más rutas.")) return;

    const button = this.querySelector("#trip-finalize");
    if (button) button.disabled = true;

    const trip = await finalizeTrip(this._tripId);
    if (!trip) {
      showToast("No se pudo finalizar el viaje.");
      if (button) button.disabled = false;
      return;
    }

    this._detail = await getTripDetail(this._tripId);
    if (!this.isConnected || !this._detail) return;

    this.render();
    showToast("Viaje finalizado");
  }

  renderNotFound() {
    document.title = "Viaje no encontrado · CamperLog";
    this.innerHTML = `
      <header class="trip-detail-head">
        <a class="back-link" href="#/viajes">
          <cl-icon name="back"></cl-icon>
          Volver a viajes
        </a>
        <h2>Viaje no encontrado</h2>
      </header>
      <p class="empty">Este viaje no existe o ya no está disponible.</p>
    `;
  }
}

if (!customElements.get("trip-detail-page")) {
  customElements.define("trip-detail-page", TripDetailPage);
}
