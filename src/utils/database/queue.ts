import AsyncStorage from "@react-native-async-storage/async-storage";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

import {
  readAsyncStorage,
  runExclusive,
  writeAsyncStorage,
} from "@/utils/storage";

const LOCAL_DRINKS_TO_ADD_KEY = "localDrinksToAddSync";
const LOCAL_DRINKS_TO_REMOVE_KEY = "localDrinksToRemoveSync";

/** Lists of drinks waiting for the upload are kept per user, so that they never end up in another account */
const getQueueKey = (key: string, userId: string) => `${key}:${userId}`;

const readQueue = async (key: string, userId: string) => {
  const queue: DrinkHistoryItem[] | null = await readAsyncStorage(
    getQueueKey(key, userId)
  );
  return queue ?? [];
};

const updateQueue = (
  key: string,
  userId: string,
  update: (queue: DrinkHistoryItem[]) => DrinkHistoryItem[]
) =>
  runExclusive(getQueueKey(key, userId), async () => {
    const queue = await readQueue(key, userId);
    await writeAsyncStorage(getQueueKey(key, userId), update(queue));
  });

const removeFromQueue = (
  key: string,
  userId: string,
  drinks: DrinkHistoryItem[]
) => {
  if (drinks.length === 0) return;

  const ids = new Set(drinks.map((drink) => drink.id));
  return updateQueue(key, userId, (queue) =>
    queue.filter((drink) => !ids.has(drink.id))
  );
};

/** Earlier app versions kept one list for all users: hand it over to the current user */
const adoptLegacyQueue = async (key: string, userId: string) => {
  const legacyQueue: DrinkHistoryItem[] | null = await readAsyncStorage(key);
  if (!legacyQueue) return;

  await updateQueue(key, userId, (queue) => [...legacyQueue, ...queue]);
  await AsyncStorage.removeItem(key);
};

const adoptLegacyQueues = async (userId: string) => {
  await adoptLegacyQueue(LOCAL_DRINKS_TO_ADD_KEY, userId);
  await adoptLegacyQueue(LOCAL_DRINKS_TO_REMOVE_KEY, userId);
};

/**
 * Remembers a new drink until the server has confirmed it.
 *
 * @param {*} userId - ID of currently logged in user
 * @param {*} drink - drink object to be saved
 */
const addDrinkToUserHistory = (userId: string, drink: DrinkHistoryItem) =>
  updateQueue(LOCAL_DRINKS_TO_ADD_KEY, userId, (queue) => [...queue, drink]);

/**
 * Remembers the removal of a drink until the server has confirmed it.
 *
 * @param {*} userId - ID of currently logged in user
 * @param {*} drink - drink object to be removed
 */
const removeDrinkFromUserHistory = async (
  userId: string,
  drink: DrinkHistoryItem
) => {
  /**
   * The removal is needed even if the drink is still waiting for its upload,
   * because the server may already have received it
   */
  await updateQueue(LOCAL_DRINKS_TO_REMOVE_KEY, userId, (queue) => [
    ...queue,
    drink,
  ]);
  await removeFromQueue(LOCAL_DRINKS_TO_ADD_KEY, userId, [drink]);
};

const readAddedDrinks = (userId: string) =>
  readQueue(LOCAL_DRINKS_TO_ADD_KEY, userId);

const readRemovedDrinks = (userId: string) =>
  readQueue(LOCAL_DRINKS_TO_REMOVE_KEY, userId);

/** Forget the changes the server has confirmed */
const confirmDrinks = async (
  userId: string,
  added: DrinkHistoryItem[],
  removed: DrinkHistoryItem[]
) => {
  await removeFromQueue(LOCAL_DRINKS_TO_ADD_KEY, userId, added);
  await removeFromQueue(LOCAL_DRINKS_TO_REMOVE_KEY, userId, removed);
};

const getQueueKeys = (userId: string) =>
  [LOCAL_DRINKS_TO_ADD_KEY, LOCAL_DRINKS_TO_REMOVE_KEY].map((key) =>
    getQueueKey(key, userId)
  );

export {
  addDrinkToUserHistory,
  adoptLegacyQueues,
  confirmDrinks,
  getQueueKeys,
  readAddedDrinks,
  readRemovedDrinks,
  removeDrinkFromUserHistory,
};
