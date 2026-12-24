import {
  DocumentData,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { firestore } from "../../../firebase";
import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  readAsyncStorage,
  runExclusive,
  writeAsyncStorage,
} from "@/utils/storage";

const LOCAL_DRINKS_TO_ADD_KEY = "localDrinksToAddSync";
const LOCAL_DRINKS_TO_REMOVE_KEY = "localDrinksToRemoveSync";

/**
 * This function syncs data to the Firestore database
 *
 * @param {*} userId - Firestore ID of currently logged in user
 * @param {*} data - data to sync to the database
 * @returns true if the data was saved, false if the request failed
 */
const updateUserData = async <T extends DocumentData>(
  userId: string,
  data: T
): Promise<boolean> => {
  const userDocRef = doc(firestore, "users", userId);
  try {
    await setDoc(userDocRef, data, { merge: true }); // Merges data with existing document
    console.log("--------------");
    console.log("Document successfully updated!");
    console.log("--------------");
    return true;
  } catch (error) {
    console.log("--------------");
    console.error("Error updating document:", error);
    console.log("--------------");
    return false;
  }
};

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

/**
 * Saves a new drink to the user's drink history in the database.
 *
 * The drink is stored locally until the upload succeeded. In the event of no
 * internet connection or a failed request, it will be uploaded with the next sync.
 *
 * @param {*} userId - Firestore ID of currently logged in user
 * @param {*} drink - drink object to be saved
 * @param {*} isInternetReachable - flag indicating internet connection
 */
const addDrinkToUserHistory = async (
  userId: string,
  drink: DrinkHistoryItem,
  isInternetReachable: boolean
) => {
  await updateQueue(LOCAL_DRINKS_TO_ADD_KEY, userId, (queue) => [
    ...queue,
    drink,
  ]);

  if (isInternetReachable) {
    await syncSavedChangesToDatabase(userId);
  }
};

/**
 * Removes a drink from the user's drink history in the database.
 *
 * The removal is stored locally until it succeeded. In the event of no
 * internet connection or a failed request, it will be repeated with the next sync.
 *
 * @param {*} userId - Firestore ID of currently logged in user
 * @param {*} drink - drink object to be removed
 * @param {*} isInternetReachable - flag indicating internet connection
 */
const removeDrinkFromUserHistory = async (
  userId: string,
  drink: DrinkHistoryItem,
  isInternetReachable: boolean
) => {
  /**
   * The removal is needed even if the drink is still waiting for its upload,
   * because the database may already have received it
   */
  await updateQueue(LOCAL_DRINKS_TO_REMOVE_KEY, userId, (queue) => [
    ...queue,
    drink,
  ]);
  await removeFromQueue(LOCAL_DRINKS_TO_ADD_KEY, userId, [drink]);

  if (isInternetReachable) {
    await syncSavedChangesToDatabase(userId);
  }
};

const uploadAddedDrinks = async (userId: string) => {
  const drinksToAdd = await readQueue(LOCAL_DRINKS_TO_ADD_KEY, userId);
  if (drinksToAdd.length === 0) return;

  await updateDoc(doc(firestore, "users", userId), {
    userDrinkHistory: arrayUnion(...drinksToAdd),
  });
  await removeFromQueue(LOCAL_DRINKS_TO_ADD_KEY, userId, drinksToAdd);
};

const uploadRemovedDrinks = async (userId: string) => {
  const drinksToRemove = await readQueue(LOCAL_DRINKS_TO_REMOVE_KEY, userId);
  if (drinksToRemove.length === 0) return;

  const userDocRef = doc(firestore, "users", userId);
  const userDoc = await getDoc(userDocRef);

  /** arrayRemove needs the exact entries of the database, which may have more fields than the local ones */
  const idsToRemove = new Set(drinksToRemove.map((drink) => drink.id));
  const storedHistory: DrinkHistoryItem[] =
    userDoc.data()?.userDrinkHistory ?? [];
  const storedDrinks = storedHistory.filter((drink) =>
    idsToRemove.has(drink.id)
  );

  if (storedDrinks.length > 0) {
    await updateDoc(userDocRef, {
      userDrinkHistory: arrayRemove(...storedDrinks),
    });
  }
  await removeFromQueue(LOCAL_DRINKS_TO_REMOVE_KEY, userId, drinksToRemove);
};

/**
 * Syncs locally saved drink history changes to the user's database record.
 *
 * This function reads locally saved drink history additions and deletions from
 * async storage and applies these changes to the user's document in Firestore.
 * Changes are only cleared locally once Firestore has confirmed them. After a
 * failed request they are kept for the next sync.
 *
 * @param {*} userId - Firestore ID of currently logged in user
 */
const syncSavedChangesToDatabase = (userId: string) =>
  runExclusive(`databaseSync:${userId}`, async () => {
    try {
      await adoptLegacyQueue(LOCAL_DRINKS_TO_ADD_KEY, userId);
      await adoptLegacyQueue(LOCAL_DRINKS_TO_REMOVE_KEY, userId);

      await uploadAddedDrinks(userId);
      await uploadRemovedDrinks(userId);
    } catch (error) {
      console.error("Error syncing drinks, keeping them for later:", error);
    }
  });

export {
  updateUserData,
  removeDrinkFromUserHistory,
  addDrinkToUserHistory,
  syncSavedChangesToDatabase,
};
