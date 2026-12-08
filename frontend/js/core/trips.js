import { parseDate, parseTimestamp, toIsoDate, todayIso } from "./format.js";

const STATUS_META = {
  planificado: { label: "Planificado", className: "tag tag-primary" },
  en_curso: { label: "En curso", className: "tag tag-accent" },
  finalizado: { label: "Finalizado", className: "tag tag-outline" },
};

export function tripStatus(trip, today = todayIso()) {
  if (!trip) return "finalizado";
  if (trip.finalizado) return "finalizado";
  if (trip.inicio && String(today) < String(trip.inicio)) return "planificado";
  if (trip.fin && String(today) > String(trip.fin)) return "finalizado";
  return "en_curso";
}

export function statusMeta(status) {
  return STATUS_META[status] ?? STATUS_META.finalizado;
}

export function tripStatusMeta(trip, today = todayIso()) {
  return statusMeta(tripStatus(trip, today));
}

export function tripDays(trip, today = todayIso()) {
  const start = parseDate(trip?.inicio);
  if (!start) return 0;

  const status = tripStatus(trip, today);
  let end = parseDate(trip?.fin);

  if (!end) {
    end = status === "en_curso" ? parseDate(today) : start;
  }

  if (!end || end < start) end = start;

  return Math.max(1, Math.round((end - start) / 86400000) + 1);
}

export function sumKm(routes) {
  return (routes ?? []).reduce((sum, route) => sum + (Number(route.km) || 0), 0);
}

function routeDay(route) {
  const date = parseTimestamp(route?.inicio);
  return date ? toIsoDate(date) : "";
}

function startTime(route) {
  return parseTimestamp(route?.inicio)?.getTime() ?? 0;
}

export function groupRoutesByDay(routes) {
  const groups = new Map();

  [...(routes ?? [])]
    .sort((a, b) => startTime(a) - startTime(b))
    .forEach((route) => {
      const day = routeDay(route);
      if (!day) return;
      if (!groups.has(day)) groups.set(day, []);
      groups.get(day).push(route);
    });

  return [...groups.entries()]
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([date, dayRoutes]) => ({
      date,
      routes: dayRoutes,
      km: sumKm(dayRoutes),
    }));
}

export function sortTrips(trips, today = todayIso()) {
  const rank = { en_curso: 0, planificado: 1, finalizado: 2 };

  return [...(trips ?? [])].sort((first, second) => {
    const firstStatus = tripStatus(first, today);
    const secondStatus = tripStatus(second, today);
    const firstRank = rank[firstStatus] ?? 3;
    const secondRank = rank[secondStatus] ?? 3;

    if (firstRank !== secondRank) return firstRank - secondRank;

    if (firstStatus === "planificado") {
      return String(first.inicio ?? "").localeCompare(String(second.inicio ?? ""));
    }

    return String(second.inicio ?? "").localeCompare(String(first.inicio ?? ""));
  });
}
