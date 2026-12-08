import "../../components/field.js";
import "../../components/icon.js";
import "../../components/kpi.js";
import { showToast } from "../../components/toast.js";
import { getSession } from "../../core/auth.js";
import { escapeHtml, integer } from "../../core/format.js";
import {
  filterTickets,
  TICKET_PRIORITIES,
  TICKET_STATES,
} from "../../core/tickets.js";
import { cleanUserInput, ESTADOS, ROLES } from "../../core/users.js";
import {
  createUser,
  deleteUser,
  getAdminData,
  updateTicket,
  updateUser,
} from "../../data/services.js";

function options(values, selected) {
  return values
    .map(
      (value) =>
        `<option value="${escapeHtml(value)}"${value === selected ? " selected" : ""}>${escapeHtml(value)}</option>`
    )
    .join("");
}

function fillUserForm(form, user = null) {
  const setValue = (name, value) => {
    const control = form.querySelector(`[name="${name}"]`);
    if (control) control.value = value ?? "";
  };

  setValue("nombre", user?.nombre ?? "");
  setValue("email", user?.email ?? "");
  setValue("rol", user?.rol ?? "Usuario");
  setValue("estado", user?.estado ?? "Activo");
}

function readUserForm(form) {
  const value = (name) =>
    String(form.querySelector(`[name="${name}"]`)?.value ?? "").trim();

  return {
    nombre: value("nombre"),
    email: value("email"),
    rol: value("rol"),
    estado: value("estado"),
  };
}

class AdminPage extends HTMLElement {
  async connectedCallback() {
    this.innerHTML = '<p class="empty">Cargando panel de administración…</p>';

    const data = await getAdminData();
    if (!this.isConnected) return;

    this._session = getSession();
    this._userFilter = "";
    this._editingId = null;
    this._deleting = new Set();
    this._editingTicketId = null;
    this._ticketFilter = "Todas";
    this._users = data.users;
    this._tickets = data.tickets;

    this.render(data);
  }

  render(data) {
    const { stats } = data;
    this.innerHTML = `
      <header class="page-head admin-head">
        <div>
          <p class="small muted">Administración</p>
          <h2>Panel de administración</h2>
        </div>
        <button class="btn btn-accent" id="user-new" type="button">
          <cl-icon name="plus"></cl-icon>
          Nuevo usuario
        </button>
      </header>

      <div class="kpis">
        <cl-kpi id="kpi-users" featured label="Usuarios registrados" value="${integer(stats.usuarios)}" detail="+${integer(stats.usuariosNuevos)} este mes"></cl-kpi>
        <cl-kpi id="kpi-active" label="Usuarios activos" value="${integer(stats.activos)}" detail="${integer(stats.activosPct)} % del total"></cl-kpi>
        <cl-kpi id="kpi-trips" label="Viajes registrados" value="${integer(stats.viajes)}" detail="+${integer(stats.viajesNuevos)} este mes"></cl-kpi>
        <cl-kpi id="kpi-issues" label="Incidencias abiertas" value="${integer(stats.incidencias)}" detail="${integer(stats.incidenciasAlta)} de prioridad alta"></cl-kpi>
      </div>

      <div class="admin-grid">
        <div class="recent-panel admin-users">
          <div class="panel-heading">
            <h3>Usuarios</h3>
            <span class="tag" id="users-count">${integer(stats.usuarios)} registrados</span>
          </div>
          <div class="table-search">
            <input class="search" id="user-search" type="search" aria-label="Buscar usuarios" placeholder="Buscar por nombre o correo…">
          </div>
          <div class="panel-scroll table-wrap">
            <table>
              <thead>
                <tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Alta</th><th>Acciones</th></tr>
              </thead>
              <tbody id="user-list"></tbody>
            </table>
          </div>
        </div>

        <div class="right-panels">
          <div class="dashboard-panel">
            <h3>Altas mensuales</h3>
            <div class="chart">
              ${this.signupBars(data.signups)}
            </div>
          </div>
          <div class="dashboard-panel">
            <div class="panel-heading">
              <h3>Incidencias de soporte</h3>
              <label class="ticket-filter">
                <span class="small muted">Ver</span>
                <select id="ticket-filter" aria-label="Filtrar incidencias">
                  ${options(["Todas", ...TICKET_STATES], this._ticketFilter)}
                </select>
              </label>
            </div>
            <div class="panel-scroll stack" id="ticket-list"></div>
          </div>
        </div>
      </div>

      <dialog class="dialog" id="user-dialog">
        <form class="dialog-body" id="user-form" novalidate>
          <h3 id="user-dialog-title">Nuevo usuario</h3>
          <cl-field label="Nombre" name="nombre" type="text" placeholder="Nombre y apellidos" required></cl-field>
          <cl-field label="Correo electrónico" name="email" type="email" placeholder="nombre@ejemplo.com" autocomplete="email" required></cl-field>
          <div class="form-row">
            <label>Rol
              <select name="rol">${options(ROLES, "Usuario")}</select>
            </label>
            <label>Estado
              <select name="estado">${options(ESTADOS, "Activo")}</select>
            </label>
          </div>
          <p class="form-error" id="user-error" role="alert" hidden></p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-outline" data-close>Cancelar</button>
            <button type="submit" class="btn btn-primary" id="user-submit">Crear usuario</button>
          </div>
        </form>
      </dialog>

      <dialog class="dialog" id="ticket-dialog">
        <form class="dialog-body" id="ticket-form" novalidate>
          <h3 id="ticket-dialog-title">Gestionar incidencia</h3>
          <p class="small muted" id="ticket-summary"></p>
          <p id="ticket-description" class="muted"></p>
          <div class="form-row">
            <label>Estado
              <select name="estado">${options(TICKET_STATES, "Abierta")}</select>
            </label>
            <label>Prioridad
              <select name="prioridad">${options(TICKET_PRIORITIES, "Media")}</select>
            </label>
          </div>
          <p class="form-error" id="ticket-error" role="alert" hidden></p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-outline" data-ticket-close>Cancelar</button>
            <button type="submit" class="btn btn-primary" id="ticket-submit">Guardar cambios</button>
          </div>
        </form>
      </dialog>
    `;

    this.bindEvents();
    this.paintUsers();
    this.paintTickets();
  }

