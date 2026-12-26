import { HttpError } from "./errors";

export interface Drink {
  id: string;
  typeID: number;
  quantity: number;
  date: number;
}

export interface Profile {
  gender: string | null;
  exerciseLvl: string | null;
  measurementSystem: string | null;
  weight: number | null;
  dailyHydrationGoal: number;
  updatedAt: number;
}

export interface SyncInput {
  since: number;
  from: number;
  add: Drink[];
  remove: string[];
  profile: Profile | null;
  /** Entries that can never be saved, the phone has to stop sending them */
  rejected: string[];
}

export const MAX_BODY_BYTES = 256 * 1024;
export const MAX_CHANGES = 1000;

const ONE_DAY = 24 * 60 * 60 * 1000;
const FIRST_DATE = Date.UTC(2020, 0, 1);

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isNumber = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" && value >= min && value <= max;
const isInteger = (value: unknown, min: number, max: number): value is number =>
  isNumber(value, min, max) && Number.isInteger(value);
const isId = (value: unknown): value is string =>
  typeof value === "string" && /^[\w-]{1,64}$/.test(value);
const isNullOr = <T>(value: unknown, options: readonly T[]): value is T | null =>
  value === null || options.includes(value as T);

const isDrink = (value: unknown): value is Drink & Json =>
  isObject(value) &&
  isId(value.id) &&
  // The list of drinks belongs to the app, new ones must not need a new server
  isInteger(value.typeID, 1, 999) &&
  isNumber(value.quantity, 0, 100_000) &&
  isInteger(value.date, FIRST_DATE, Date.now() + 2 * ONE_DAY);

const isProfile = (value: unknown): value is Profile & Json =>
  isObject(value) &&
  isNullOr(value.gender, ["female", "male", "other"]) &&
  isNullOr(value.exerciseLvl, ["low", "mid", "high"]) &&
  isNullOr(value.measurementSystem, ["metric", "imperial"]) &&
  (value.weight === null || isNumber(value.weight, 1, 1000)) &&
  isNumber(value.dailyHydrationGoal, 0, 100_000) &&
  isInteger(value.updatedAt, 0, Number.MAX_SAFE_INTEGER);

const readList = (value: unknown): unknown[] => {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new HttpError(400, "invalid_body");
  if (value.length > MAX_CHANGES) throw new HttpError(413, "too_many_changes");
  return value;
};

/** Counts the bytes while reading, the length in the header may be missing */
const readBody = async (request: Request): Promise<unknown> => {
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";

  for await (const chunk of request.body ?? []) {
    bytes += chunk.byteLength;
    if (bytes > MAX_BODY_BYTES) throw new HttpError(413, "body_too_large");
    text += decoder.decode(chunk, { stream: true });
  }

  try {
    return JSON.parse(text + decoder.decode());
  } catch {
    throw new HttpError(400, "invalid_body");
  }
};

export const readSyncInput = async (request: Request): Promise<SyncInput> => {
  const body = await readBody(request);
  if (
    !isObject(body) ||
    !isInteger(body.since, 0, Number.MAX_SAFE_INTEGER) ||
    !isInteger(body.from, 0, Number.MAX_SAFE_INTEGER)
  )
    throw new HttpError(400, "invalid_body");

  const add = readList(body.add);
  const remove = readList(body.remove);
  const { profile } = body;

  return {
    since: body.since,
    from: body.from,
    add: add
      .filter(isDrink)
      .map(({ id, typeID, quantity, date }) => ({ id, typeID, quantity, date })),
    remove: remove.filter(isId),
    profile: isProfile(profile)
      ? // A phone whose clock is ahead must not win forever
        { ...profile, updatedAt: Math.min(profile.updatedAt, Date.now()) }
      : null,
    rejected: [
      ...add
        .filter((drink) => !isDrink(drink))
        .map((drink) => (isObject(drink) ? drink.id : null)),
      ...remove.filter((id) => !isId(id)),
    ].filter((id) => typeof id === "string"),
  };
};
