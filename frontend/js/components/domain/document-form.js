import { DOCUMENT_TYPES } from "../../core/documents.js";
import { escapeHtml } from "../../core/format.js";

function options(selected) {
  return DOCUMENT_TYPES.map(
    (type) =>
      `<option value="${escapeHtml(type)}"${type === selected ? " selected" : ""}>${escapeHtml(type)}</option>`
  ).join("");
}

export function documentFormFields(document = null) {
  return `
    <cl-field
      label="Nombre"
      name="nombre"
      type="text"
      placeholder="ITV, Seguro, Permiso de circulación…"
      value="${escapeHtml(document?.nombre ?? "")}"
      required></cl-field>
    <label>Tipo
      <select name="tipo">${options(document?.tipo ?? "Otro")}</select>
    </label>
    <cl-field
      label="Fecha de vencimiento"
      name="vence"
      type="date"
      value="${escapeHtml(document?.vence ?? "")}"
      required></cl-field>
    <label>Notas (opcional)
      <textarea name="notas" rows="3" placeholder="Número de póliza, centro de ITV, observaciones…">${escapeHtml(document?.notas ?? "")}</textarea>
    </label>
  `;
}

function setFieldValue(form, name, value) {
  const input = form.querySelector(`[name="${name}"]`);
  if (input) input.value = value;
}

export function fillDocumentForm(form, document = null) {
  if (!form) return;

  form.reset();
  setFieldValue(form, "nombre", document?.nombre ?? "");
  setFieldValue(form, "tipo", document?.tipo ?? "Otro");
  setFieldValue(form, "vence", document?.vence ?? "");
  setFieldValue(form, "notas", document?.notas ?? "");
}

export function readDocumentForm(form) {
  const value = (name) =>
    String(form.querySelector(`[name="${name}"]`)?.value ?? "").trim();

  return {
    nombre: value("nombre"),
    tipo: DOCUMENT_TYPES.includes(value("tipo")) ? value("tipo") : "Otro",
    vence: value("vence"),
    notas: value("notas"),
  };
}

export function documentFormError({ nombre, vence }) {
  if (!nombre) {
    return "Indica el nombre del documento.";
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(vence)) {
    return "La fecha de vencimiento no es válida.";
  }

  return "";
}