  signupBars(signups) {
    const max = Math.max(...signups.map((entry) => entry.valor), 1);
    return signups
      .map(
        (entry) => `
          <div class="chart-item">
            <b>${integer(entry.valor)}</b>
            <div class="chart-bar" style="height:${Math.max(4, (entry.valor / max) * 100)}%"></div>
            <span>${escapeHtml(entry.mes)}</span>
          </div>
        `
      )
      .join("");
  }

  bindEvents() {
    const dialog = this.querySelector("#user-dialog");
    const form = this.querySelector("#user-form");
    const ticketDialog = this.querySelector("#ticket-dialog");
    const ticketForm = this.querySelector("#ticket-form");

    this.querySelector("#user-new").addEventListener("click", () => this.openDialog());

    this.querySelector("#user-search").addEventListener("input", (event) => {
      this.paintUsers(event.currentTarget.value);
    });

    this.querySelector("#user-list").addEventListener("click", (event) => {
      const editButton = event.target.closest("[data-edit]");
      if (editButton) {
        this.handleEdit(editButton.dataset.edit);
        return;
      }

      const deleteButton = event.target.closest("[data-delete]");
      if (deleteButton) this.handleDelete(deleteButton.dataset.delete);
    });

    this.querySelector("[data-close]").addEventListener("click", () => dialog.close());

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });

    dialog.addEventListener("close", () => {
      this._editingId = null;
    });

    form.addEventListener("submit", (event) => {
      this.handleSubmit(event);
    });

    this.querySelector("#ticket-filter").addEventListener("change", (event) => {
      this.paintTickets(event.currentTarget.value);
    });

    this.querySelector("#ticket-list").addEventListener("click", (event) => {
      const button = event.target.closest("[data-ticket-edit]");
      if (button) this.openTicketDialog(button.dataset.ticketEdit);
    });

    this.querySelector("[data-ticket-close]").addEventListener("click", () => {
      ticketDialog.close();
    });

    ticketDialog.addEventListener("click", (event) => {
      if (event.target === ticketDialog) ticketDialog.close();
    });

    ticketDialog.addEventListener("close", () => {
      this._editingTicketId = null;
    });

    ticketForm.addEventListener("submit", (event) => {
      this.handleTicketSubmit(event);
    });
  }

  openDialog(user = null) {
    const dialog = this.querySelector("#user-dialog");
    const form = this.querySelector("#user-form");
    const title = this.querySelector("#user-dialog-title");
    const submit = this.querySelector("#user-submit");

    this._editingId = user?.id ?? null;
    fillUserForm(form, user);
    this.clearErrors();

    if (title) title.textContent = user ? "Editar usuario" : "Nuevo usuario";
    if (submit) {
      submit.textContent = user ? "Guardar cambios" : "Crear usuario";
      submit.disabled = false;
    }

    dialog.showModal();
    form.querySelector('cl-field[name="nombre"] input')?.focus();
  }

  handleEdit(userId) {
    const user = this._users.find((entry) => entry.id === userId);
    if (user) this.openDialog(user);
  }

  clearErrors() {
    const error = this.querySelector("#user-error");
    if (error) {
      error.hidden = true;
      error.textContent = "";
    }

    this.querySelectorAll("#user-form [aria-invalid]").forEach((control) => {
      control.removeAttribute("aria-invalid");
    });
  }

  showErrors(errors = {}) {
    const error = this.querySelector("#user-error");
    const messages = Object.values(errors).filter(Boolean);

    if (error) {
      error.textContent = messages.join(" · ") || "No se pudo guardar el usuario.";
      error.hidden = false;
    }

    const controls = {
      nombre: 'cl-field[name="nombre"] input',
      email: 'cl-field[name="email"] input',
      rol: 'select[name="rol"]',
      estado: 'select[name="estado"]',
    };

    Object.keys(errors).forEach((name) => {
      if (controls[name]) {
        this.querySelector(`#user-form ${controls[name]}`)?.setAttribute(
          "aria-invalid",
          "true"
        );
      }
    });
  }

  async handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const dialog = this.querySelector("#user-dialog");
    const submit = this.querySelector("#user-submit");
    const values = readUserForm(form);
    const { errors } = cleanUserInput(values, {
      users: this._users ?? [],
      currentId: this._editingId,
    });

    if (Object.keys(errors).length) {
      this.showErrors(errors);
      return;
    }

    this.clearErrors();
    if (submit) submit.disabled = true;

    const wasEditing = Boolean(this._editingId);
    const context = { sessionEmail: this._session?.email };

    try {
      if (this._editingId) {
        const updated = await updateUser(this._editingId, values, context);
        if (!updated) {
          this.showErrors({ general: "No se encontró el usuario." });
          return;
        }
      } else {
        await createUser(values, context);
      }

      await this.refresh();
      if (!this.isConnected) return;

      dialog.close();
      showToast(wasEditing ? "Usuario actualizado" : "Usuario creado");
    } catch (exception) {
      this.showErrors(
        exception.errors ?? { general: exception.message || "No se pudo guardar el usuario." }
      );
    } finally {
      if (submit) submit.disabled = false;
    }
  }

  async handleDelete(userId) {
    const user = this._users.find((entry) => entry.id === userId);
    if (!user || this._deleting.has(userId)) return;

    if (!window.confirm(`¿Eliminar al usuario ${user.nombre}?`)) return;

    this._deleting.add(userId);

    try {
      await deleteUser(userId, { sessionEmail: this._session?.email });
      await this.refresh();
      if (!this.isConnected) return;
      showToast("Usuario eliminado");
    } catch (exception) {
      showToast(exception.message || "No se pudo eliminar el usuario.");
    } finally {
      this._deleting.delete(userId);
    }
  }

  async refresh() {
    const data = await getAdminData();
    if (!this.isConnected) return;

    this._users = data.users;
    this._tickets = data.tickets;
    this.updateStats(data.stats);
    this.paintUsers();
    this.paintTickets();
  }

  updateStats(stats) {
    const setKpi = (id, value, detail) => {
      const node = this.querySelector(`#${id}`);
      if (!node) return;
      node.setAttribute("value", integer(value));
      if (detail !== undefined) node.setAttribute("detail", detail);
    };

    setKpi("kpi-users", stats.usuarios, `+${integer(stats.usuariosNuevos)} este mes`);
    setKpi("kpi-active", stats.activos, `${integer(stats.activosPct)} % del total`);
    setKpi("kpi-trips", stats.viajes, `+${integer(stats.viajesNuevos)} este mes`);
    setKpi("kpi-issues", stats.incidencias, `${integer(stats.incidenciasAlta)} de prioridad alta`);

    const count = this.querySelector("#users-count");
    if (count) count.textContent = `${integer(stats.usuarios)} registrados`;
  }

  paintUsers(filter = this._userFilter) {
    this._userFilter = filter;

    const body = this.querySelector("#user-list");
    if (!body) return;

    const term = String(filter ?? "")
      .trim()
      .toLocaleLowerCase("es");
    const matches = this._users.filter((user) =>
      `${user.nombre} ${user.email}`.toLocaleLowerCase("es").includes(term)
    );

    if (!matches.length) {
      body.innerHTML = '<tr><td colspan="5">Sin resultados</td></tr>';
      return;
    }

    body.innerHTML = matches
      .map(
        (user) => `
          <tr>
            <td>
              <b>${escapeHtml(user.nombre)}</b>
              <p class="muted">${escapeHtml(user.email)}</p>
            </td>
            <td>${escapeHtml(user.rol)}</td>
            <td><span class="tag ${user.estado === "Activo" ? "" : "tag-accent"}">${escapeHtml(user.estado)}</span></td>
            <td>${escapeHtml(user.alta)}</td>
            <td class="user-actions">
              <button type="button" class="btn btn-outline btn-small" data-edit="${escapeHtml(user.id)}">Editar</button>
              <button type="button" class="btn btn-danger btn-small" data-delete="${escapeHtml(user.id)}">Borrar</button>
            </td>
          </tr>
        `
      )
      .join("");
  }

  openTicketDialog(ticketId) {
    const ticket = this._tickets.find((entry) => entry.id === ticketId);
    if (!ticket) return;

    const dialog = this.querySelector("#ticket-dialog");
    const form = this.querySelector("#ticket-form");

    this._editingTicketId = ticket.id;
    form.querySelector('select[name="estado"]').value = ticket.estado;
    form.querySelector('select[name="prioridad"]').value = ticket.prioridad;

    const summary = this.querySelector("#ticket-summary");
    if (summary) {
      summary.textContent = `${ticket.id} · ${ticket.titulo} · ${ticket.autor}`;
    }

    const description = this.querySelector("#ticket-description");
    if (description) description.textContent = ticket.descripcion || "Sin descripción.";

    this.clearTicketErrors();
    dialog.showModal();
  }

  clearTicketErrors() {
    const error = this.querySelector("#ticket-error");
    if (error) {
      error.hidden = true;
      error.textContent = "";
    }

    this.querySelectorAll("#ticket-form [aria-invalid]").forEach((control) => {
      control.removeAttribute("aria-invalid");
    });
  }

  showTicketErrors(errors = {}) {
    const error = this.querySelector("#ticket-error");
    const messages = Object.values(errors).filter(Boolean);

    if (error) {
      error.textContent = messages.join(" · ") || "No se pudo actualizar la incidencia.";
      error.hidden = false;
    }

    Object.keys(errors).forEach((name) => {
      const control = this.querySelector(`#ticket-form [name="${name}"]`);
      control?.setAttribute("aria-invalid", "true");
    });
  }

  async handleTicketSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const dialog = this.querySelector("#ticket-dialog");
    const submit = this.querySelector("#ticket-submit");
    const values = {
      estado: form.querySelector('select[name="estado"]')?.value ?? "",
      prioridad: form.querySelector('select[name="prioridad"]')?.value ?? "",
    };

    this.clearTicketErrors();
    if (submit) submit.disabled = true;

    try {
      const updated = await updateTicket(this._editingTicketId, values);
      if (!updated) {
        this.showTicketErrors({ general: "No se encontró la incidencia." });
        return;
      }

      await this.refresh();
      if (!this.isConnected) return;

      dialog.close();
      showToast("Incidencia actualizada");
    } catch (exception) {
      this.showTicketErrors(
        exception.errors ?? {
          general: exception.message || "No se pudo actualizar la incidencia.",
        }
      );
    } finally {
      if (submit) submit.disabled = false;
    }
  }

  paintTickets(filter = this._ticketFilter) {
    this._ticketFilter = filter;

    const container = this.querySelector("#ticket-list");
    if (!container) return;

    const select = this.querySelector("#ticket-filter");
    if (select && select.value !== filter) select.value = filter;

    const matches = filterTickets(this._tickets ?? [], filter);

    if (!matches.length) {
      container.innerHTML = '<p class="empty">Sin incidencias con este filtro.</p>';
      return;
    }

    container.innerHTML = matches
      .map(
        (ticket) => `
          <div class="ticket">
            <div class="row">
              <b class="grow">${escapeHtml(ticket.titulo)}</b>
              <span class="tag ${ticket.prioridad === "Alta" ? "tag-danger" : ""}">${escapeHtml(ticket.prioridad)}</span>
            </div>
            <p class="muted">${escapeHtml(ticket.id)} · ${escapeHtml(ticket.estado)} · ${escapeHtml(ticket.autor)}</p>
            <button type="button" class="btn btn-outline btn-small" data-ticket-edit="${escapeHtml(ticket.id)}">Gestionar</button>
          </div>
        `
      )
      .join("");
  }
}

if (!customElements.get("admin-page")) {
  customElements.define("admin-page", AdminPage);
}
