import { daysUntilDate, formatDateRange, formatKm } from "./format.js";

export const MAINTENANCE_STATES = ["Pendiente", "Hecho"];

function numericKm(item) {
  if (item?.km == null || item.km === "") return null;

  const value = Number(item.km);
  return Number.isFinite(value) ? value : null;
}

function hasDate(item) {
  return Boolean(item?.fecha);
}

export function isDone(item) {
  return item?.estado === "Hecho";
}

export function sortMaintenance(items = []) {
  const pending = [];
  const done = [];

  for (const item of items) {
    (isDone(item) ? done : pending).push(item);
  }

  pending.sort((first, second) => {
    const firstKm = numericKm(first);
    const secondKm = numericKm(second);

    if (firstKm != null && secondKm != null) return firstKm - secondKm;
    if (firstKm != null) return -1;
    if (secondKm != null) return 1;

    if (hasDate(first) && hasDate(second)) {
      return String(first.fecha).localeCompare(String(second.fecha));
    }
    if (hasDate(first)) return -1;
    if (hasDate(second)) return 1;

    return String(first.tipo ?? "").localeCompare(String(second.tipo ?? ""), "es");
  });

  done.sort((first, second) => {
    const firstKm = numericKm(first);
    const secondKm = numericKm(second);

    if (firstKm != null && secondKm != null) return secondKm - firstKm;
    if (firstKm != null) return -1;
    if (secondKm != null) return 1;

    if (hasDate(first) && hasDate(second)) {
      return String(second.fecha).localeCompare(String(first.fecha));
    }
    if (hasDate(first)) return -1;
    if (hasDate(second)) return 1;

    return String(first.tipo ?? "").localeCompare(String(second.tipo ?? ""), "es");
  });

  return [...pending, ...done];
}

export function maintenanceWhenLabel(item) {
  const km = numericKm(item);
  const done = isDone(item);

  if (km != null) {
    return done ? `Hecho · ${formatKm(km)} km` : `A ${formatKm(km)} km`;
  }

  if (hasDate(item)) {
    const date = formatDateRange(item.fecha, item.fecha);
    return done ? `Hecho · ${date}` : date;
  }

  return "Sin programar";
}

function daysUntil(isoDate) {
  return daysUntilDate(isoDate);
}

export function maintenanceDueLabel(item, kmActual = 0) {
  const km = numericKm(item);

  if (km != null) {
    const remaining = Math.round(km - (Number(kmActual) || 0));
    if (remaining > 0) return `en ${formatKm(remaining)} km`;
    if (remaining === 0) return "ahora";
    return `vencida hace ${formatKm(Math.abs(remaining))} km`;
  }

  const days = daysUntil(item?.fecha);
  if (days == null) return "sin programar";
  if (days > 1) return `en ${days} días`;
  if (days === 1) return "mañana";
  if (days === 0) return "hoy";
  if (days === -1) return "vencida ayer";
  return `vencida hace ${Math.abs(days)} días`;
}

export function isMaintenanceOverdue(item, kmActual = 0) {
  const km = numericKm(item);
  if (km != null) return km <= (Number(kmActual) || 0);

  const days = daysUntil(item?.fecha);
  return days != null && days <= 0;
}

export function nextKmMaintenance(items = []) {
  return (
    items
      .filter((item) => !isDone(item) && numericKm(item) != null)
      .sort((first, second) => numericKm(first) - numericKm(second))[0] ?? null
  );
}

export function maintenanceAlerts(items = [], kmActual = 0) {
  return items
    .filter((item) => !isDone(item) && (numericKm(item) != null || hasDate(item)))
    .map((item) => {
      const km = numericKm(item);
      const days = daysUntil(item.fecha);
      const overdue =
        km != null
          ? km <= (Number(kmActual) || 0)
          : days != null && days <= 0;

      return {
        icon: km != null ? "wrench" : "calendar",
        titulo: item.tipo,
        detalle: maintenanceDueLabel(item, kmActual),
        route: "#/mantenimiento",
        accent: overdue,
        _overdue: overdue,
        _km: km,
        _days: km == null ? days : null,
      };
    })
    .sort((first, second) => {
      if (first._overdue !== second._overdue) return first._overdue ? -1 : 1;
      if (first._km != null && second._km != null) return first._km - second._km;
      if (first._km != null) return -1;
      if (second._km != null) return 1;
      return (first._days ?? Infinity) - (second._days ?? Infinity);
    })
    .map(({ _overdue, _km, _days, ...alert }) => alert);
}
