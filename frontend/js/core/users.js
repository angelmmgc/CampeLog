export const ROLES = ["Administrador", "Usuario"];
export const ESTADOS = ["Activo", "Pendiente", "Inactivo"];

export class UserValidationError extends Error {
  constructor(errors = {}) {
    super(Object.values(errors).find(Boolean) || "Datos de usuario no válidos.");
    this.name = "UserValidationError";
    this.errors = errors;
  }
}

export function normalizeEmail(value) {
  return String(value ?? "").trim().toLocaleLowerCase("es");
}

export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(value));
}

export function countAdmins(users) {
  return (users ?? []).filter((user) => user.rol === "Administrador").length;
}

export function cleanUserInput(input = {}, { users = [], currentId = null } = {}) {
  const nombre = String(input.nombre ?? "").trim().replace(/\s+/g, " ");
  const email = normalizeEmail(input.email);
  const rol = String(input.rol ?? "").trim();
  const estado = String(input.estado ?? "").trim();
  const errors = {};

  if (!nombre) {
    errors.nombre = "Indica el nombre del usuario.";
  }

  if (!isValidEmail(email)) {
    errors.email = "Introduce un correo electrónico válido.";
  } else if (
    users.some(
      (user) => user.id !== currentId && normalizeEmail(user.email) === email
    )
  ) {
    errors.email = "Ya existe un usuario con ese correo.";
  }

  if (!ROLES.includes(rol)) {
    errors.rol = "El rol no es válido.";
  }

  if (!ESTADOS.includes(estado)) {
    errors.estado = "El estado no es válido.";
  }

  return { value: { nombre, email, rol, estado }, errors };
}

export function validateUserDeletion(
  user,
  { users = [], sessionEmail = "" } = {}
) {
  const errors = {};
  const email = normalizeEmail(user.email);

  if (email && email === normalizeEmail(sessionEmail)) {
    errors.email = "No puedes eliminar tu propia cuenta.";
  }

  if (user.rol === "Administrador" && countAdmins(users) <= 1) {
    errors.rol = "Debe quedar al menos un administrador.";
  }

  return errors;
}

export function validateUserUpdate(
  user,
  clean,
  { users = [], sessionEmail = "" } = {}
) {
  const errors = { ...clean.errors };

  if (
    user.rol === "Administrador" &&
    clean.value.rol !== "Administrador" &&
    countAdmins(users) <= 1
  ) {
    errors.rol = "Debe quedar al menos un administrador.";
  }

  if (
    normalizeEmail(user.email) === normalizeEmail(sessionEmail) &&
    user.rol === "Administrador" &&
    clean.value.rol !== "Administrador"
  ) {
    errors.rol = "No puedes cambiar tu propio rol de administrador.";
  }

  return errors;
}
