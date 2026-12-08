import { formatDateRange, formatKm } from "./format.js";

export const BREAKDOWN_STATES = ["Abierta", "Reparada"];

function numericKm(item) {
  if (item?.km == null || item.km === "") return null;

  const value = Number(item.km);
  return Number.isFinite(value) ? value : null;
}

function dateValue(item) {
  return String(item?.fecha ?? "").trim() || null;
}

export function isRepaired(item) {
  return item?.estado === "Reparada";
}

export function isOpen(item) {
  return !isRepaired(item);
}

export function sortBreakdowns(items = []) {
  return [...items].sort((first, second) => {
    const firstRepaired = isRepaired(first);
    const secondRepaired = isRepaired(second);

    if (firstRepaired !== secondRepaired) return firstRepaired ? 1 : -1;

    const firstDate = dateValue(first);
    const secondDate = dateValue(second);

    if (firstDate && secondDate) {
      const byDate = secondDate.localeCompare(firstDate);
      if (byDate !== 0) return byDate;
    } else if (firstDate) {
      return -1;
    } else if (secondDate) {
      return 1;
    }

    const firstKm = numericKm(first);
    const secondKm = numericKm(second);

    if (firstKm != null && secondKm != null) return secondKm - firstKm;
    if (firstKm != null) return -1;
    if (secondKm != null) return 1;

    return String(first.desc ?? "").localeCompare(
      String(second.desc ?? ""),
      "es"
    );
  });
}

export function breakdownWhenLabel(item) {
  const date = item?.fecha
    ? formatDateRange(item.fecha, item.fecha)
    : "Sin fecha";
  const km = numericKm(item);

  return km != null ? `${date} · ${formatKm(km)} km` : date;
}

export function breakdownAlerts(items = []) {
  return sortBreakdowns(items)
    .filter(isOpen)
    .map((item) => ({
      icon: "alert",
      titulo: item.desc,
      detalle: `Abierta · ${breakdownWhenLabel(item)}`,
      route: "#/averias",
      accent: true,
    }));
}
