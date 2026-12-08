import { escapeHtml } from "../../core/format.js";

function fieldValue(value) {
  return escapeHtml(value ?? "");
}

export function tripFormFields(trip = null) {
  return `
    <cl-field
      label="Nombre del viaje"
      name="nombre"
      type="text"
      placeholder="Picos de Europa"
      value="${fieldValue(trip?.nombre)}"
      required></cl-field>
    <cl-field
      label="Destino"
      name="destino"
      type="text"
      placeholder="Asturias y Cantabria"
      value="${fieldValue(trip?.destino)}"
      required></cl-field>
    <div class="form-row">
      <cl-field
        label="Fecha de inicio"
        name="inicio"
        type="date"
        value="${fieldValue(trip?.inicio)}"
        required></cl-field>
      <cl-field
        label="Fecha de fin (opcional)"
        name="fin"
        type="date"
        value="${fieldValue(trip?.fin)}"></cl-field>
    </div>
    <label>Notas (opcional)
      <textarea name="notas" rows="3" placeholder="Ruta prevista, campings, ideas…">${fieldValue(trip?.notas)}</textarea>
    </label>
  `;
}

function setFieldValue(form, name, value) {
  const field = form.querySelector(`[name="${name}"]`);
  if (field) field.value = value;
}

export function fillTripForm(form, trip = null, { defaultStart = "" } = {}) {
  if (!form) return;

  form.reset();
  setFieldValue(form, "nombre", trip?.nombre ?? "");
  setFieldValue(form, "destino", trip?.destino ?? "");
  setFieldValue(form, "inicio", trip?.inicio ?? defaultStart);
  setFieldValue(form, "fin", trip?.fin ?? "");
  setFieldValue(form, "notas", trip?.notas ?? "");
  syncTripEndDate(form);
}

export function readTripForm(form) {
  const value = (name) =>
    String(form.querySelector(`[name="${name}"]`)?.value ?? "").trim();

  return {
    nombre: value("nombre"),
    destino: value("destino"),
    inicio: value("inicio"),
    fin: value("fin"),
    notas: value("notas"),
  };
}

export function tripFormError({ nombre, destino, inicio, fin }) {
  if (!nombre || !destino || !inicio) {
    return "Completa el nombre, el destino y la fecha de inicio.";
  }

  if (fin && fin < inicio) {
    return "La fecha de fin no puede ser anterior al inicio.";
  }

  return "";
}

export function syncTripEndDate(form) {
  const start = form.querySelector('cl-field[name="inicio"] input')?.value ?? "";
  const end = form.querySelector('cl-field[name="fin"] input');

  if (!end) return;

  end.min = start;

  if (end.value && start && end.value < start) {
    end.value = "";
  }
}
