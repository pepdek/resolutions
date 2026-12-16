const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const parts = (d: string) => d.split("-").map(Number) as [number, number, number];
export const fmt = (d: string | null | undefined) => {
  if (!d) return "";
  const [, m, day] = parts(d);
  return `${M[m - 1]} ${day}`;
};
export function addDays(d: string, n: number): string {
  const [y, m, day] = parts(d);
  const t = new Date(Date.UTC(y, m - 1, day + n));
  return t.toISOString().slice(0, 10);
}
export function diff(a: string, b: string): number {
  const [y1, m1, d1] = parts(a), [y2, m2, d2] = parts(b);
  return Math.round((Date.UTC(y1, m1 - 1, d1) - Date.UTC(y2, m2 - 1, d2)) / 86400000);
}
export const maxDate = (a: string, b: string) => (a > b ? a : b);
