import { env } from "cloudflare:workers";
import { generateKeyPair, SignJWT, type JWTVerifyGetKey } from "jose";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { handleDashboard } from "../src/dashboard";
import { getAxisMax, renderPage } from "../src/dashboard/render";
import { loadStats, parseRange } from "../src/dashboard/stats";
import { resetDatabase } from "./helpers";

const DAY = 24 * 60 * 60 * 1000;
/** 13:00 in Vienna */
const NOW = Date.UTC(2026, 11, 28, 12);
const daysAgo = (days: number) => NOW - days * DAY;

const addUser = async (
  uid: string,
  {
    drinks = [],
    goal,
    createdAt = null,
    seen = null,
  }: {
    drinks?: { date: number; typeID?: number; quantity?: number; removed?: boolean }[];
    goal?: number;
    createdAt?: number | null;
    seen?: string | null;
  } = {}
) => {
  await env.DB.batch([
    env.DB.prepare("INSERT INTO users VALUES (?, 1, ?, ?)").bind(uid, createdAt, seen),
    ...(goal === undefined
      ? []
      : [
          env.DB.prepare(
            "INSERT INTO profiles (uid, daily_goal_ml, updated_at, rev) VALUES (?, ?, 0, 1)"
          ).bind(uid, goal),
        ]),
    ...drinks.map(({ date, typeID = 1, quantity = 250, removed = false }, i) =>
      env.DB.prepare("INSERT INTO drinks VALUES (?, ?, ?, ?, ?, ?, 1)").bind(
        uid,
        `d${i}`,
        removed ? 0 : typeID,
        removed ? 0 : quantity,
        removed ? 0 : date,
        removed ? 1 : 0
      )
    ),
  ]);
};

beforeEach(resetDatabase);

