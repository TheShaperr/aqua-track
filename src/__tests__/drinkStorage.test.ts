import AsyncStorage from "@react-native-async-storage/async-storage";
import { beforeEach, describe, expect, it } from "@jest/globals";

import store from "@/store";
import {
  addToHistory,
  removeFromHistory,
  setHistory,
} from "@/store/drinkHistory";
import { cleanupOldEntries, getDrinkHistory } from "@/utils/storage";
import { ONE_MONTH } from "@/utils/constants";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

const drink = (id: string, date = Date.now()): DrinkHistoryItem => ({
  id,
  date,
  quantity: 250,
  typeID: 1,
});

const storedIds = async () => (await getDrinkHistory()).map(({ id }) => id);

/** Let all pending storage operations finish */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

describe("local drink history", () => {
  beforeEach(async () => {
    store.dispatch(setHistory([]));
    await settle();
    await AsyncStorage.clear();
  });

  it("stores every drink when several are added at once", async () => {
    store.dispatch(addToHistory(drink("a")));
    store.dispatch(addToHistory(drink("b")));
    store.dispatch(addToHistory(drink("c")));
    await settle();

    expect(await storedIds()).toEqual(["a", "b", "c"]);
  });

  it("applies adding and removing in the right order", async () => {
    store.dispatch(addToHistory(drink("a")));
    store.dispatch(addToHistory(drink("b")));
    store.dispatch(removeFromHistory("a"));
    await settle();

    expect(await storedIds()).toEqual(["b"]);
    expect(store.getState().drinkHistory.map(({ id }) => id)).toEqual(["b"]);
  });

  it("removes only entries older than a month", async () => {
    const old = drink("old", Date.now() - ONE_MONTH - 1000);
    const recent = drink("recent", Date.now() - ONE_MONTH + 60_000);
    await AsyncStorage.setItem("drinkHistory", JSON.stringify([old, recent]));

    await cleanupOldEntries();

    expect(await storedIds()).toEqual(["recent"]);
  });

  it("copes with an empty storage", async () => {
    await cleanupOldEntries();

    expect(await getDrinkHistory()).toEqual([]);
  });

  it("keeps working after a failed write", async () => {
    const setItem = AsyncStorage.setItem as unknown as {
      mockImplementationOnce: (f: () => Promise<void>) => void;
    };
    setItem.mockImplementationOnce(() => Promise.reject(new Error("full")));

    store.dispatch(addToHistory(drink("lost")));
    store.dispatch(addToHistory(drink("kept")));
    await settle();

    expect(await storedIds()).toEqual(["kept"]);
  });
});
