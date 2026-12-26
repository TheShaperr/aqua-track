import AsyncStorage from "@react-native-async-storage/async-storage";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";
import { UserMetrics } from "@/models/UserMetrics";

import { applyDrinkChanges } from "@/store/drinkHistory";

import {
  readAsyncStorage,
  runExclusive,
  writeAsyncStorage,
} from "@/utils/storage";
import { ONE_MONTH } from "@/utils/constants";

import { deleteLegacyData, loadLegacyData } from "./legacy";
import {
  getProfileKey,
  Profile,
  ProfileMetrics,
  readLocalProfile,
  saveSyncedProfile,
  toProfileMetrics,
} from "./profile";
import {
  adoptLegacyQueues,
  confirmDrinks,
  getQueueKeys,
  readAddedDrinks,
  readRemovedDrinks,
} from "./queue";
import { sendAsUser } from "./request";

/** The server accepts up to 1000 changes and 256 kB per request */
const MAX_CHANGES = 500;

interface SyncState {
  /** Everything up to this revision of the server is on the device */
  rev: number;
  /** Version of the Firestore document that has been copied to the server */
  legacyVersion: string | null;
}

interface Changes {
  add: DrinkHistoryItem[];
  remove: string[];
  profile: Profile | null;
}

interface Answer {
  rev: number;
  drinks: DrinkHistoryItem[];
  removed: string[];
  profile: Profile | null;
  rejected: string[];
  reset: boolean;
}

interface SyncResult {
  drinks: DrinkHistoryItem[];
  removed: string[];
  profile: Profile | null;
  /** Name in the Firestore document, if it has just been read */
  userName: string | null;
}

interface SyncOptions {
  /** Drinks on the device, uploaded if this user was never synced before */
  localHistory: DrinkHistoryItem[];
  /** Look for changes in Firestore made by old app versions */
  checkLegacy: boolean;
  /** Shows the result in the app and returns false if that is no longer possible */
  onResult: (result: SyncResult) => Promise<boolean>;
}

const NO_CHANGES: Changes = { add: [], remove: [], profile: null };

const getStateKey = (userId: string) => `syncState:${userId}`;

const runSyncExclusive = <T>(userId: string, task: () => Promise<T>) =>
  runExclusive(`databaseSync:${userId}`, task);

const getApiUrl = (path: string) =>
  `${process.env.EXPO_PUBLIC_API_URL}/v1/${path}`;

const getIds = (drinks: DrinkHistoryItem[]) => drinks.map(({ id }) => id);

const uniqueDrinks = (drinks: DrinkHistoryItem[]) => [
  ...new Map(drinks.map((drink) => [drink.id, drink])).values(),
];

/**
 * Sends changes to the server and collects everything that is new since `since`.
 * A repeated request changes nothing, so it does not matter if an answer gets lost.
 */
const exchange = async (
  userId: string,
  since: number,
  { add, remove, profile }: Changes
): Promise<Answer> => {
  const from = Date.now() - ONE_MONTH;
  const drinks = new Map<string, DrinkHistoryItem>();
  const removed = new Set<string>();
  const result = { rev: since, profile: null as Profile | null, reset: false };
  const rejected: string[] = [];

  const changeCount = Math.max(add.length, remove.length, 1);
  const requestCount = Math.ceil(changeCount / MAX_CHANGES);
  for (let i = 0; i < requestCount; i++) {
    const [start, end] = [i * MAX_CHANGES, (i + 1) * MAX_CHANGES];
    const answer = await sendAsUser<Answer>(userId, "POST", getApiUrl("sync"), {
      since: result.rev,
      from,
      // Entries of earlier app versions have more fields
      add: add
        .slice(start, end)
        .map(({ id, typeID, quantity, date }) => ({ id, typeID, quantity, date })),
      remove: remove.slice(start, end),
      // The first login is only complete when the server has a profile
      profile: i === requestCount - 1 ? profile : null,
    });

    answer.drinks.forEach((drink) => drinks.set(drink.id, drink));
    answer.removed.forEach((id) => {
      drinks.delete(id);
      removed.add(id);
    });
    rejected.push(...answer.rejected);
    result.rev = answer.rev;
    result.profile = answer.profile ?? result.profile;
    result.reset = result.reset || answer.reset;
  }

  if (rejected.length > 0) {
    console.error("The server can't save these drinks:", rejected);
  }

  return {
    ...result,
    drinks: [...drinks.values()],
    removed: [...removed],
    rejected,
  };
};

/** Any change made by the user is newer than a profile of an earlier app version */
const asOldest = (metrics: ProfileMetrics): Profile => ({
  ...metrics,
  updatedAt: 0,
});

