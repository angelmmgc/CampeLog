export const EXPENSE_CATEGORIES = [
  { label: "Combustible", icon: "⛽" },
  { label: "Camping", icon: "⛺" },
  { label: "Peajes", icon: "🧾" },
  { label: "Comida", icon: "🍽️" },
  { label: "Supermercado", icon: "🛒" },
  { label: "Otros", icon: "📦" },
];

const FALLBACK_CATEGORY = EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];

export function categoryMeta(label) {
  const clean = String(label ?? "").trim().toLowerCase();
  return (
    EXPENSE_CATEGORIES.find((category) => category.label.toLowerCase() === clean) ??
    FALLBACK_CATEGORY
  );
}

export function sumExpenses(list = []) {
  return Number(
    list.reduce((sum, expense) => sum + (Number(expense.importe) || 0), 0).toFixed(2)
  );
}

export function sortExpensesByDate(list = []) {
  return [...list].sort((first, second) =>
    String(second.fecha ?? "").localeCompare(String(first.fecha ?? ""))
  );
}

export function groupExpensesByCategory(list = []) {
  const total = sumExpenses(list);
  const groups = new Map();

  list.forEach((expense) => {
    const meta = categoryMeta(expense.categoria);
    const current = groups.get(meta.label) ?? {
      label: meta.label,
      icon: meta.icon,
      importe: 0,
      count: 0,
    };

    current.importe = Number((current.importe + (Number(expense.importe) || 0)).toFixed(2));
    current.count += 1;
    groups.set(meta.label, current);
  });

  return [...groups.values()]
    .map((group) => ({
      ...group,
      percentage: total > 0 ? Math.round((group.importe / total) * 100) : 0,
    }))
    .sort((first, second) => second.importe - first.importe);
}

export function monthKey(value) {
  if (value instanceof Date) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}`;
  }

  return String(value ?? "").slice(0, 7);
}

export function expensesForMonth(list = [], key) {
  return list.filter((expense) => monthKey(expense.fecha) === key);
}

export function monthlyTotal(list = [], key) {
  return sumExpenses(expensesForMonth(list, key));
}
