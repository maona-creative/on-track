// This week, Sunday to Saturday, as YYYY-MM-DD (local date, not UTC).
export function thisWeek() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay()); // getDay(): Sunday = 0
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start, end, from: start.toLocaleDateString('en-CA'), to: end.toLocaleDateString('en-CA') };
}

// The last 7 days including today (not tied to Sunday), for the Progress page.
export function last7Days() {
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  const start = new Date(end);
  start.setDate(end.getDate() - 6);
  return { start, end, from: start.toLocaleDateString('en-CA'), to: end.toLocaleDateString('en-CA') };
}
