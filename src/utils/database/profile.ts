import { UserMetrics } from "@/models/UserMetrics";

import { ExerciseLevel } from "@/enums/settings/ExerciseLevel";
import { Gender } from "@/enums/settings/Gender";
import { MeasurementSystem } from "@/enums/settings/MeasurementSystem";

import {
  readAsyncStorage,
  runExclusive,
  writeAsyncStorage,
} from "@/utils/storage";

type ProfileMetrics = Pick<
  UserMetrics,
  | "gender"
  | "exerciseLvl"
  | "measurementSystem"
  | "weight"
  | "dailyHydrationGoal"
>;
/** The server keeps the profile with the latest change */
type Profile = ProfileMetrics & { updatedAt: number };
type LocalProfile = { profile: Profile; isSynced: boolean };

const getProfileKey = (userId: string) => `localProfile:${userId}`;

const toOption = <T extends string>(options: Record<string, T>, value: unknown) =>
  Object.values(options).find((option) => option === value) ?? null;

/** Earlier app versions stored some numbers as text, e.g. "99." */
const toNumber = (value: unknown, min: number, max: number) => {
  const number = parseFloat(String(value).replace(",", "."));
  return number >= min && number <= max ? number : null;
};

const toProfileMetrics = (
  metrics: Partial<Record<keyof UserMetrics, unknown>>
): ProfileMetrics => ({
  gender: toOption(Gender, metrics.gender),
  exerciseLvl: toOption(ExerciseLevel, metrics.exerciseLvl),
  measurementSystem: toOption(MeasurementSystem, metrics.measurementSystem),
  weight: toNumber(metrics.weight, 1, 1000),
  dailyHydrationGoal: toNumber(metrics.dailyHydrationGoal, 0, 100_000) ?? 0,
});

const isSameProfile = (a: ProfileMetrics, b: ProfileMetrics) =>
  a.gender === b.gender &&
  a.exerciseLvl === b.exerciseLvl &&
  a.measurementSystem === b.measurementSystem &&
  a.weight === b.weight &&
  a.dailyHydrationGoal === b.dailyHydrationGoal;

const readLocalProfile = (userId: string) =>
  runExclusive(getProfileKey(userId), () =>
    readAsyncStorage<LocalProfile | null>(getProfileKey(userId))
  );

/**
 * Remembers a change of the profile for the next sync.
 *
 * @param {*} userId - ID of currently logged in user
 * @param {*} userMetrics - current metrics on the device
 * @returns true if the user has changed something
 */
const saveProfileChange = (userId: string, userMetrics: UserMetrics) =>
  runExclusive(getProfileKey(userId), async () => {
    const key = getProfileKey(userId);
    const metrics = toProfileMetrics(userMetrics);
    const stored = await readAsyncStorage<LocalProfile | null>(key);
    if (stored && isSameProfile(stored.profile, metrics)) return false;

    // Nobody knows when a profile without a stored one was changed. With the
    // lowest date it never replaces a real change made on another device.
    const updatedAt = stored
      ? Math.max(Date.now(), stored.profile.updatedAt + 1)
      : 0;
    await writeAsyncStorage<LocalProfile>(key, {
      profile: { ...metrics, updatedAt },
      isSynced: false,
    });
    return stored !== null;
  });

/**
 * Stores the outcome of a sync.
 *
 * @param {*} userId - ID of currently logged in user
 * @param {*} sent - profile sent to the server
 * @param {*} received - newer profile of the server
 * @returns the profile the app has to show, null if nothing changes
 */
const saveSyncedProfile = (
  userId: string,
  sent: Profile | null,
  received: Profile | null
) =>
  runExclusive(getProfileKey(userId), async () => {
    const key = getProfileKey(userId);
    const stored = await readAsyncStorage<LocalProfile | null>(key);

    // Changed while the request was running, the next sync takes care of it
    const isOutdated =
      stored &&
      !stored.isSynced &&
      stored.profile.updatedAt !== sent?.updatedAt;
    const profile = received ?? sent;
    if (isOutdated || !profile) return null;

    await writeAsyncStorage<LocalProfile>(key, { profile, isSynced: true });
    return received;
  });

export {
  getProfileKey,
  readLocalProfile,
  saveProfileChange,
  saveSyncedProfile,
  toProfileMetrics,
};
export type { Profile, ProfileMetrics };
