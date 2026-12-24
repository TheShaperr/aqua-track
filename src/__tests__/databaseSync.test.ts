import AsyncStorage from "@react-native-async-storage/async-storage";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { fakeFirestore } from "@/__tests__/helpers/fakeFirestore";
import {
  addDrinkToUserHistory,
  loadUserData,
  removeDrinkFromUserHistory,
  syncSavedChangesToDatabase,
  updateUserData,
} from "@/utils/database";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

jest.mock(
  "firebase/firestore",
  () =>
    jest.requireActual<typeof import("./helpers/fakeFirestore")>(
      "./helpers/fakeFirestore"
    ).firestoreModule
);
jest.mock("../../firebase", () => ({ firestore: {} }));

const drink = (id: string): DrinkHistoryItem => ({
  id,
  date: 1_700_000_000_000,
  quantity: 250,
  typeID: 1,
});

const ids = (userId: string) =>
  fakeFirestore.history(userId).map(({ id }) => id);

describe("database sync", () => {
  beforeEach(async () => {
    fakeFirestore.reset();
    fakeFirestore.users = { anna: {}, ben: {} };
    await AsyncStorage.clear();
  });

  it("uploads a drink right away when online", async () => {
    await addDrinkToUserHistory("anna", drink("a"), true);

    expect(ids("anna")).toEqual(["a"]);
  });

  it("uploads drinks added offline once the connection is back", async () => {
    await addDrinkToUserHistory("anna", drink("a"), false);
    await addDrinkToUserHistory("anna", drink("b"), false);
    expect(ids("anna")).toEqual([]);

    await syncSavedChangesToDatabase("anna");

    expect(ids("anna")).toEqual(["a", "b"]);
  });

  it("keeps all drinks that are added offline at the same time", async () => {
    await Promise.all(
      ["a", "b", "c"].map((id) =>
        addDrinkToUserHistory("anna", drink(id), false)
      )
    );
    await syncSavedChangesToDatabase("anna");

    expect(ids("anna")).toEqual(["a", "b", "c"]);
  });

  it("retries a drink whose online upload failed", async () => {
    fakeFirestore.failingRequests = true;
    await addDrinkToUserHistory("anna", drink("a"), true);
    expect(ids("anna")).toEqual([]);

    fakeFirestore.failingRequests = false;
    await addDrinkToUserHistory("anna", drink("b"), true);

    expect(ids("anna")).toEqual(["a", "b"]);
  });

  it("keeps drinks while the user's document does not exist yet", async () => {
    delete fakeFirestore.users.anna;
    await addDrinkToUserHistory("anna", drink("a"), true);

    fakeFirestore.users.anna = {};
    await syncSavedChangesToDatabase("anna");

    expect(ids("anna")).toEqual(["a"]);
  });

  it("does not lose a drink that is added during a running sync", async () => {
    await addDrinkToUserHistory("anna", drink("a"), false);
    fakeFirestore.beforeWrite = async () => {
      fakeFirestore.beforeWrite = null;
      await addDrinkToUserHistory("anna", drink("b"), false);
    };
    await syncSavedChangesToDatabase("anna");
    await syncSavedChangesToDatabase("anna");

    expect(ids("anna")).toEqual(["a", "b"]);
  });

  it("never uploads drinks to the account of another user", async () => {
    await addDrinkToUserHistory("anna", drink("a"), false);

    await syncSavedChangesToDatabase("ben");
    expect(ids("ben")).toEqual([]);

    await syncSavedChangesToDatabase("anna");
    expect(ids("anna")).toEqual(["a"]);
  });

  it("uploads changes saved by an earlier app version exactly once", async () => {
    fakeFirestore.users.anna = { userDrinkHistory: [drink("old")] };
    await AsyncStorage.setItem(
      "localDrinksToAddSync",
      JSON.stringify([drink("a")])
    );
    await AsyncStorage.setItem(
      "localDrinksToRemoveSync",
      JSON.stringify([drink("old")])
    );

    await syncSavedChangesToDatabase("anna");
    await syncSavedChangesToDatabase("ben");

    expect(ids("anna")).toEqual(["a"]);
    expect(ids("ben")).toEqual([]);
  });

  it("removes a drink stored with the fields of an earlier app version", async () => {
    const stored = { ...drink("a"), label: "drinks.water", abv: 0 };
    fakeFirestore.users.anna = { userDrinkHistory: [stored, drink("b")] };

    await removeDrinkFromUserHistory("anna", drink("a"), false);
    await syncSavedChangesToDatabase("anna");

    expect(ids("anna")).toEqual(["b"]);
  });

  it("repeats a removal that failed", async () => {
    fakeFirestore.users.anna = { userDrinkHistory: [drink("a")] };
    fakeFirestore.failingRequests = true;
    await removeDrinkFromUserHistory("anna", drink("a"), true);
    expect(ids("anna")).toEqual(["a"]);

    fakeFirestore.failingRequests = false;
    await syncSavedChangesToDatabase("anna");

    expect(ids("anna")).toEqual([]);
  });

  it("does not bring back a drink that is removed while it is uploaded", async () => {
    let removal: Promise<void> | undefined;
    fakeFirestore.beforeWrite = async () => {
      fakeFirestore.beforeWrite = null;
      removal = removeDrinkFromUserHistory("anna", drink("a"), true);
    };
    await addDrinkToUserHistory("anna", drink("a"), true);
    await removal;

    expect(ids("anna")).toEqual([]);
  });

  it("tells a missing user apart from a failed request", async () => {
    delete fakeFirestore.users.anna;
    expect(await loadUserData("anna")).toBeNull();

    fakeFirestore.failingRequests = true;
    await expect(loadUserData("anna")).rejects.toThrow("unavailable");
  });

  it("reports whether the user data was saved", async () => {
    expect(await updateUserData("anna", { userMetrics: {} })).toBe(true);

    fakeFirestore.failingRequests = true;
    expect(await updateUserData("anna", { userMetrics: {} })).toBe(false);
  });
});
