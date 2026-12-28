import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

import { formatDay, toDay, toLocalSql } from "../src/time";

const NOW = Date.UTC(2026, 11, 28, 12);
const vienna = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Vienna",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});
const expected = (date: number) => {
  const parts = Object.fromEntries(
    vienna.formatToParts(date).map(({ type, value }) => [type, value])
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
};

describe("Vienna time", () => {
  it.each([
    ["winter, before midnight", Date.UTC(2026, 0, 10, 22, 59)],
    ["winter, after midnight", Date.UTC(2026, 0, 10, 23)],
    ["summer, before midnight", Date.UTC(2026, 6, 10, 21, 59)],
    ["summer, after midnight", Date.UTC(2026, 6, 10, 22)],
    ["before the clocks go forward", Date.UTC(2026, 2, 29, 0, 59)],
    ["after the clocks went forward", Date.UTC(2026, 2, 29, 1)],
    ["before the clocks go back", Date.UTC(2026, 9, 25, 0, 59)],
    ["after the clocks went back", Date.UTC(2026, 9, 25, 1)],
    ["the first year", Date.UTC(2020, 6, 1, 22)],
  ])("is right in %s", async (_, date) => {
    expect(formatDay(toDay(date))).toBe(expected(date).day);

    const row = await env.DB.prepare(
      `SELECT CAST(${toLocalSql("date", NOW)} / 86400000 AS INTEGER) AS day,
         CAST(${toLocalSql("date", NOW)} % 86400000 / 3600000 AS INTEGER) AS hour
       FROM (SELECT CAST(? AS INTEGER) AS date)`
    )
      .bind(date)
      .first<{ day: number; hour: number }>();
    expect(row).toEqual({ day: toDay(date), hour: expected(date).hour });
  });
});
