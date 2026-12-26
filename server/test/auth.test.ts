import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { authenticate } from "../src/auth";
import {
  createToken,
  mockGoogleKeys,
  resetDatabase,
  send,
  strangersKey,
} from "./helpers";

const body = { since: 0, from: 0 };
const errorOf = async (response: Response) => [
  response.status,
  (await response.json<{ error: string }>()).error,
];

beforeEach(async () => {
  mockGoogleKeys();
  await resetDatabase();
});

describe("login token", () => {
  it("is accepted if Firebase issued it for this app", async () => {
    const response = await send("POST", "/v1/sync", {
      token: await createToken(),
      body,
    });
    expect(response.status).toBe(200);
  });

  it.each([
    ["expired", { expiresIn: -120 }],
    ["for another project", { project: "aqua-track-other" }],
    [
      "for another audience",
      {
        project: "aqua-track-other",
        issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      },
    ],
    ["from another issuer", { issuer: "https://example.com" }],
    ["signed by a stranger", { key: strangersKey }],
    ["without a user", { uid: "" }],
  ])("is refused if it is %s", async (_, options) => {
    const token = await createToken(options);

    for (const [method, path] of [
      ["POST", "/v1/sync"],
      ["DELETE", "/v1/account"],
    ] as const) {
      const response = await send(method, path, { token, body });
      expect(await errorOf(response)).toEqual([401, "invalid_token"]);
    }
  });

  it("is required", async () => {
    expect(await errorOf(await send("POST", "/v1/sync", { body }))).toEqual([
      401,
      "missing_token",
    ]);
  });

  it("without a signature is refused", async () => {
    const [, payload] = (await createToken()).split(".");
    const header = btoa(JSON.stringify({ alg: "none" })).replace(/=/g, "");
    const response = await send("POST", "/v1/sync", {
      token: `${header}.${payload}.`,
      body,
    });
    expect(await errorOf(response)).toEqual([401, "invalid_token"]);
  });

  it("is not blamed when Google's keys can't be loaded", async () => {
    const request = new Request("https://api.example.com", {
      headers: { Authorization: `Bearer ${await createToken()}` },
    });
    const noKeys = vi.fn().mockRejectedValue(new TypeError("Network lost"));

    await expect(
      authenticate(request, env.FIREBASE_PROJECT_ID, noKeys)
    ).rejects.toMatchObject({ status: 503, code: "keys_unavailable" });
  });
});

describe("routes", () => {
  it("answers the health check without a login", async () => {
    expect((await send("GET", "/health")).status).toBe(200);
  });

  it.each([
    ["GET", "/"],
    ["GET", "/v1/sync"],
    ["POST", "/v1/account"],
  ])("does not know %s %s", async (method, path) => {
    expect((await send(method, path)).status).toBe(404);
  });

  it("slows down a single user, but nobody else", async () => {
    const [anna, ben] = [
      await createToken({ uid: "busy" }),
      await createToken({ uid: "ben" }),
    ];
    const statuses: number[] = [];
    for (let i = 0; i < 70; i++)
      statuses.push(
        (await send("POST", "/v1/sync", { token: anna, body })).status
      );

    expect(statuses[0]).toBe(200);
    expect(statuses).toContain(429);
    expect((await send("POST", "/v1/sync", { token: ben, body })).status).toBe(200);
  });
});
