// This week, Sunday to Saturday, as YYYY-MM-DD (local date, not UTC).
export function thisWeek() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay()); // getDay(): Sunday = 0
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start, end, from: start.toLocaleDateString('en-CA'), to: end.toLocaleDateString('en-CA') };
}
