export function inputDate(date = new Date()) {
  const value = new Date(date);
  return value.toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function displayDate(value: Date | string) {
  const date = typeof value === "string" ? new Date(`${value}T00:00:00`) : new Date(value);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export const promptLabels = {
  encouragement: "A little encouragement",
  difficult_day: "For the difficult day",
  prediction: "My prediction",
  challenge: "A friendly challenge",
} as const;

export const statusLabels = {
  on_track: "On track",
  behind: "A little behind",
  restarting: "Restarting with care",
  completed: "Completed",
} as const;
