import { daysUntilDate, formatDateRange, parseDate } from "./format.js";

export const DOCUMENT_WARNING_DAYS = 30;
export const DOCUMENT_TYPES = ["Seguro", "ITV", "Permiso", "Otro"];

export function daysUntilDocument(document) {
  return daysUntilDate(document?.vence);
}

function dayLabel(days) {
  return `${days} ${days === 1 ? "día" : "días"}`;
}

export function documentStatus(document) {
  const days = daysUntilDocument(document);

  if (days == null) {
    return { key: "unknown", label: "Sin fecha", tone: "neutral", days: null };
  }

  if (days < 0) {
    return { key: "expired", label: "Vencido", tone: "danger", days };
  }

  if (days === 0) {
    return { key: "today", label: "Hoy", tone: "accent", days };
  }

  if (days <= DOCUMENT_WARNING_DAYS) {
    return { key: "soon", label: dayLabel(days), tone: "accent", days };
  }

  return { key: "ok", label: "OK", tone: "neutral", days };
}

export function documentDueLabel(document) {
  const days = daysUntilDocument(document);

  if (days == null) return "Sin fecha de vencimiento";
  if (days < 0) return `Venció hace ${dayLabel(Math.abs(days))}`;
  if (days === 0) return "Vence hoy";
  if (days === 1) return "Vence mañana";

  return `Vence en ${dayLabel(days)}`;
}

export function documentWhenLabel(document) {
  const date = document?.vence
    ? formatDateRange(document.vence, document.vence)
    : "Sin fecha";

  return `${documentDueLabel(document)} · ${date}`;
}

export function sortDocuments(documents = []) {
  return [...documents].sort((first, second) => {
    const firstDate = parseDate(first?.vence);
    const secondDate = parseDate(second?.vence);

    if (firstDate && secondDate) return firstDate - secondDate;
    if (firstDate) return -1;
    if (secondDate) return 1;

    return String(first?.nombre ?? "").localeCompare(
      String(second?.nombre ?? ""),
      "es"
    );
  });
}

export function documentAlerts(documents = []) {
  return sortDocuments(documents)
    .filter((document) => {
      const { key } = documentStatus(document);
      return key === "expired" || key === "today" || key === "soon";
    })
    .map((document) => ({
      icon: "shield",
      titulo: document.nombre,
      detalle: documentWhenLabel(document),
      route: "#/vehiculo",
      accent: true,
    }));
}
