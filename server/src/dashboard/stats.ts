import { formatDay, ONE_DAY, toDay, toLocalSql } from "../time";
import { drinkTypes } from "./drinkTypes";

export const RANGES = ["7d", "30d", "90d", "all"] as const;
export type Range = (typeof RANGES)[number];

const RANGE_DAYS = { "7d": 7, "30d": 30, "90d": 90 };
/** Longer periods are summed up, so that the page stays small */
const MAX_POINTS = 90;

export const parseRange = (value: string | null): Range =>
  RANGES.find((range) => range === value) ?? "30d";

export interface Point {
  /** Last day of the step */
  day: string;
  drinks: number;
  newAccounts: number;
  active1: number;
  active7: number;
  active30: number;
}

export interface Stats {
  accounts: {
    total: number;
    /** First sync in the last 7 days */
    new7: number;
    /** Logged a drink today, in the last 7 and in the last 30 days */
    active1: number;
    active7: number;
    active30: number;
    withoutDrinks: number;
    /** Opened the app in the last 7 days, but logged nothing */
    onlyOpened7: number;
    /** First drink at least 7 or 30 days ago, and how many drank after that time */
    started7: number;
    returned7: number;
    started30: number;
    returned30: number;
  };
  drinks: { total: number; removed: number };
  /** Everything below is about the chosen period */
  period: {
    days: number;
    drinks: number;
    quantity: number;
    /** One for each user and day with a drink */
    userDays: number;
    userDaysWithGoal: number;
    goalsReached: number;
  };
  /** Days per point, more than 1 only in long periods */
  step: number;
  points: Point[];
  types: { name: string; drinks: number }[];
  /** Drinks per hour of the day, 24 entries */
  hours: number[];
}

interface DayRow {
  day: number;
  drinks: number;
  quantity: number;
  users: number;
  withGoal: number;
  reached: number;
}

