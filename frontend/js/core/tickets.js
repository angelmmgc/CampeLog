export const TICKET_STATES = ["Abierta", "En curso", "Resuelta"];
export const TICKET_PRIORITIES = ["Alta", "Media", "Baja"];

export class TicketValidationError extends Error {
  constructor(errors = {}) {
    super(Object.values(errors).find(Boolean) || "Datos de incidencia no válidos.");
    this.name = "TicketValidationError";
    this.errors = errors;
  }
}

export function isOpenTicket(ticket) {
  return ticket?.estado !== "Resuelta";
}

export function cleanTicketInput(input = {}) {
  const titulo = String(input.titulo ?? "").trim().replace(/\s+/g, " ");
  const descripcion = String(input.descripcion ?? "").trim();
  const estado = String(input.estado ?? "Abierta").trim();
  const prioridad = String(input.prioridad ?? "Media").trim();
  const errors = {};

  if (!titulo) {
    errors.titulo = "Indica el título de la incidencia.";
  }
  if (!TICKET_STATES.includes(estado)) {
    errors.estado = "El estado no es válido.";
  }
  if (!TICKET_PRIORITIES.includes(prioridad)) {
    errors.prioridad = "La prioridad no es válida.";
  }

  return { value: { titulo, descripcion, estado, prioridad }, errors };
}

export function nextTicketId(tickets = []) {
  const max = tickets.reduce((highest, ticket) => {
    const number = Number.parseInt(String(ticket?.id ?? "").replace(/^#/, ""), 10);
    return Number.isFinite(number) ? Math.max(highest, number) : highest;
  }, 482);

  return `#${max + 1}`;
}

export function filterTickets(tickets = [], filter = "Todas") {
  if (!TICKET_STATES.includes(filter)) return [...tickets];
  return tickets.filter((ticket) => ticket.estado === filter);
}
