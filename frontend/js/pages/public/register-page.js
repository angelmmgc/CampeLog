import "../../components/field.js";
import { savePendingUser } from "../../core/auth.js";
import { createUser } from "../../data/services.js";

class RegisterPage extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="login-layout register-layout">
        <div class="login-brand">
          <p class="logo">CamperLog</p>
          <p class="small muted">Crea tu cuenta y lleva al día tu autocaravana.</p>
        </div>
        <form id="register-form" class="login-form">
          <h2>Crear cuenta</h2>
          <cl-field label="Nombre y apellidos" name="nombre" type="text" placeholder="Ángel Martín" autocomplete="name" required></cl-field>
          <cl-field label="Correo electrónico" name="email" type="email" placeholder="nombre@ejemplo.com" autocomplete="email" required></cl-field>
          <cl-field label="Contraseña" name="password" type="password" placeholder="Mínimo 4 caracteres" autocomplete="new-password" minlength="4" required></cl-field>
          <cl-field label="Repetir contraseña" name="password2" type="password" placeholder="Repite la contraseña" autocomplete="new-password" minlength="4" required></cl-field>
          <p class="form-error" id="register-error" role="alert" hidden></p>
          <button type="submit" class="btn btn-primary full">Crear cuenta</button>
          <p class="auth-switch">¿Ya tienes cuenta? <a class="auth-link" href="login.html">Iniciar sesión</a></p>
          <a class="text-link" href="#/">Volver al inicio</a>
        </form>
      </div>
    `;

    this.querySelector("#register-form").addEventListener("submit", (event) => {
      this.handleSubmit(event);
    });
  }

  async handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const value = (name) => form.querySelector(`[name="${name}"]`)?.value.trim() ?? "";
    const nombre = value("nombre");
    const email = value("email");
    const password = value("password");
    const password2 = value("password2");
    const error = this.querySelector("#register-error");
    const button = form.querySelector('button[type="submit"]');

    if (password !== password2) {
      error.textContent = "Las contraseñas no coinciden.";
      error.hidden = false;
      form.querySelector('[name="password2"]')?.focus();
      return;
    }

    error.hidden = true;
    button.disabled = true;
    button.textContent = "Creando cuenta…";

    try {
      await createUser({
        nombre,
        email,
        rol: "Usuario",
        estado: "Activo",
      });

      savePendingUser({ name: nombre, email });
      window.location.assign("login.html?registrado=1");
    } catch (exception) {
      const message =
        (exception.errors && Object.values(exception.errors).find(Boolean)) ||
        exception.message ||
        "No se pudo crear la cuenta.";

      error.textContent = message;
      error.hidden = false;
      button.disabled = false;
      button.textContent = "Crear cuenta";
    }
  }
}

if (!customElements.get("register-page")) {
  customElements.define("register-page", RegisterPage);
}
