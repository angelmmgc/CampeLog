import { escapeHtml } from "../../core/format.js";

function fieldValue(value) {
  return escapeHtml(value ?? "");
}

export function maintenanceFormFields(item = null) {
  const done = item?.estado === "Hecho";

  return `
    <cl-field
      label="Tipo de mantenimiento"
      name="tipo"
      type="text"
      placeholder="Cambio de aceite y filtro"
      value="${fieldValue(item?.tipo)}"
      required></cl-field>
    <div class="form-row">
      <cl-field
        label="Fecha (opcional)"
        name="fecha"
        type="date"
        value="${fieldValue(item?.fecha)}"></cl-field>
      <cl-field
        label="Kilometraje (opcional)"
        name="km"
        type="number"
        min="0"
        step="1"
        inputmode="numeric"
        placeholder="85000"
        value="${item?.km != null ? fieldValue(item.km) : ""}"></cl-field>
    </div>
    <label>Estado
      <select name="estado">
        <option value="Pendiente"${done ? "" : " selected"}>Pendiente</option>
        <option value="Hecho"${done ? " selected" : ""}>Hecho</option>
      </select>
    </label>
    <div class="form-row">
      <cl-field
        label="Taller (opcional)"
        name="taller"
        type="text"
        placeholder="Taller Hnos. Pérez"
        value="${fieldValue(item?.taller)}"></cl-field>
      <cl-field
        label="Coste (opcional)"
        name="coste"
        type="number"
        min="0"
        step="0.01"
        inputmode="decimal"
        placeholder="0"
        value="${item?.coste ? fieldValue(item.coste) : ""}"></cl-field>
    </div>
    <label>Notas (opcional)
      <textarea name="notas" rows="3" placeholder="Detalles del taller, referencias…">${fieldValue(item?.notas)}</textarea>
    </label>
  `;
}

function setFieldValue(form, name, value) {
  const field = form.querySelector(`[name="${name}"]`);
  if (field) field.value = value;
}

export function fillMaintenanceForm(form, item = null) {
  if (!form) return;

  form.reset();
  setFieldValue(form, "tipo", item?.tipo ?? "");
  setFieldValue(form, "fecha", item?.fecha ?? "");
  setFieldValue(form, "km", item?.km != null ? String(item.km) : "");
  setFieldValue(form, "estado", item?.estado ?? "Pendiente");
  setFieldValue(form, "taller", item?.taller ?? "");
  setFieldValue(form, "coste", item?.coste ? String(item.coste) : "");
  setFieldValue(form, "notas", item?.notas ?? "");
}

export function readMaintenanceForm(form) {
  const value = (name) =>
    String(form.querySelector(`[name="${name}"]`)?.value ?? "").trim();

  return {
    tipo: value("tipo"),
    fecha: value("fecha"),
    km: value("km"),
    estado: value("estado"),
    taller: value("taller"),
    coste: value("coste"),
    notas: value("notas"),
  };
}

export function maintenanceFormError({ tipo, fecha, km, coste }) {
  if (!tipo) {
    return "Indica el tipo de mantenimiento.";
  }

  if (fecha && !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return "La fecha del mantenimiento no es válida.";
  }

  if (km !== "" && (Number.isNaN(Number(km)) || Number(km) < 0)) {
    return "El kilometraje debe ser un número igual o mayor que cero.";
  }

  if (coste !== "" && (Number.isNaN(Number(coste)) || Number(coste) < 0)) {
    return "El coste debe ser un número igual o mayor que cero.";
  }

  return "";
}
