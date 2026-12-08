export const VEHICLE_FIELDS = [
  {
    key: "brand",
    label: "Marca",
    placeholder: "Fiat",
    required: true,
  },
  {
    key: "model",
    label: "Modelo",
    placeholder: "Ducato Adria Coral",
    required: true,
  },
  {
    key: "plate",
    label: "Matrícula",
    placeholder: "1234 LMN",
    required: true,
  },
  {
    key: "year",
    label: "Año",
    type: "number",
    min: "1900",
    max: "2100",
    step: "1",
    inputmode: "numeric",
    placeholder: "2019",
  },
  {
    key: "dimensions",
    label: "Dimensiones",
    placeholder: "6,99 × 2,30 × 2,90 m",
  },
  {
    key: "maxWeight",
    label: "Peso máximo (MMA)",
    placeholder: "3.500 kg",
  },
];

export function vehicleFacts(vehicle = {}) {
  const facts = {};

  for (const field of VEHICLE_FIELDS) {
    const value = String(vehicle?.[field.key] ?? "").trim();
    if (value) facts[field.label] = value;
  }

  return facts;
}
