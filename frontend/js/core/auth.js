import { findUserByEmail } from "../data/services.js";

const SESSION_KEY = "camperlog.session";
const PENDING_KEY = "camperlog.pendingUser";

function wait(ms = 260) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // La maqueta sigue funcionando aunque el almacenamiento esté bloqueado.
  }
}

function removeItem(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Sin persistencia disponible.
  }
}

function emitSession(session) {
  window.dispatchEvent(new CustomEvent("camperlog:session", { detail: session }));
}

export function getSession() {
  const session = readJson(SESSION_KEY);
  if (!session) return null;
  if (session.rol) return session;

  const user = findUserByEmail(session.email);
  const migrated = { ...session, rol: user?.rol ?? "Usuario" };
  writeJson(SESSION_KEY, migrated);
  return migrated;
}

export function isAuthenticated() {
  return Boolean(getSession());
}

export function isAdmin() {
  return getSession()?.rol === "Administrador";
}

export function homePath() {
  return isAdmin() ? "/inicio" : "/viajes";
}

export function guardAdminRoute() {
  if (isAdmin()) return true;
  window.location.replace(`#${homePath()}`);
  return false;
}

export async function login(email, password) {
  if (!email || !password) {
    throw new Error("Introduce tu correo y tu contraseña.");
  }

  await wait();

  const user = findUserByEmail(email);
  if (!user) {
    throw new Error("Ese correo no está registrado. Crea una cuenta antes de entrar.");
  }

  const session = {
    name: user.nombre,
    email,
    rol: user.rol,
    since: new Date().toISOString(),
  };

  writeJson(SESSION_KEY, session);
  removeItem(PENDING_KEY);
  emitSession(session);
  return session;
}

export function updateSession(patch) {
  const current = getSession();
  if (!current) return null;

  const session = { ...current, ...patch };
  writeJson(SESSION_KEY, session);
  emitSession(session);
  return session;
}

export function logout() {
  removeItem(SESSION_KEY);
  emitSession(null);
}

export function savePendingUser(user) {
  writeJson(PENDING_KEY, user);
}

export function getPendingUser() {
  return readJson(PENDING_KEY);
}

export function requireAuth(redirect = "login.html") {
  if (isAuthenticated()) return true;
  window.location.replace(redirect);
  return false;
}
