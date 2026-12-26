import { jest } from "@jest/globals";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";
import { Profile } from "@/utils/database";

const API_URL = "https://api.example.com";
const FIRESTORE_URL = "https://firestore.googleapis.com/v1/projects/test";

process.env.EXPO_PUBLIC_API_URL = API_URL;
process.env.EXPO_PUBLIC_PROJECT_ID = "test";

type StoredDrink = DrinkHistoryItem & { rev: number; removed: boolean };
type StoredUser = {
  rev: number;
  drinks: Map<string, StoredDrink>;
  profile: (Profile & { rev: number }) | null;
};
type SyncBody = {
  since: number;
  from: number;
  add: DrinkHistoryItem[];
  remove: string[];
  profile: Profile | null;
};
type LegacyUser = {
  userAuth?: object;
  userMetrics?: object;
  userDrinkHistory?: DrinkHistoryItem[];
};

const reply = (status: number, body: unknown = null) =>
  ({ ok: status < 400, status, json: async () => body }) as Response;

const toFirestoreValue = (value: unknown): object => {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number")
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  if (typeof value === "string") return { stringValue: value };
  // Firestore leaves out empty lists
  if (Array.isArray(value))
    return {
      arrayValue: value.length ? { values: value.map(toFirestoreValue) } : {},
    };
  return { mapValue: { fields: toFirestoreFields(value) } };
};
const toFirestoreFields = (value: object) =>
  Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [key, toFirestoreValue(entry)])
  );

/**
 * In-memory replacement for the server and for the Firestore documents of
 * earlier app versions. The server behaves like the one in `server/`: every
 * change gets a revision, removed drinks never come back, and the profile with
 * the latest change wins.
 */
export const fakeCloud = {
  users: new Map<string, StoredUser>(),
  legacyUsers: new Map<string, { data: LegacyUser; version: number }>(),
  isServerDown: false,
  isFirestoreDown: false,
  /** Runs before the server answers the next sync */
  duringSync: null as null | (() => Promise<void>),
  /** The server saves the next sync, but the answer never arrives */
  loseNextAnswer: false,
  requests: [] as string[],

  reset() {
    this.users.clear();
    this.legacyUsers.clear();
    this.isServerDown = false;
    this.isFirestoreDown = false;
    this.duringSync = null;
    this.loseNextAnswer = false;
    this.requests = [];
    globalThis.fetch = jest.fn(this.fetch) as typeof fetch;
  },

  setLegacyUser(userId: string, data: LegacyUser) {
    const version = (this.legacyUsers.get(userId)?.version ?? 0) + 1;
    this.legacyUsers.set(userId, { data, version });
  },

  drinks(userId: string) {
    const drinks = [...(this.users.get(userId)?.drinks.values() ?? [])];
    return drinks
      .filter(({ removed }) => !removed)
      .sort((a, b) => a.date - b.date);
  },
  ids(userId: string) {
    return this.drinks(userId).map(({ id }) => id);
  },

  /** A sync of any phone of the user */
  sync(userId: string, body: Partial<SyncBody>) {
    const { since = 0, from = 0, add = [], remove = [], profile } = body;
    const user = this.users.get(userId) ?? {
      rev: 0,
      drinks: new Map<string, StoredDrink>(),
      profile: null,
    };
    const reset = since > user.rev;
    const isNew = ({ rev }: { rev: number }) => reset || rev > since;

    if (add.length > 0 || remove.length > 0 || profile) {
      user.rev += 1;
      this.users.set(userId, user);
    }
    add.forEach((drink) => {
      if (!user.drinks.has(drink.id))
        user.drinks.set(drink.id, { ...drink, rev: user.rev, removed: false });
    });
    remove.forEach((id) => {
      if (!user.drinks.get(id)?.removed)
        user.drinks.set(id, {
          id,
          typeID: 0,
          quantity: 0,
          date: 0,
          rev: user.rev,
          removed: true,
        });
    });
    if (
      profile &&
      (!user.profile || profile.updatedAt > user.profile.updatedAt)
    )
      user.profile = { ...profile, rev: user.rev };

    const changed = [...user.drinks.values()].filter(isNew);
    return {
      rev: user.rev,
      drinks: changed
        .filter(({ removed, date }) => !removed && date >= from)
        .map(({ id, typeID, quantity, date }) => ({
          id,
          typeID,
          quantity,
          date,
        })),
      removed: changed.filter(({ removed }) => removed).map(({ id }) => id),
      profile:
        user.profile && isNew(user.profile)
          ? { ...user.profile, rev: undefined }
          : null,
      rejected: [],
      reset,
    };
  },

  fetch: async (url: unknown, request?: RequestInit): Promise<Response> => {
    const method = request?.method ?? "GET";
    const address = String(url);
    const headers = request?.headers as Record<string, string>;
    const userId = headers.Authorization?.replace("Bearer token-of-", "") ?? "";
    fakeCloud.requests.push(`${method} ${address}`);
    await Promise.resolve();

    if (address.startsWith(FIRESTORE_URL)) {
      if (fakeCloud.isFirestoreDown) throw new Error("Network request failed");
      if (!address.includes(`/documents/users/${userId}`)) return reply(403);

      if (method === "DELETE") {
        fakeCloud.legacyUsers.delete(userId);
        return reply(200, {});
      }
      const user = fakeCloud.legacyUsers.get(userId);
      if (!user) return reply(404, { error: { status: "NOT_FOUND" } });

      const isShort = address.endsWith("?mask.fieldPaths=userAuth.uid");
      return reply(200, {
        updateTime: `version ${user.version}`,
        ...(!isShort && { fields: toFirestoreFields(user.data) }),
      });
    }

    if (fakeCloud.isServerDown) throw new Error("Network request failed");

    if (method === "POST" && address === `${API_URL}/v1/sync`) {
      const duringSync = fakeCloud.duringSync;
      fakeCloud.duringSync = null;
      const answer = fakeCloud.sync(
        userId,
        JSON.parse(String(request?.body)) as SyncBody
      );
      await duringSync?.();
      if (fakeCloud.loseNextAnswer) {
        fakeCloud.loseNextAnswer = false;
        throw new Error("Network request failed");
      }
      return reply(200, JSON.parse(JSON.stringify(answer)));
    }
    if (method === "DELETE" && address === `${API_URL}/v1/account`) {
      fakeCloud.users.delete(userId);
      return reply(204);
    }
    return reply(404);
  },
};

/** The part of a Firebase user the requests need */
export const fakeUser = (uid: string) => ({
  uid,
  getIdToken: async () => `token-of-${uid}`,
});
