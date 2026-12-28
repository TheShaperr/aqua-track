import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { deleteAccount } from "../src/data";
import { MAX_BODY_BYTES, MAX_CHANGES } from "../src/input";
import { formatDay, toDay } from "../src/time";
import {
  createToken,
  mockGoogleKeys,
  requestSync,
  resetDatabase,
  send,
  sync,
} from "./helpers";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();

const drink = (id: string, date = NOW) => ({ id, typeID: 1, quantity: 250, date });
const profile = (weight: number, updatedAt = NOW - 1000) => ({
  gender: "female",
  exerciseLvl: "mid",
  measurementSystem: "metric",
  weight,
  dailyHydrationGoal: 2500,
  updatedAt,
});
const ids = (drinks: { id: string }[]) => drinks.map(({ id }) => id);

/** The limit per user has its own test, here every test uses other users */
let anna = "";
let ben = "";
let test = 0;

beforeEach(async () => {
  mockGoogleKeys();
  await resetDatabase();
  test += 1;
  anna = `anna${test}`;
  ben = `ben${test}`;
});

describe("drinks", () => {
  it("reach the second phone of the same user", async () => {
    await sync(anna, { add: [drink("a"), drink("b", NOW - 1000)] });

    const { drinks } = await sync(anna);
    expect(drinks).toEqual([drink("b", NOW - 1000), drink("a")]);
  });

  it("are never shown to other users, even with the same id", async () => {
    await sync(anna, { add: [drink("same"), drink("a")] });
    await sync(ben, { add: [{ ...drink("same"), quantity: 100 }] });
    await sync(ben, { remove: ["a"] });

    expect(ids((await sync(anna)).drinks).sort()).toEqual(["a", "same"]);
    expect((await sync(ben)).drinks).toEqual([{ ...drink("same"), quantity: 100 }]);
  });

  it("are only sent once", async () => {
    const first = await sync(anna, { add: [drink("a")] });
    const nothingNew = await sync(anna, { since: first.rev });
    expect(nothingNew).toMatchObject({ rev: first.rev, drinks: [], removed: [] });

    await sync(anna, { since: first.rev, add: [drink("b")] });
    const second = await sync(anna, { since: first.rev });
    expect(ids(second.drinks)).toEqual(["b"]);
    expect(second.rev).toBeGreaterThan(first.rev);
  });

  it("are saved once if the phone repeats the request", async () => {
    await sync(anna, { add: [drink("a")] });
    await sync(anna, { add: [drink("a")] });

    expect((await sync(anna)).drinks).toEqual([drink("a")]);
  });

  it("keep all changes that arrive at the same time", async () => {
    const names = Array.from({ length: 10 }, (_, i) => `d${i}`);
    await Promise.all(names.map((id) => sync(anna, { add: [drink(id)] })));

    expect(ids((await sync(anna)).drinks).sort()).toEqual(names);
  });

  it("older than the phone needs stay on the server", async () => {
    await sync(anna, { add: [drink("old", NOW - 40 * DAY), drink("new")] });

    expect(ids((await sync(anna, { from: NOW - 30 * DAY })).drinks)).toEqual(["new"]);
    expect(ids((await sync(anna)).drinks)).toEqual(["old", "new"]);
  });

  it("are sent again if the server knows less than the phone", async () => {
    const { rev } = await sync(anna, { add: [drink("a")], profile: profile(70) });

    const answer = await sync(anna, { since: rev + 5 });

    expect(ids(answer.drinks)).toEqual(["a"]);
    expect(answer.profile?.weight).toBe(70);
    expect(answer).toMatchObject({ rev, reset: true });

    // Even if the change of this request hides the gap
    const hidden = await sync(anna, { since: rev + 1, add: [drink("b")] });
    expect(hidden).toMatchObject({ rev: rev + 1, reset: true });
    expect(ids(hidden.drinks)).toEqual(["a", "b"]);
  });

  it("fit into one request in the largest allowed number", async () => {
    const add = Array.from({ length: MAX_CHANGES }, (_, i) => drink(`d${i}`));
    expect((await sync(anna, { add })).drinks).toHaveLength(MAX_CHANGES);
  });
});

