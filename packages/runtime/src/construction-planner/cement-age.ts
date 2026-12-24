/** ISO weeks start on Monday. January 4 always falls in week one. */
function firstMonday(year: number) {
  const jan4 = Date.UTC(year, 0, 4);
  return jan4 - ((new Date(jan4).getUTCDay() + 6) % 7) * 86400000;
}
export function cementAge(week: number, year: number, date: string) {
  if (
    !Number.isInteger(year) ||
    year < 1900 ||
    year > 9999 ||
    !Number.isInteger(week) ||
    week < 1 ||
    week > 53
  )
    return null;
  const start = firstMonday(year) + (week - 1) * 7 * 86400000;
  const received = Date.parse(`${date}T00:00:00Z`);
  if (!Number.isFinite(received) || start >= firstMonday(year + 1) || start > received) return null;
  const oldest = Math.floor((received - start) / 86400000);
  return { youngest: Math.max(0, oldest - 6), oldest };
}