describe("numbers", () => {
  it("are all zero in an empty database", async () => {
    for (const range of ["7d", "30d", "90d", "all"] as const) {
      const stats = await loadStats(env.DB, NOW, range);

      expect(Object.values(stats.accounts).every((value) => value === 0)).toBe(true);
      expect(stats.drinks).toEqual({ total: 0, removed: 0 });
      expect(stats.period.drinks).toBe(0);
      expect(stats.types).toEqual([]);
      expect(stats.hours).toEqual(Array(24).fill(0));
      expect(renderPage(stats, range)).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it("count a user as active for exactly 1, 7 and 30 days", async () => {
    await addUser("today", { drinks: [{ date: NOW }] });
    await addUser("six", { drinks: [{ date: daysAgo(6) }] });
    await addUser("seven", { drinks: [{ date: daysAgo(7) }] });
    await addUser("29", { drinks: [{ date: daysAgo(29) }] });
    await addUser("30", { drinks: [{ date: daysAgo(30) }] });
    await addUser("never");

    const { accounts, points } = await loadStats(env.DB, NOW, "30d");

    expect(accounts).toMatchObject({
      total: 6,
      active1: 1,
      active7: 2,
      active30: 4,
      withoutDrinks: 1,
    });
    // The end of the chart shows the same numbers as the tiles
    expect(points.at(-1)).toMatchObject({ active1: 1, active7: 2, active30: 4 });
  });

  it("draw the active users of every day like a plain count would", async () => {
    const drinkDays: Record<string, number[]> = {
      a: [0, 1, 2, 9, 40],
      b: [3, 3, 10, 17],
      c: [25, 60],
    };
    for (const [uid, days] of Object.entries(drinkDays))
      await addUser(uid, { drinks: days.map((day) => ({ date: daysAgo(day) })) });

    const { points } = await loadStats(env.DB, NOW, "90d");

    expect(points).toHaveLength(90);
    const countActive = (ago: number, length: number) =>
      Object.values(drinkDays).filter((days) =>
        days.some((day) => day >= ago && day < ago + length)
      ).length;
    points.forEach(({ active1, active7, active30 }, i) => {
      const ago = points.length - 1 - i;
      expect([active1, active7, active30]).toEqual(
        [1, 7, 30].map((length) => countActive(ago, length))
      );
    });
  });

  it("leave out removed drinks and drinks of tomorrow", async () => {
    await addUser("anna", {
      drinks: [{ date: NOW }, { date: NOW, removed: true }, { date: NOW + DAY }],
    });

    const { drinks, period, types } = await loadStats(env.DB, NOW, "7d");

    expect(drinks).toEqual({ total: 2, removed: 1 });
    expect(period.drinks).toBe(1);
    expect(types).toEqual([{ name: "Water", drinks: 1 }]);
  });

  it("find users who opened the app without logging anything", async () => {
    await addUser("logged", { seen: "2026-12-28", drinks: [{ date: daysAgo(6) }] });
    await addUser("looked", { seen: "2026-12-22", drinks: [{ date: daysAgo(20) }] });
    await addUser("empty", { seen: "2026-12-28" });
    await addUser("gone", { seen: "2026-12-21" });
    await addUser("unknown");

    expect((await loadStats(env.DB, NOW, "7d")).accounts.onlyOpened7).toBe(2);
  });

  it("reach the daily goal with the hydration, not with the quantity", async () => {
    await addUser("water", { goal: 1000, drinks: [{ date: NOW, quantity: 1000 }] });
    await addUser("coffee", {
      goal: 1000,
      drinks: [{ date: NOW, typeID: 4, quantity: 1000 }],
    });
    await addUser("beer", {
      goal: 1000,
      drinks: [
        { date: NOW, quantity: 1000 },
        { date: NOW, typeID: 5, quantity: 500 },
      ],
    });
    await addUser("noGoal", { goal: 0, drinks: [{ date: NOW, quantity: 1000 }] });
    await addUser("noProfile", { drinks: [{ date: NOW, quantity: 1000 }] });

    expect((await loadStats(env.DB, NOW, "7d")).period).toEqual({
      days: 7,
      drinks: 6,
      quantity: 5500,
      userDays: 5,
      userDaysWithGoal: 3,
      goalsReached: 1,
    });
  });

  it("count who came back after 7 and 30 days", async () => {
    await addUser("back30", { drinks: [{ date: daysAgo(40) }, { date: daysAgo(10) }] });
    await addUser("back7", { drinks: [{ date: daysAgo(40) }, { date: daysAgo(33) }] });
    await addUser("once", { drinks: [{ date: daysAgo(8) }] });
    await addUser("tooNew", { drinks: [{ date: daysAgo(6) }, { date: NOW }] });

    expect((await loadStats(env.DB, NOW, "7d")).accounts).toMatchObject({
      started7: 3,
      returned7: 2,
      started30: 2,
      returned30: 1,
    });
  });

  it("know new accounts only by their first sync", async () => {
    await addUser("new", { createdAt: daysAgo(2) });
    await addUser("older", { createdAt: daysAgo(20) });
    await addUser("before", { createdAt: null });

    const { accounts, points } = await loadStats(env.DB, NOW, "30d");

    expect(accounts).toMatchObject({ total: 3, new7: 1 });
    expect(points.at(-3)).toMatchObject({ day: "2026-12-26", newAccounts: 1 });
    expect(points.reduce((all, point) => all + point.newAccounts, 0)).toBe(2);
  });

  it("put drinks into the hour and the day of Vienna", async () => {
    await addUser("anna", {
      drinks: [
        { date: Date.UTC(2026, 11, 27, 22, 59) },
        { date: Date.UTC(2026, 11, 27, 23) },
      ],
    });

    const { hours, points } = await loadStats(env.DB, NOW, "7d");

    expect([hours[23], hours[0]]).toEqual([1, 1]);
    expect(points.slice(-2).map(({ drinks }) => drinks)).toEqual([1, 1]);
  });

  it("only count the chosen period, with nothing lost in a long one", async () => {
    await addUser("anna", {
      drinks: [0, 6, 7, 29, 30, 89, 90, 800].map((day) => ({ date: daysAgo(day) })),
    });
    const load = (range: "7d" | "30d" | "90d" | "all") => loadStats(env.DB, NOW, range);

    expect((await load("7d")).period.drinks).toBe(2);
    expect((await load("30d")).period.drinks).toBe(4);
    expect((await load("90d")).period.drinks).toBe(6);

    const all = await load("all");
    expect(all.period).toMatchObject({ days: 801, drinks: 8 });
    expect(all.step).toBe(9);
    expect(all.points.length).toBeLessThanOrEqual(90);
    expect(all.points.reduce((total, point) => total + point.drinks, 0)).toBe(8);
    expect(all.points.at(-1)?.day).toBe("2026-12-28");
  });

  it("name a type of drink the server does not know yet", async () => {
    await addUser("anna", { drinks: [{ date: NOW, typeID: 99 }] });

    expect((await loadStats(env.DB, NOW, "7d")).types).toEqual([
      { name: "Type 99", drinks: 1 },
    ]);
  });
});

describe("page", () => {
  const TEAM = "team.cloudflareaccess.com";
  const EMAIL = "admin@example.com";
  const settings = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: "aud", ADMIN_EMAIL: EMAIL };

  const load = async (
    path = "/",
    {
      claims = {},
      issuer = `https://${TEAM}`,
      audience = "aud",
      expires = "10m",
      isStranger = false,
      token,
      method = "GET",
      environment = {},
      getKey,
    }: {
      claims?: Record<string, unknown>;
      issuer?: string;
      audience?: string;
      expires?: string;
      isStranger?: boolean;
      token?: string | null;
      method?: string;
      environment?: object;
      getKey?: JWTVerifyGetKey;
    } = {}
  ) => {
    const access = await generateKeyPair("RS256");
    const signer = isStranger ? await generateKeyPair("RS256") : access;
    const signed = await new SignJWT({ email: EMAIL, ...claims })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuer(issuer)
      .setAudience(audience)
      .setExpirationTime(expires)
      .sign(signer.privateKey);
    const jwt = token === undefined ? signed : token;

    return handleDashboard(
      new Request(`https://admin.example.com${path}`, {
        method,
        headers: jwt ? { "Cf-Access-Jwt-Assertion": jwt } : {},
      }),
      { DB: env.DB, ...settings, ...environment },
      NOW,
      getKey ?? (async () => access.publicKey)
    );
  };

  it("opens for the admin, is never stored and never indexed", async () => {
    const response = await load();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-Robots-Tag")).toContain("noindex");
    expect(await response.text()).toContain("Drinky admin");
  });

  it("ignores upper and lower case in the address", async () => {
    expect((await load("/", { claims: { email: "Admin@Example.com" } })).status).toBe(200);
  });

  it.each([
    ["without a token", { token: null }],
    ["with a broken token", { token: "a.b.c" }],
    ["with the signature of somebody else", { isStranger: true }],
    ["with the token of another team", { issuer: "https://other.cloudflareaccess.com" }],
    ["with the token of another page", { audience: "other" }],
    ["with an expired token", { expires: "-1m" }],
    ["with another address", { claims: { email: "other@example.com" } }],
    ["without an address", { claims: { email: undefined } }],
    ["if the team is not set", { environment: { ACCESS_TEAM_DOMAIN: "" } }],
    ["if the audience is not set", { environment: { ACCESS_AUD: "" } }],
    ["if the admin is not set", { environment: { ADMIN_EMAIL: undefined } }],
  ])("stays closed %s", async (_, options) => {
    const response = await load("/", options);

    expect(response.status).toBe(403);
    expect(await response.text()).toBe("Forbidden");
  });

  it("stays closed if the keys of Access can't be loaded", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await load("/", {
      getKey: async () => {
        throw new TypeError("network");
      },
    });

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("network");
    log.mockRestore();
  });

  it("says so if the database can't be read", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const DB = {
      prepare: () => {
        throw new Error("secret");
      },
    };
    const response = await load("/", { environment: { DB } });

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("secret");
    log.mockRestore();
  });

  it("does not know other paths and methods", async () => {
    expect((await load("/users")).status).toBe(404);
    expect((await load("/", { method: "POST" })).status).toBe(404);
  });

  it("switches the period back and forth, unknown ones show 30 days", async () => {
    const current = async (path: string) =>
      (await (await load(path)).text()).match(/aria-current="true">(\w+)</)?.[1];

    expect(await current("/?range=7d")).toBe("7D");
    expect(await current("/?range=all")).toBe("All");
    expect(await current("/?range=7d")).toBe("7D");
    expect(await current("/")).toBe("30D");
    expect(await current("/?range=<script>")).toBe("30D");
    expect(parseRange(null)).toBe("30d");
  });

  it("never shows the id of a user", async () => {
    await addUser("secretuser", { goal: 100, drinks: [{ date: NOW }] });

    expect(await (await load()).text()).not.toContain("secretuser");
  });

  it("has round numbers at the axis that fit the highest value", () => {
    expect([0, 1, 3, 7, 10, 41, 850, 1001].map(getAxisMax)).toEqual([
      2, 2, 4, 8, 10, 60, 1000, 2000,
    ]);
  });
});