describe("removed drinks", () => {
  it("disappear from the second phone", async () => {
    const { rev } = await sync(anna, { add: [drink("a"), drink("b")] });
    await sync(anna, { remove: ["a"] });

    expect(await sync(anna, { since: rev })).toMatchObject({
      drinks: [],
      removed: ["a"],
    });
    expect(ids((await sync(anna)).drinks)).toEqual(["b"]);
  });

  it("don't come back with the data of an old app version", async () => {
    await sync(anna, { add: [drink("a")] });
    await sync(anna, { remove: ["a"] });
    await sync(anna, { add: [drink("a"), drink("b")] });

    expect(ids((await sync(anna)).drinks)).toEqual(["b"]);
  });

  it("stay removed if the removal arrives before the drink", async () => {
    await sync(anna, { remove: ["a"] });
    await sync(anna, { add: [drink("a")] });

    expect((await sync(anna)).drinks).toEqual([]);
  });

  it("are removed if both are in the same request", async () => {
    expect(await sync(anna, { add: [drink("a")], remove: ["a"] })).toMatchObject({
      drinks: [],
      removed: ["a"],
    });
  });

  it("leave no details in the database", async () => {
    await sync(anna, { add: [drink("a")] });
    await sync(anna, { remove: ["a"] });

    const row = await env.DB.prepare("SELECT * FROM drinks").first();
    expect(row).toMatchObject({ type_id: 0, quantity_ml: 0, drunk_at: 0 });
  });
});

describe("profile", () => {
  it("is empty for a new user", async () => {
    expect(await sync(anna)).toEqual({
      rev: 0,
      drinks: [],
      removed: [],
      profile: null,
      rejected: [],
      reset: false,
    });
  });

  it("of the latest change wins, whatever arrives first", async () => {
    await sync(anna, { profile: profile(70, NOW - 1000) });
    await sync(anna, { profile: profile(60, NOW - 5000) });

    expect((await sync(anna)).profile).toEqual(profile(70, NOW - 1000));
  });

  it("can be replaced after a phone with a wrong clock", async () => {
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
    try {
      await sync(anna, { profile: profile(70, NOW + 400 * DAY) });
      vi.setSystemTime(NOW + 1000);
      await sync(anna, { profile: profile(60, NOW + 1000) });
      expect((await sync(anna)).profile?.weight).toBe(60);
    } finally {
      vi.useRealTimers();
    }
  });

  it("with missing answers is saved as it is", async () => {
    const empty = {
      ...profile(1),
      gender: null,
      exerciseLvl: null,
      measurementSystem: null,
      weight: null,
    };
    expect((await sync(anna, { profile: empty })).profile).toEqual(empty);
  });

  it("with wrong values doesn't replace the saved one", async () => {
    await sync(anna, { profile: profile(70) });
    await sync(anna, { profile: { ...profile(1, NOW), weight: "99." } });

    expect((await sync(anna)).profile?.weight).toBe(70);
  });
});

describe("input", () => {
  it("saves the good drinks and names the broken ones", async () => {
    const { drinks, rejected } = await sync(anna, {
      add: [
        drink("good"),
        { ...drink("text"), quantity: "250" },
        { ...drink("negative"), quantity: -1 },
        { ...drink("type"), typeID: 1.5 },
        drink("ancient", 0),
        drink("future", NOW + 10 * DAY),
        drink("bad id"),
        null,
      ],
      remove: ["", 5],
    });

    expect(ids(drinks)).toEqual(["good"]);
    expect(rejected).toEqual([
      "text",
      "negative",
      "type",
      "ancient",
      "future",
      "bad id",
      "",
    ]);
  });

  it("drops fields the server does not know", async () => {
    await sync(anna, { add: [{ ...drink("a"), label: "drinks.water", uid: ben }] });

    expect((await sync(anna)).drinks).toEqual([drink("a")]);
    expect((await sync(ben)).drinks).toEqual([]);
  });

  it("treats text as text", async () => {
    const { rejected } = await sync(anna, {
      add: [drink("a'); DROP TABLE drinks;--")],
    });
    expect(rejected).toHaveLength(1);
    expect((await sync(anna, { add: [drink("a")] })).drinks).toHaveLength(1);
  });

  it.each([
    ["no JSON", "{"],
    ["a list", []],
    ["no revision", { from: 0 }],
    ["a negative revision", { since: -1, from: 0 }],
    ["drinks that are no list", { since: 0, from: 0, add: {} }],
  ])("refuses %s", async (_, body) => {
    const token = await createToken({ uid: anna });
    const response = await send("POST", "/v1/sync", { token, body });
    expect(response.status).toBe(400);
  });

  it("refuses too much at once", async () => {
    const add = Array.from({ length: MAX_CHANGES + 1 }, (_, i) => drink(`d${i}`));
    expect((await requestSync(anna, { add })).status).toBe(413);

    const padding = "x".repeat(MAX_BODY_BYTES);
    expect((await requestSync(anna, { padding })).status).toBe(413);
  });

  it("hides the details of an unexpected error", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(env.DB, "batch").mockRejectedValueOnce(new Error("D1 secret"));

    const response = await requestSync(anna);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "internal" });
    expect(log).toHaveBeenCalledWith("D1 secret");
    log.mockRestore();
  });
});