const sync = async (userId: string, options: SyncOptions): Promise<void> => {
  const { localHistory, checkLegacy, onResult } = options;

  await adoptLegacyQueues(userId);
  const state = await readAsyncStorage<SyncState | null>(getStateKey(userId));

  // An unreachable Firestore must not stop the sync with the server
  const legacy =
    checkLegacy || !state
      ? await loadLegacyData(userId, state?.legacyVersion).catch((error) => {
          console.error("Error reading the Firestore document:", error);
          return null;
        })
      : null;

  const [added, removed, local] = await Promise.all([
    readAddedDrinks(userId),
    readRemovedDrinks(userId),
    readLocalProfile(userId),
  ]);

  const changedProfile = local && !local.isSynced ? local.profile : null;
  let profile = state ? changedProfile : local?.profile ?? null;
  // Without a weight, the profile on the device was never completed
  if (!state && !profile?.weight && legacy?.metrics?.weight) {
    profile = asOldest(legacy.metrics);
  }

  const answer = await exchange(userId, state?.rev ?? 0, {
    add: uniqueDrinks([
      ...(legacy?.drinks ?? []),
      ...(state ? [] : localHistory),
      ...added,
    ]),
    remove: getIds(removed),
    profile,
  });

  if (answer.reset) {
    // The server lost data, start again with everything on the device
    await AsyncStorage.removeItem(getStateKey(userId));
    return sync(userId, options);
  }

  // A drink may have been removed while the request was running
  const removedMeanwhile = new Set(getIds(await readRemovedDrinks(userId)));
  const isShown = await onResult({
    drinks: answer.drinks.filter(({ id }) => !removedMeanwhile.has(id)),
    removed: answer.removed,
    profile: await saveSyncedProfile(userId, profile, answer.profile),
    userName: legacy?.userName ?? null,
  });
  await confirmDrinks(userId, added, removed);

  // Saved last: if the app gets closed before, the server sends everything again
  if (isShown) {
    await writeAsyncStorage<SyncState>(getStateKey(userId), {
      rev: answer.rev,
      legacyVersion: legacy?.version ?? state?.legacyVersion ?? null,
    });
  }
};

/**
 * Exchanges all changes with the server.
 *
 * Changes of the device are kept until the server has confirmed them, so after a
 * failed request they are simply sent with the next sync.
 *
 * @param {*} userId - ID of currently logged in user
 */
const syncWithServer = (userId: string, options: SyncOptions) =>
  runSyncExclusive(userId, async () => {
    try {
      await sync(userId, options);
    } catch (error) {
      console.error("Error syncing, keeping the changes for later:", error);
    }
  });

/**
 * Loads the data of a user who just signed in. On the first login, the data of
 * the device becomes part of the account.
 *
 * A failed request is thrown, so that it can't be mistaken for a new user
 * without data.
 *
 * @param {*} userId - ID of the user
 * @param {*} localHistory - drink history on the device
 * @param {*} localMetrics - user metrics on the device
 */
const loadUserData = (
  userId: string,
  localHistory: DrinkHistoryItem[],
  localMetrics: UserMetrics
): Promise<SyncResult> =>
  runSyncExclusive(userId, async () => {
    await adoptLegacyQueues(userId);
    const legacy = await loadLegacyData(userId);
    const stored = await exchange(userId, 0, NO_CHANGES);
    const isFirstLogin = !stored.profile && (legacy?.isFirstLogin ?? true);

    const [added, removed, local] = await Promise.all([
      readAddedDrinks(userId),
      readRemovedDrinks(userId),
      readLocalProfile(userId),
    ]);

    let profile = local && !local.isSynced ? local.profile : null;
    if (!profile && !stored.profile) {
      profile = asOldest(
        legacy?.metrics?.weight ? legacy.metrics : toProfileMetrics(localMetrics)
      );
    }

    const answer = await exchange(userId, 0, {
      add: uniqueDrinks([
        ...(legacy?.drinks ?? []),
        ...(isFirstLogin ? localHistory : []),
        ...added,
      ]),
      remove: getIds(removed),
      profile,
    });

    await saveSyncedProfile(userId, profile, answer.profile);
    await confirmDrinks(userId, added, removed);
    await writeAsyncStorage<SyncState>(getStateKey(userId), {
      rev: answer.rev,
      legacyVersion: legacy?.version ?? null,
    });

    return {
      drinks: isFirstLogin
        ? applyDrinkChanges(localHistory, answer)
        : answer.drinks,
      removed: answer.removed,
      profile: answer.profile,
      userName: legacy?.userName ?? null,
    };
  });

/** Deletes all data of the user everywhere but on the screen of this device */
const deleteUserData = (userId: string) =>
  runSyncExclusive(userId, async () => {
    // The server has everything, so it comes last in case a request fails
    await deleteLegacyData(userId);
    await sendAsUser(userId, "DELETE", getApiUrl("account"));

    const keys = [
      getStateKey(userId),
      getProfileKey(userId),
      ...getQueueKeys(userId),
    ];
    await Promise.all(keys.map((key) => AsyncStorage.removeItem(key)));
  });

export { deleteUserData, loadUserData, syncWithServer };
export type { SyncResult };
