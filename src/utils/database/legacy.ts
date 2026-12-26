import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

import { ProfileMetrics, toProfileMetrics } from "./profile";
import { RequestError, sendAsUser } from "./request";

/**
 * Up to version 1.7 all data of a user was kept in one Firestore document.
 * It is only read, so that nothing gets lost when a user updates the app, or
 * when another device with an old version still writes to it.
 *
 * Firestore can be switched off by deleting the database. Locking it with rules
 * would look like a failed request and block the login.
 */

interface LegacyData {
  /** Changes whenever the document changes */
  version: string;
  /** False if the data of a device has already been merged into the document */
  isFirstLogin: boolean;
  userName: string | null;
  metrics: ProfileMetrics | null;
  drinks: DrinkHistoryItem[];
}

type FirestoreFields = Record<string, FirestoreValue>;
type FirestoreValue = {
  stringValue?: string;
  /** Sent as text, because it may be larger than a JavaScript number */
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  mapValue?: { fields?: FirestoreFields };
  arrayValue?: { values?: FirestoreValue[] };
};
type FirestoreDocument = { fields?: FirestoreFields; updateTime: string };
type StoredUser = {
  userAuth?: { userName?: string | null; firstLogin?: boolean | null };
  userMetrics?: Record<string, unknown>;
  userDrinkHistory?: DrinkHistoryItem[];
};

const toObject = (fields: FirestoreFields = {}): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, toValue(value)])
  );

const toValue = (value: FirestoreValue): unknown => {
  if (value.mapValue) return toObject(value.mapValue.fields);
  if (value.arrayValue) return (value.arrayValue.values ?? []).map(toValue);
  if (value.integerValue !== undefined) return Number(value.integerValue);
  return value.stringValue ?? value.doubleValue ?? value.booleanValue ?? null;
};

const getDocumentUrl = (userId: string) =>
  `https://firestore.googleapis.com/v1/projects/${process.env.EXPO_PUBLIC_PROJECT_ID}/databases/(default)/documents/users/${userId}`;

/** Runs a request and returns null if there is no document or no database anymore */
const ignoreMissing = async <T>(request: Promise<T>): Promise<T | null> => {
  try {
    return await request;
  } catch (error) {
    if (error instanceof RequestError && error.status === 404) return null;
    throw error;
  }
};

/**
 * Loads the Firestore document of the user.
 *
 * @param {*} userId - ID of the user
 * @param {*} knownVersion - version that has already been loaded
 * @returns null if there is no document or no newer version of it
 */
const loadLegacyData = async (
  userId: string,
  knownVersion?: string | null
): Promise<LegacyData | null> => {
  const url = getDocumentUrl(userId);

  if (knownVersion) {
    // The whole document can have several hundred kilobytes
    const current = await ignoreMissing(
      sendAsUser<FirestoreDocument>(
        userId,
        "GET",
        `${url}?mask.fieldPaths=userAuth.uid`
      )
    );
    if (!current || current.updateTime === knownVersion) return null;
  }

  const document = await ignoreMissing(
    sendAsUser<FirestoreDocument>(userId, "GET", url)
  );
  if (!document) return null;

  const { userAuth, userMetrics, userDrinkHistory }: StoredUser = toObject(
    document.fields
  );
  return {
    version: document.updateTime,
    isFirstLogin: userAuth?.firstLogin !== false,
    userName: userAuth?.userName || null,
    metrics: userMetrics ? toProfileMetrics(userMetrics) : null,
    drinks: userDrinkHistory ?? [],
  };
};

const deleteLegacyData = (userId: string) =>
  ignoreMissing(sendAsUser(userId, "DELETE", getDocumentUrl(userId)));

export { loadLegacyData, deleteLegacyData };