describe("dates of the account", () => {
  const TODAY = formatDay(toDay(NOW));
  const read = (uid: string) =>
    env.DB.prepare("SELECT rev, created_at, last_seen_day FROM users WHERE uid = ?")
      .bind(uid)
      .first<{ rev: number; created_at: number | null; last_seen_day: string | null }>();
  const forget = (uid: string, createdAt: number | null) =>
    env.DB.prepare(
      "UPDATE users SET created_at = ?, last_seen_day = '2026-01-01' WHERE uid = ?"
    )
      .bind(createdAt, uid)
      .run();

  it("are saved with the first change", async () => {
    await sync(anna, { add: [drink("a")] });

    const user = await read(anna);
    expect(user?.last_seen_day).toBe(TODAY);
    expect(user?.created_at).toBeGreaterThanOrEqual(NOW);
  });

  it("keep the first one and renew the last one", async () => {
    await sync(anna, { add: [drink("a")] });
    await forget(anna, 5);
    await sync(anna, { add: [drink("b")] });

    expect(await read(anna)).toEqual({ rev: 2, created_at: 5, last_seen_day: TODAY });
  });

  it("notice a phone without changes and send it nothing new", async () => {
    const { rev } = await sync(anna, { add: [drink("a")] });
    await forget(anna, null);
    const answer = await sync(anna, { since: rev });

    expect(answer).toMatchObject({ rev, drinks: [], reset: false });
    expect(await read(anna)).toEqual({ rev, created_at: null, last_seen_day: TODAY });
  });

  it("are written only once a day without changes", async () => {
    await sync(anna, { add: [drink("a")] });
    await env.DB.prepare(
      `CREATE TRIGGER no_update BEFORE UPDATE ON users
       BEGIN SELECT RAISE(ABORT, 'written again'); END`
    ).run();
    const { status } = await requestSync(anna);
    await env.DB.prepare("DROP TRIGGER no_update").run();

    expect(status).toBe(200);
  });

  it("don't create an account for a user without data", async () => {
    await sync(anna);

    expect(await read(anna)).toBeNull();
  });
});

describe("deleting the account", () => {
  const remove = async (uid: string) =>
    send("DELETE", "/v1/account", { token: await createToken({ uid }) });

  it("deletes everything of this user and nothing else", async () => {
    await sync(anna, { add: [drink("a")], remove: ["b"], profile: profile(70) });
    await sync(ben, { add: [drink("a")], profile: profile(80) });

    expect((await remove(anna)).status).toBe(204);

    for (const table of ["users", "profiles", "drinks"]) {
      const { results } = await env.DB.prepare(
        `SELECT DISTINCT uid FROM ${table}`
      ).all();
      expect(results).toEqual([{ uid: ben }]);
    }
  });

  it("works without any data and can be repeated", async () => {
    expect((await remove(anna)).status).toBe(204);
    expect((await remove(anna)).status).toBe(204);
  });

  it("stops a second phone from uploading the data again", async () => {
    await remove(anna);

    expect((await requestSync(anna, { add: [drink("a")] })).status).toBe(410);
  });

  it("wins against a sync that is already running", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const runBatch = env.DB.batch.bind(env.DB);
    vi.spyOn(env.DB, "batch").mockImplementationOnce(async (statements) => {
      await deleteAccount(env.DB, anna);
      return runBatch(statements);
    });

    const response = await requestSync(anna, { add: [drink("a")] });

    expect(response.status).toBe(500);
    expect(await env.DB.prepare("SELECT * FROM drinks").first()).toBeNull();
    log.mockRestore();
  });

  it("forgets the user once all login tokens have expired", async () => {
    await remove(anna);
    await env.DB.prepare("UPDATE deleted_accounts SET deleted_at = ?")
      .bind(NOW - 3 * 60 * 60 * 1000)
      .run();
    await remove(ben);

    const { results } = await env.DB.prepare(
      "SELECT uid FROM deleted_accounts"
    ).all();
    expect(results).toEqual([{ uid: ben }]);
  });

  it("does not lock out a user whose login could not be deleted", async () => {
    await remove(anna);
    await env.DB.prepare("UPDATE deleted_accounts SET deleted_at = ?")
      .bind(NOW - 3 * 60 * 60 * 1000)
      .run();

    expect(ids((await sync(anna, { add: [drink("a")] })).drinks)).toEqual(["a"]);
  });
});
