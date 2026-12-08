import "../../components/icon.js";
import "../../components/kpi.js";
import "../../components/progress.js";
import { getSession, isAdmin } from "../../core/auth.js";
import { groupExpensesByCategory } from "../../core/expenses.js";
import { escapeHtml, firstName, formatDateRange, formatKm, integer, todayLong } from "../../core/format.js";
import {
  getAlerts,
  getDashboard,
  getExpenses,
  getRecentTrips,
} from "../../data/services.js";

class DashboardPage extends HTMLElement {
  async connectedCallback() {
    this.innerHTML = '<p class="empty">Cargando panel…</p>';

    const session = getSession();
    const [dashboard, trips, expenses, alerts] = await Promise.all([
      getDashboard(),
      getRecentTrips(),
      getExpenses(),
      getAlerts(),
    ]);

    if (!this.isConnected) return;
    this.render(session, dashboard, trips, expenses, alerts);
  }

  render(session, dashboard, trips, expenses, alerts) {
    const name = escapeHtml(firstName(session?.name));
    const categories = groupExpensesByCategory(expenses)
      .slice(0, 4)
      .map((category) => ({
        label: category.label,
        percentage: category.percentage,
      }));
    const delta = Number(dashboard.gastoDelta) || 0;
    const deltaPrefix = delta < 0 ? "−" : delta > 0 ? "+" : "";
    const deltaDetail = `${deltaPrefix}${Math.abs(delta)} % vs. ${escapeHtml(
      dashboard.gastoMesLabel || "el mes anterior"
    )}`;

    const maxKm = Math.max(...trips.map((entry) => Number(entry.km) || 0), 1);
    const recentRows = trips
      .map((trip) => {
        return `
          <a class="recent-row" href="#/viajes/${encodeURIComponent(trip.id)}">
            <div class="trip-name">
              <span class="ico"><cl-icon name="pin"></cl-icon></span>
              <div class="grow">
                <b>${escapeHtml(trip.nombre)}</b>
                <p class="muted">${escapeHtml(formatDateRange(trip.inicio, trip.fin))}</p>
              </div>
            </div>
            <div class="trip-distance">
              <cl-progress value="${Math.min(100, ((Number(trip.km) || 0) / maxKm) * 100)}"></cl-progress>
              <span class="muted">${formatKm(trip.km)} km</span>
            </div>
            <strong class="trip-cost">${integer(trip.coste ?? 0)} €</strong>
          </a>
        `;
      })
      .join("");

    const alertRows = alerts
      .map((alert) => {
        const content = `
          <cl-icon name="${escapeHtml(alert.icon)}" class="${alert.accent ? "accent-icon" : ""}"></cl-icon>
          <div class="grow">
            <b>${escapeHtml(alert.titulo)}</b>
            <p class="muted">${escapeHtml(alert.detalle)}</p>
          </div>
          ${alert.route ? '<cl-icon name="chevron"></cl-icon>' : ""}
        `;

        return alert.route
          ? `<a class="alert row" href="${escapeHtml(alert.route)}">${content}</a>`
          : `<div class="alert row">${content}</div>`;
      })
      .join("");

    const categoryRows = categories
      .map(
        (category) => `
          <div>
            <div class="category-label">
              <span>${escapeHtml(category.label)}</span>
              <span class="muted">${category.percentage} %</span>
            </div>
            <cl-progress value="${category.percentage}"></cl-progress>
          </div>
        `
      )
      .join("");
    this.innerHTML = `
      <header class="dashboard-head">
        <div>
          <p class="muted">${todayLong()}</p>
          <h2>Hola, ${name}</h2>
        </div>
        <a class="btn btn-accent" href="#/viajes">
          <cl-icon name="play"></cl-icon>
          <span class="start-label">Iniciar viaje</span>
        </a>
        <details class="mobile-menu">
          <summary aria-label="Cuenta y administración">☰</summary>
          <nav>
            ${isAdmin() ? '<a href="#/admin">Administración</a>' : ""}
            <a href="#/perfil">Mi perfil</a>
            <a href="#/averias">Averías</a>
          </nav>
        </details>
      </header>

      <div class="kpis">
        <cl-kpi featured label="Kilometraje" value="${integer(dashboard.kmActual)}" unit="km" detail="+${integer(dashboard.kmMes)} km este mes"></cl-kpi>
        <cl-kpi label="Gasto del mes" value="${integer(dashboard.gastoMes)}" unit="€" detail="${deltaDetail}"></cl-kpi>
        <cl-kpi label="Viajes 2026" value="${integer(dashboard.viajesAnio)}" detail="${integer(dashboard.kmAnio)} km recorridos"></cl-kpi>
        <cl-kpi label="Próxima revisión" value="${integer(dashboard.proximaRevision)}" unit="km" detail="${escapeHtml(dashboard.proximaRevisionTipo)}"></cl-kpi>
      </div>

      <div class="dashboard-grid">
        <div class="recent-panel">
          <div class="panel-heading">
            <h3>Viajes recientes</h3>
            <a href="#/viajes">Ver todos</a>
          </div>
          <div class="panel-scroll recent-list">${recentRows}</div>
        </div>

        <div class="right-panels">
          <div class="dashboard-panel">
            <h3>Alertas</h3>
            <div class="panel-scroll alert-list">${alertRows}</div>
          </div>
          <div class="dashboard-panel">
            <h3>Gastos por categoría</h3>
            <div class="panel-scroll category-list">${categoryRows || '<p class="empty">Sin gastos registrados.</p>'}</div>
          </div>
        </div>
      </div>
    `;
  }
}

if (!customElements.get("dashboard-page")) {
  customElements.define("dashboard-page", DashboardPage);
}
