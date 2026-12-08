const API_BASE = "/api";

/**
 * Cliente HTTP mínimo para la futura API.
 * Los servicios mock actuales no lo usan todavía, pero las páginas podrán
 * sustituir sus imports por llamadas a este módulo sin cambiar la interfaz.
 */
export async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`Error ${response.status} al llamar a ${path}`);
  }

  if (response.status === 204) return null;
  return response.json();
}
