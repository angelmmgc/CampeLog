import "../../components/field.js";
import {
  getPendingUser,
  homePath,
  isAuthenticated,
  login,
} from "../../core/auth.js";
import { escapeHtml } from "../../core/format.js";

class LoginPage extends HTMLElement {
  connectedCallback() {
    if (isAuthenticated()) {
      window.location.replace(`app.html#${homePath()}`);
      return;
    }

    const pending = getPendingUser();
    const registered = new URLSearchParams(window.location.search).get("registrado") === "1";

    this.innerHTML = `
      <div class="login-layout">
        <div class="login-brand">
          <p class="logo">CamperLog</p>
          <p class="muted">Tu autocaravana, al día.</p>
        </div>
        <form id="login-form" class="login-form">
          <h2>Iniciar sesión</h2>
          <p class="notice" id="login-notice" ${registered ? "" : "hidden"}>Cuenta creada correctamente. Ya puedes iniciar sesión.</p>
          <cl-field label="Correo electrónico" name="email" type="email" placeholder="nombre@ejemplo.com" autocomplete="username" value="${escapeHtml(pending?.email ?? "")}" required></cl-field>
          <cl-field label="Contraseña" name="password" type="password" placeholder="Contraseña" autocomplete="current-password" minlength="4" required></cl-field>
          <p class="form-error" id="login-error" role="alert" hidden></p>
          <button type="submit" class="btn btn-primary full">Entrar</button>
          <p class="auth-switch">¿No tienes cuenta? <a class="auth-link" href="index.html#/registro">Crear una cuenta</a></p>
          <a class="text-link" href="index.html">Volver al inicio</a>
          <p class="demo-note small muted">Maqueta: usa un correo registrado y cualquier contraseña.</p>
        </form>
      </div>
    `;

    this.querySelector("#login-form").addEventListener("submit", (event) => {
      this.handleSubmit(event);
    });
  }

  async handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const email = form.querySelector('[name="email"]')?.value.trim() ?? "";
    const password = form.querySelector('[name="password"]')?.value ?? "";
    const error = this.querySelector("#login-error");
    const button = form.querySelector('button[type="submit"]');

    error.hidden = true;
    button.disabled = true;
    button.textContent = "Entrando…";

    try {
      await login(email, password);
      window.location.replace(`app.html#${homePath()}`);
    } catch (exception) {
      error.textContent = exception.message || "No se pudo iniciar sesión.";
      error.hidden = false;
      button.disabled = false;
      button.textContent = "Entrar";
    }
  }
}

if (!customElements.get("login-page")) {
  customElements.define("login-page", LoginPage);
}
