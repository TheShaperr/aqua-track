export const ONE_DAY = 24 * 60 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

/** The server accepts no drinks before 2020 */
const FIRST_YEAR = 2020;
const LAST_YEAR = 2099;

/** The clocks in the EU change at 01:00 UTC on the last Sunday of the month */
const lastSunday = (year: number, month: number) => {
  const lastDay = new Date(Date.UTC(year, month + 1, 0, 1));
  return lastDay.getTime() - lastDay.getUTCDay() * ONE_DAY;
};

const getSummerTimes = (lastYear: number) =>
  Array.from({ length: lastYear - FIRST_YEAR + 1 }, (_, i) => ({
    start: lastSunday(FIRST_YEAR + i, 2),
    end: lastSunday(FIRST_YEAR + i, 9),
  }));

const SUMMER_TIMES = getSummerTimes(LAST_YEAR);

/** Number of the day in Vienna, counted from 1 January 1970 */
export const toDay = (date: number) => {
  const isSummer = SUMMER_TIMES.some(({ start, end }) => date >= start && date < end);
  return Math.floor((date + (isSummer ? 2 : 1) * ONE_HOUR) / ONE_DAY);
};

/** "2026-12-28" */
export const formatDay = (day: number) =>
  new Date(day * ONE_DAY).toISOString().slice(0, 10);

/**
 * SQL for a date in Vienna time, because SQLite does not know time zones.
 * Contains only numbers from this file.
 */
export const toLocalSql = (column: string, now: number) => {
  // Drinks can be up to two days in the future
  const years = getSummerTimes(new Date(now).getUTCFullYear() + 1);
  const isSummer = years
    .map(({ start, end }) => `${column} >= ${start} AND ${column} < ${end}`)
    .join(" OR ");
  return `(${column} + CASE WHEN ${isSummer} THEN ${2 * ONE_HOUR} ELSE ${ONE_HOUR} END)`;
};
