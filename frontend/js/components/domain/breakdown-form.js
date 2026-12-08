import { escapeHtml, todayIso } from "../../core/format.js";

function fieldValue(value) {
  return escapeHtml(value ?? "");
}

export function breakdownFormFields(item = null) {
  const repaired = item?.estado === "Reparada";
  const date = item?.fecha ?? todayIso();

  return `
    <cl-field
      label="Descripción"
      name="desc"
      type="text"
      placeholder="Fallo bomba de agua"
      value="${fieldValue(item?.desc)}"
      required></cl-field>
    <div class="form-row">
      <cl-field
        label="Fecha"
        name="fecha"
        type="date"
        value="${fieldValue(date)}"
        required></cl-field>
      <cl-field
        label="Kilometraje (opcional)"
        name="km"
        type="number"
        min="0"
        step="1"
        inputmode="numeric"
        placeholder="84000"
        value="${item?.km != null ? fieldValue(item.km) : ""}"></cl-field>
    </div>
    <label>Estado
      <select name="estado">
        <option value="Abierta"${repaired ? "" : " selected"}>Abierta</option>
        <option value="Reparada"${repaired ? " selected" : ""}>Reparada</option>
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
      <textarea name="notas" rows="3" placeholder="Síntomas, piezas cambiadas, referencias…">${fieldValue(item?.notas)}</textarea>
    </label>
  `;
}

function setFieldValue(form, name, value) {
  const field = form.querySelector(`[name="${name}"]`);
  if (field) field.value = value;
}

export function fillBreakdownForm(form, item = null) {
  if (!form) return;

  form.reset();
  setFieldValue(form, "desc", item?.desc ?? "");
  setFieldValue(form, "fecha", item?.fecha ?? todayIso());
  setFieldValue(form, "km", item?.km != null ? String(item.km) : "");
  setFieldValue(form, "estado", item?.estado ?? "Abierta");
  setFieldValue(form, "taller", item?.taller ?? "");
  setFieldValue(form, "coste", item?.coste ? String(item.coste) : "");
  setFieldValue(form, "notas", item?.notas ?? "");
}

export function readBreakdownForm(form) {
  const value = (name) =>
    String(form.querySelector(`[name="${name}"]`)?.value ?? "").trim();

  return {
    desc: value("desc"),
    fecha: value("fecha"),
    km: value("km"),
    estado: value("estado"),
    taller: value("taller"),
    coste: value("coste"),
    notas: value("notas"),
  };
}

export function breakdownFormError({ desc, fecha, km, coste }) {
  if (!desc) {
    return "Indica la descripción de la avería.";
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return "La fecha de la avería no es válida.";
  }

  if (km !== "" && (Number.isNaN(Number(km)) || Number(km) < 0)) {
    return "El kilometraje debe ser un número igual o mayor que cero.";
  }

  if (coste !== "" && (Number.isNaN(Number(coste)) || Number(coste) < 0)) {
    return "El coste debe ser un número igual o mayor que cero.";
  }

  return "";
}
