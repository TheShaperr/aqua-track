import { applyD1Migrations } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { exportJWK, generateKeyPair, SignJWT, type CryptoKey } from "jose";
import { vi } from "vitest";

import { type SyncResult } from "../src/data";

const PROJECT = env.FIREBASE_PROJECT_ID;

const google = await generateKeyPair("RS256");
const stranger = await generateKeyPair("RS256");
const publicKey = { ...(await exportJWK(google.publicKey)), kid: "key", alg: "RS256" };

/** Answers instead of Google when the server loads the public keys */
export const mockGoogleKeys = () =>
  vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async () => Response.json({ keys: [publicKey] }));

interface TokenOptions {
  uid?: string;
  project?: string;
  issuer?: string;
  expiresIn?: number;
  key?: CryptoKey;
}

const now = () => Math.floor(Date.now() / 1000);

export const createToken = ({
  uid = "anna",
  project = PROJECT,
  issuer = `https://securetoken.google.com/${project}`,
  expiresIn = 3600,
  key = google.privateKey,
}: TokenOptions = {}) =>
  new SignJWT({ auth_time: now() - 60 })
    .setProtectedHeader({ alg: "RS256", kid: "key" })
    .setSubject(uid)
    .setAudience(project)
    .setIssuer(issuer)
    .setIssuedAt(now() - 60)
    .setExpirationTime(now() + expiresIn)
    .sign(key);

export const strangersKey = stranger.privateKey;

export const send = async (
  method: string,
  path: string,
  { token, body }: { token?: string; body?: unknown } = {}
): Promise<Response> =>
  exports.default.fetch(
    new Request(`https://api.example.com${path}`, {
      method,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      ...(body !== undefined && {
        body: typeof body === "string" ? body : JSON.stringify(body),
      }),
    })
  );

export const requestSync = async (uid: string, body: object = {}) =>
  send("POST", "/v1/sync", {
    token: await createToken({ uid }),
    body: { since: 0, from: 0, ...body },
  });

export const sync = async (uid: string, body: object = {}) => {
  const response = await requestSync(uid, body);
  if (response.status !== 200) throw new Error(await response.text());
  return response.json<SyncResult>();
};

export const resetDatabase = async () => {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  await env.DB.batch(
    ["drinks", "profiles", "users", "deleted_accounts"].map((table) =>
      env.DB.prepare(`DELETE FROM ${table}`)
    )
  );
};
