import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

import { readAsyncStorage } from "@/utils/storage/readAsyncStorage";
import { ONE_MONTH } from "@/utils/constants";
import { runExclusive } from "./runExclusive";
import { writeAsyncStorage } from "./writeAsyncStorage";

const DRINK_HISTORY_KEY = "drinkHistory";

/**
 * @returns drink history of user saved locally in
 * AsyncStorage
 */
const getDrinkHistory = async () => {
  try {
    const drinkHistory: DrinkHistoryItem[] | null = await readAsyncStorage(
      DRINK_HISTORY_KEY
    );

    if (!drinkHistory) {
      return [];
    }

    return drinkHistory;
  } catch (error) {
    console.error("Error in getDrinkHistory:", error);
    return new Array<DrinkHistoryItem>();
  }
};

/**
 * Change the drink history in the AsyncStorage. Changes are applied one after
 * another, so that quickly added drinks can't overwrite each other.
 */
const updateDrinkHistory = (
  update: (history: DrinkHistoryItem[]) => DrinkHistoryItem[]
) =>
  runExclusive(DRINK_HISTORY_KEY, async () => {
    const history = await getDrinkHistory();
    const updatedHistory = update(history);
    if (updatedHistory === history) return;

    await writeAsyncStorage(DRINK_HISTORY_KEY, updatedHistory);
  });

/**
 * Remove entries older than
 * one month from the AsyncStorage
 */
const cleanupOldEntries = async () => {
  const oneMonthAgo = Date.now() - ONE_MONTH;
  await updateDrinkHistory((history) => {
    const filteredHistory = history.filter(
      (drink) => new Date(drink.date).getTime() >= oneMonthAgo
    );
    return filteredHistory.length === history.length ? history : filteredHistory;
  });
};

export { getDrinkHistory, updateDrinkHistory, cleanupOldEntries };