const HYDRATION = `quantity_ml * CASE type_id ${Object.entries(drinkTypes)
  .map(([id, { hydroFactor }]) => `WHEN ${id} THEN ${hydroFactor}`)
  .join(" ")} ELSE 0 END`;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export const loadStats = async (
  db: D1Database,
  now: number,
  range: Range
): Promise<Stats> => {
  const today = toDay(now);
  const local = toLocalSql("drunk_at", now);
  const localDay = `CAST(${local} / ${ONE_DAY} AS INTEGER)`;
  // A phone with a wrong clock can save drinks of tomorrow
  const drinksUntilToday = `SELECT uid, type_id, quantity_ml, ${local} AS local, ${localDay} AS day
    FROM drinks WHERE removed = 0 AND ${localDay} <= ${today}`;
  const firstDay = range === "all" ? 0 : today - RANGE_DAYS[range] + 1;

  const [accounts, drinks, days, changes, types, hours, created] = await db.batch([
    db
      .prepare(
        `SELECT COUNT(*) AS total,
           IFNULL(SUM(created_at >= ?1), 0) AS new7,
           IFNULL(SUM(last_day >= ?2), 0) AS active1,
           IFNULL(SUM(last_day >= ?2 - 6), 0) AS active7,
           IFNULL(SUM(last_day >= ?2 - 29), 0) AS active30,
           IFNULL(SUM(last_day IS NULL), 0) AS withoutDrinks,
           IFNULL(SUM(last_seen_day >= ?3 AND IFNULL(last_day, 0) < ?2 - 6), 0) AS onlyOpened7,
           IFNULL(SUM(first_day <= ?2 - 7), 0) AS started7,
           IFNULL(SUM(first_day <= ?2 - 7 AND last_day >= first_day + 7), 0) AS returned7,
           IFNULL(SUM(first_day <= ?2 - 30), 0) AS started30,
           IFNULL(SUM(first_day <= ?2 - 30 AND last_day >= first_day + 30), 0) AS returned30
         FROM users LEFT JOIN (
           SELECT uid, MIN(day) AS first_day, MAX(day) AS last_day
           FROM (${drinksUntilToday}) GROUP BY uid
         ) USING (uid)`
      )
      .bind(now - 7 * ONE_DAY, today, formatDay(today - 6)),
    db.prepare(
      `SELECT IFNULL(SUM(removed = 0), 0) AS total, IFNULL(SUM(removed = 1), 0) AS removed
       FROM drinks`
    ),
    db
      .prepare(
        `SELECT day, SUM(drinks) AS drinks, SUM(quantity) AS quantity, COUNT(*) AS users,
           SUM(IFNULL(daily_goal_ml, 0) > 0) AS withGoal,
           SUM(IFNULL(daily_goal_ml, 0) > 0 AND hydration >= daily_goal_ml) AS reached
         FROM (
           SELECT uid, day, COUNT(*) AS drinks, SUM(quantity_ml) AS quantity,
             SUM(${HYDRATION}) AS hydration
           FROM (${drinksUntilToday}) WHERE day >= ? GROUP BY uid, day
         ) LEFT JOIN profiles USING (uid)
         GROUP BY day ORDER BY day`
      )
      .bind(firstDay),
    // A user counts from a day with a drink until 1, 7 or 30 days have passed or
    // the next drink starts a new period. This gives the change of every day.
    db.prepare(
      `WITH spans AS (
         SELECT day, LEAD(day, 1, 1e9) OVER (PARTITION BY uid ORDER BY day) AS next
         FROM (SELECT DISTINCT uid, day FROM (${drinksUntilToday}))
       )
       SELECT day, SUM(a) AS active1, SUM(b) AS active7, SUM(c) AS active30 FROM (
         SELECT day, 1 AS a, 1 AS b, 1 AS c FROM spans
         UNION ALL SELECT MIN(day + 1, next), -1, 0, 0 FROM spans
         UNION ALL SELECT MIN(day + 7, next), 0, -1, 0 FROM spans
         UNION ALL SELECT MIN(day + 30, next), 0, 0, -1 FROM spans
       ) GROUP BY day ORDER BY day`
    ),
    db
      .prepare(
        `SELECT type_id AS id, COUNT(*) AS drinks FROM (${drinksUntilToday})
         WHERE day >= ? GROUP BY type_id ORDER BY drinks DESC, type_id`
      )
      .bind(firstDay),
    db
      .prepare(
        `SELECT CAST(local % ${ONE_DAY} / 3600000 AS INTEGER) AS hour, COUNT(*) AS drinks
         FROM (${drinksUntilToday}) WHERE day >= ? GROUP BY hour`
      )
      .bind(firstDay),
    db.prepare(
      `SELECT CAST(${toLocalSql("created_at", now)} / ${ONE_DAY} AS INTEGER) AS day,
         COUNT(*) AS accounts
       FROM users WHERE created_at IS NOT NULL GROUP BY day ORDER BY day`
    ),
  ]);

  const dayRows = (days?.results ?? []) as DayRow[];
  const createdRows = (created?.results ?? []) as { day: number; accounts: number }[];
  const changeRows = (changes?.results ?? []) as {
    day: number;
    active1: number;
    active7: number;
    active30: number;
  }[];

  const start =
    range === "all"
      ? Math.min(today, dayRows[0]?.day ?? today, createdRows[0]?.day ?? today)
      : firstDay;
  const dayCount = today - start + 1;
  const step = Math.ceil(dayCount / MAX_POINTS);
  const pointCount = Math.ceil(dayCount / step);

  // Counted back from today, so that the last point is always complete
  const points: Point[] = Array.from({ length: pointCount }, (_, i) => ({
    day: formatDay(today - (pointCount - 1 - i) * step),
    drinks: 0,
    newAccounts: 0,
    active1: 0,
    active7: 0,
    active30: 0,
  }));
  const getPoint = (day: number) =>
    day < start ? undefined : points[pointCount - 1 - Math.floor((today - day) / step)];

  for (const { day, drinks: count } of dayRows) {
    const point = getPoint(day);
    if (point) point.drinks += count;
  }
  for (const { day, accounts: count } of createdRows) {
    const point = getPoint(day);
    if (point) point.newAccounts += count;
  }

  const active = { active1: 0, active7: 0, active30: 0 };
  let nextChange = 0;
  points.forEach((point, i) => {
    const day = today - (pointCount - 1 - i) * step;
    for (; nextChange < changeRows.length; nextChange++) {
      const change = changeRows[nextChange];
      if (!change || change.day > day) break;
      active.active1 += change.active1;
      active.active7 += change.active7;
      active.active30 += change.active30;
    }
    Object.assign(point, active);
  });

  const hourRows = (hours?.results ?? []) as { hour: number; drinks: number }[];
  const typeRows = (types?.results ?? []) as { id: number; drinks: number }[];

  return {
    accounts: accounts?.results[0] as Stats["accounts"],
    drinks: drinks?.results[0] as Stats["drinks"],
    period: {
      days: dayCount,
      drinks: sum(dayRows.map((row) => row.drinks)),
      quantity: sum(dayRows.map((row) => row.quantity)),
      userDays: sum(dayRows.map((row) => row.users)),
      userDaysWithGoal: sum(dayRows.map((row) => row.withGoal)),
      goalsReached: sum(dayRows.map((row) => row.reached)),
    },
    step,
    points,
    types: typeRows.map(({ id, drinks: count }) => ({
      name: drinkTypes[id]?.name ?? `Type ${id}`,
      drinks: count,
    })),
    hours: Array.from(
      { length: 24 },
      (_, hour) => hourRows.find((row) => row.hour === hour)?.drinks ?? 0
    ),
  };
};
