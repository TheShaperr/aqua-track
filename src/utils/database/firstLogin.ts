import { DocumentData } from "firebase/firestore";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";
import { UserMetrics } from "@/models/UserMetrics";

/**
 * Combines the data stored in the database with the data on the device for the
 * first login. Some older accounts lack the `firstLogin` flag and therefore count
 * as first login although they have a history, which must not be overwritten.
 *
 * @param storedData - data of the user in the database, null if there is none yet
 * @param localMetrics - user metrics on the device
 * @param localHistory - drink history on the device
 */
const mergeFirstLoginData = (
  storedData: DocumentData | null,
  localMetrics: UserMetrics,
  localHistory: DrinkHistoryItem[]
): { userMetrics: UserMetrics; userDrinkHistory: DrinkHistoryItem[] } => {
  const storedHistory: DrinkHistoryItem[] = storedData?.userDrinkHistory ?? [];
  const storedIds = new Set(storedHistory.map((drink) => drink.id));

  return {
    // Without a weight, the profile in the database was never completed
    userMetrics: storedData?.userMetrics?.weight
      ? storedData.userMetrics
      : localMetrics,
    userDrinkHistory: [
      ...storedHistory,
      ...localHistory.filter((drink) => !storedIds.has(drink.id)),
    ],
  };
};

export { mergeFirstLoginData };
