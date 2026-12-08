import "../icon.js";
import { escapeHtml, euro, formatDateRange, formatKm } from "../../core/format.js";
import { statusMeta, tripDays, tripStatus } from "../../core/trips.js";

class ClTripCard extends HTMLElement {
  set trip(value) {
    this._trip = value;
    if (this.isConnected) this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    if (!this._trip) return;

    const trip = this._trip;
    const meta = statusMeta(tripStatus(trip));
    const days = tripDays(trip);
    const routes = Number(trip.rutaCount) || 0;
    const km = formatKm(trip.km);
    const href = `#/viajes/${encodeURIComponent(trip.id)}`;
    const name = escapeHtml(trip.nombre);

    this.innerHTML = `
      <div class="trip-card">
        <div class="trip-card-top">
          <div class="grow">
            <h3>
              <a class="trip-card-link" href="${href}">${name}</a>
            </h3>
            <p class="trip-destination">
              <cl-icon name="pin"></cl-icon>
              ${escapeHtml(trip.destino || "Sin destino")}
            </p>
          </div>
          <span class="${meta.className}">${meta.label}</span>
        </div>
        <p class="trip-date">
          <cl-icon name="calendar"></cl-icon>
          ${escapeHtml(formatDateRange(trip.inicio, trip.fin))}
        </p>
        <div class="trip-card-footer">
          <span class="trip-stat"><cl-icon name="calendar"></cl-icon>${days} día${days === 1 ? "" : "s"}</span>
          <span class="trip-stat"><cl-icon name="navigation"></cl-icon>${routes} ruta${routes === 1 ? "" : "s"}</span>
          <span class="trip-stat"><cl-icon name="truck"></cl-icon>${km} km</span>
          <span class="trip-stat"><cl-icon name="wallet"></cl-icon>${euro(trip.coste)}</span>
          <cl-icon name="chevron" class="trip-chevron"></cl-icon>
        </div>
        <button
          class="trip-edit"
          type="button"
          data-edit="${escapeHtml(trip.id)}"
          aria-label="Editar ${name}"
          title="Editar viaje">
          <cl-icon name="edit"></cl-icon>
        </button>
        <button
          class="trip-delete"
          type="button"
          data-delete="${escapeHtml(trip.id)}"
          aria-label="Eliminar ${name}"
          title="Eliminar viaje">
          <cl-icon name="trash"></cl-icon>
        </button>
      </div>
    `;
  }
}

if (!customElements.get("cl-trip-card")) {
  customElements.define("cl-trip-card", ClTripCard);
}
