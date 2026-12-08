const numberFormatter = new Intl.NumberFormat("es-ES");
const decimalFormatter = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const currencyFormatter = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const shortDateFormatter = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
});
const monthYearFormatter = new Intl.DateTimeFormat("es-ES", {
  month: "short",
  year: "numeric",
});
const longDateFormatter = new Intl.DateTimeFormat("es-ES", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
const timeFormatter = new Intl.DateTimeFormat("es-ES", {
  hour: "2-digit",
  minute: "2-digit",
});

function pad2(value) {
  return String(value).padStart(2, "0");
}

function cleanMonth(value) {
  return value.replace(/\.$/, "");
}

export function integer(value) {
  return numberFormatter.format(Number(value) || 0);
}

export function decimalKm(value) {
  return decimalFormatter.format(Number(value) || 0);
}

export function formatKm(value) {
  const number = Number(value) || 0;
  return Number.isInteger(number) ? integer(number) : decimalKm(number);
}

export function euro(value) {
  return currencyFormatter.format(Number(value) || 0);
}

export function capitalize(value) {
  const text = String(value ?? "");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function monthName(date = new Date()) {
  return cleanMonth(
    new Intl.DateTimeFormat("es-ES", { month: "long" }).format(date)
  );
}

export function todayLong() {
  return capitalize(
    new Intl.DateTimeFormat("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(new Date())
  );
}

export function firstName(name) {
  return String(name ?? "").trim().split(/\s+/)[0] || "viajero";
}

export function initials(name) {
  const value = String(name ?? "").trim();
  return value ? value.charAt(0).toUpperCase() : "?";
}

export function parseDate(isoDate) {
  if (!isoDate) return null;
  const date = new Date(`${isoDate}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function daysUntilDate(isoDate, from = new Date()) {
  const target = parseDate(isoDate);
  if (!target) return null;

  const targetDay = Date.UTC(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  );
  const fromDay = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());

  return Math.round((targetDay - fromDay) / 86400000);
}

export function parseTimestamp(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function toIsoDate(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayIso() {
  return toIsoDate(new Date());
}

export function localTimestamp(date = new Date()) {
  return `${toIsoDate(date)}T${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

export function formatDay(isoDate) {
  const date = parseDate(isoDate);
  return date ? cleanMonth(shortDateFormatter.format(date)) : "Sin fecha";
}

export function formatDateRange(startIso, endIso) {
  const start = parseDate(startIso);
  if (!start) return "Sin fecha";

  const end = parseDate(endIso);
  if (!end || toIsoDate(start) === toIsoDate(end)) {
    return `${formatDay(startIso)} ${start.getFullYear()}`;
  }

  if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${end.getDate()} ${cleanMonth(monthYearFormatter.format(start))}`;
  }

  if (start.getFullYear() === end.getFullYear()) {
    return `${formatDay(startIso)} – ${formatDay(endIso)} ${end.getFullYear()}`;
  }

  return `${formatDay(startIso)} ${start.getFullYear()} – ${formatDay(endIso)} ${end.getFullYear()}`;
}

export function formatDayLong(isoDate) {
  const date = parseDate(isoDate);
  return date ? capitalize(longDateFormatter.format(date)) : "Día sin fecha";
}

export function formatTime(timestamp) {
  const date = parseTimestamp(timestamp);
  return date ? timeFormatter.format(date) : "—";
}

export function formatDuration(startTimestamp, endTimestamp) {
  const start = parseTimestamp(startTimestamp);
  const end = parseTimestamp(endTimestamp);
  if (!start || !end) return "—";

  const minutes = Math.max(0, Math.round((end - start) / 60000));
  if (minutes < 60) return `${minutes} min`;

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[character];
  });
}
