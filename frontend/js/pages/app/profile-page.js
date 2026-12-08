import "../../components/field.js";
import { getSession, logout, updateSession } from "../../core/auth.js";
import { escapeHtml } from "../../core/format.js";
import { createTicket, findUserByEmail, updateUser } from "../../data/services.js";

class ProfilePage extends HTMLElement {
  connectedCallback() {
    const session = getSession() ?? { name: "", email: "" };
    const user = findUserByEmail(session.email);

    this._session = session;
    this._user = user;

    this.innerHTML = `
      <header class="page-head">
        <p class="small muted">Cuenta</p>
        <h2>Perfil y ajustes</h2>
      </header>

      <div class="settings-grid">
        <form id="profile-form" class="settings-section">
          <h3>Datos personales</h3>
          <cl-field label="Nombre" name="nombre" type="text" autocomplete="name" value="${escapeHtml(session.name)}" required></cl-field>
          <cl-field label="Correo electrónico" name="email" type="email" autocomplete="email" value="${escapeHtml(session.email)}" required></cl-field>
          <button class="btn btn-primary" id="profile-save" type="submit">Guardar cambios</button>
          <p class="form-error" id="profile-error" role="alert" hidden></p>
          <p class="small muted profile-result" id="profile-result" role="status"></p>
          ${user ? "" : '<p class="small muted">Tu sesión no está vinculada a un usuario registrado; los cambios se guardarán solo en esta sesión.</p>'}
        </form>

        <div class="settings-section">
          <h3>Preferencias</h3>
          <label class="toggle-row"><span>Registro GPS</span><input type="checkbox" checked></label>
          <label class="toggle-row"><span>Avisos de documentación</span><input type="checkbox" checked></label>
          <label class="toggle-row"><span>Avisos de mantenimiento</span><input type="checkbox" checked></label>
          <hr>
          <button class="btn btn-danger" id="logout-btn">Cerrar sesión</button>
        </div>

        <form id="ticket-form" class="settings-section" novalidate>
          <h3>Contactar con soporte</h3>
          <cl-field label="Título de la incidencia" name="titulo" type="text" placeholder="Describe el problema en una frase" required></cl-field>
          <label>Descripción (opcional)
            <textarea name="descripcion" rows="3" placeholder="Cuéntanos qué ha pasado y cuándo…"></textarea>
          </label>
          <button class="btn btn-outline" id="ticket-submit" type="submit">Enviar incidencia</button>
          <p class="form-error" id="ticket-error" role="alert" hidden></p>
          <p class="small muted profile-result" id="ticket-result" role="status"></p>
        </form>
      </div>
    `;

    this.querySelector("#profile-form").addEventListener("submit", (event) => {
      this.save(event);
    });

    this.querySelector("#ticket-form").addEventListener("submit", (event) => {
      this.createSupportTicket(event);
    });

    this.querySelector("#logout-btn").addEventListener("click", () => {
      logout();
      window.location.replace("index.html");
    });
  }

  async save(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const name = form.querySelector('input[name="nombre"]')?.value.trim() ?? "";
    const email = form.querySelector('input[name="email"]')?.value.trim() ?? "";
    const error = this.querySelector("#profile-error");
    const result = this.querySelector("#profile-result");
    const button = form.querySelector("#profile-save");

    error.hidden = true;
    error.textContent = "";
    result.textContent = "";

    if (!name || !email) {
      this.showError(error, "Completa tu nombre y tu correo electrónico.");
      return;
    }

    button.disabled = true;
    button.textContent = "Guardando…";

    try {
      const current = findUserByEmail(this._session?.email ?? "");

      if (current) {
        const updated = await updateUser(
          current.id,
          { nombre: name, email },
          { sessionEmail: this._session?.email }
        );

        if (!updated) {
          this.showError(error, "No se encontró tu usuario.");
          return;
        }

        updateSession({ name: updated.nombre, email: updated.email });
        this._session = getSession();
        this._user = updated;
        result.textContent = "Cambios guardados.";
      } else {
        updateSession({ name, email });
        this._session = getSession();
        result.textContent = "Cambios guardados en esta sesión.";
      }

      error.hidden = true;
    } catch (exception) {
      const message =
        (exception.errors && Object.values(exception.errors).find(Boolean)) ||
        exception.message ||
        "No se pudieron guardar los cambios.";
      this.showError(error, message);
    } finally {
      button.disabled = false;
      button.textContent = "Guardar cambios";
    }
  }

  async createSupportTicket(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const titulo = form.querySelector('input[name="titulo"]')?.value.trim() ?? "";
    const descripcion =
      form.querySelector('textarea[name="descripcion"]')?.value.trim() ?? "";
    const error = this.querySelector("#ticket-error");
    const result = this.querySelector("#ticket-result");
    const button = form.querySelector("#ticket-submit");

    error.hidden = true;
    error.textContent = "";
    result.textContent = "";

    if (!titulo) {
      this.showError(error, "Indica el título de la incidencia.");
      return;
    }

    button.disabled = true;
    button.textContent = "Enviando…";

    try {
      const ticket = await createTicket(
        { titulo, descripcion },
        { sessionEmail: this._session?.email }
      );

      form.reset();
      result.textContent = `Incidencia ${ticket.id} enviada.`;
    } catch (exception) {
      const message =
        (exception.errors && Object.values(exception.errors).find(Boolean)) ||
        exception.message ||
        "No se pudo enviar la incidencia.";
      this.showError(error, message);
    } finally {
      button.disabled = false;
      button.textContent = "Enviar incidencia";
    }
  }

  showError(node, message) {
    node.textContent = message;
    node.hidden = false;
  }
}

if (!customElements.get("profile-page")) {
  customElements.define("profile-page", ProfilePage);
}
