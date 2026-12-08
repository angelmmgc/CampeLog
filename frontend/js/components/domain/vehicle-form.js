import { VEHICLE_FIELDS } from "../../core/vehicle.js";
import { escapeHtml } from "../../core/format.js";

function field(field, vehicle) {
  const attributes = [
    `label="${escapeHtml(field.label)}"`,
    `name="${field.key}"`,
    `type="${field.type ?? "text"}"`,
    field.placeholder
      ? `placeholder="${escapeHtml(field.placeholder)}"`
      : "",
    `value="${escapeHtml(vehicle?.[field.key] ?? "")}"`,
    field.required ? "required" : "",
    field.min ? `min="${field.min}"` : "",
    field.max ? `max="${field.max}"` : "",
    field.step ? `step="${field.step}"` : "",
    field.inputmode ? `inputmode="${field.inputmode}"` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return `<cl-field ${attributes}></cl-field>`;
}

export function vehicleFormFields(vehicle = null) {
  const rows = [];

  for (let index = 0; index < VEHICLE_FIELDS.length; index += 2) {
    const pair = VEHICLE_FIELDS.slice(index, index + 2)
      .map((entry) => field(entry, vehicle))
      .join("");
    rows.push(`<div class="form-row">${pair}</div>`);
  }

  return rows.join("");
}

function setFieldValue(form, name, value) {
  const input = form.querySelector(`[name="${name}"]`);
  if (input) input.value = value;
}

export function fillVehicleForm(form, vehicle = null) {
  if (!form) return;

  form.reset();

  for (const field of VEHICLE_FIELDS) {
    setFieldValue(form, field.key, vehicle?.[field.key] ?? "");
  }
}

export function readVehicleForm(form) {
  const values = {};

  for (const field of VEHICLE_FIELDS) {
    values[field.key] = String(
      form.querySelector(`[name="${field.key}"]`)?.value ?? ""
    ).trim();
  }

  return values;
}

export function vehicleFormError({ brand, model, plate, year }) {
  if (!brand) {
    return "Indica la marca del vehículo.";
  }

  if (!model) {
    return "Indica el modelo del vehículo.";
  }

  if (!plate) {
    return "Indica la matrícula del vehículo.";
  }

  if (year && !/^\d{4}$/.test(year)) {
    return "El año debe tener cuatro cifras.";
  }

  return "";
}
