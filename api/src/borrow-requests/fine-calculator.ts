const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
export const DEFAULT_FINE_RATE_PER_DAY = 10;

export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay = DEFAULT_FINE_RATE_PER_DAY,
): number {
  const lateDays = Math.max(
    0,
    Math.ceil((returnDate.getTime() - dueDate.getTime()) / MILLISECONDS_PER_DAY),
  );
  return lateDays * ratePerDay;
}
