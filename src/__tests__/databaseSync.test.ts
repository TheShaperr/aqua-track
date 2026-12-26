import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { AppState } from "react-native";
import { act } from "react-test-renderer";

import { fakeCloud, fakeUser } from "@/__tests__/helpers/fakeCloud";
import { renderHook } from "@/__tests__/helpers/renderHook";

import store from "@/store";
import { setHistory } from "@/store/drinkHistory";
import { setNetworkStatus } from "@/store/general";
import { setUserAuth, setUserMetrics } from "@/store/userData";

import { useDatabaseSync } from "@/hooks/useDatabaseSync";
import { useDrinkManager } from "@/hooks/useDrinkManager";
import { drinkTypeList } from "@/utils/maps";
import { getDrinkHistory } from "@/utils/storage";
import {
  initialUserAuth,
  initialUserMetrics,
  ONE_MONTH,
} from "@/utils/constants";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";
import { ExerciseLevel } from "@/enums/settings/ExerciseLevel";
import { Gender } from "@/enums/settings/Gender";
import { MeasurementSystem } from "@/enums/settings/MeasurementSystem";

const mockAuth = {
  currentUser: null as null | (ReturnType<typeof fakeUser> & object),
  authStateReady: async () => {},
};
const mockUpdateProfile = jest.fn(async (..._: unknown[]) => {});

jest.mock("firebase/auth", () => ({
  getAuth: () => mockAuth,
  updateProfile: (...args: unknown[]) => mockUpdateProfile(...args),
}));
jest.mock("@/utils/healthkit-api", () => ({
  addWaterToHealthKit: () => {},
  deleteWaterFromHealthKit: () => {},
}));

const NOW = Date.now();

const drink = (id: string, date = NOW - 60_000): DrinkHistoryItem => ({
  id,
  date,
  quantity: 250,
  typeID: 1,
});
const metrics = {
  ...initialUserMetrics,
  gender: Gender.Female,
  exerciseLvl: ExerciseLevel.Sometimes,
  measurementSystem: MeasurementSystem.Metric,
  weight: 70,
  dailyHydrationGoal: 2300,
};
const profile = (weight: number, updatedAt: number) => {
  const { age: _, height: __, ...rest } = metrics;
  return { ...rest, weight, updatedAt };
};

const localIds = () => store.getState().drinkHistory.map(({ id }) => id);
const localWeight = () => store.getState().userData.userMetrics.weight;
const cloudWeight = () => fakeCloud.users.get("anna")?.profile?.weight;
const firestoreRequests = () =>
  fakeCloud.requests.filter((request) => request.includes("firestore"));

const settle = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30));
  });
const setOnline = async (isOnline: boolean) => {
  await act(async () => {
    store.dispatch(
      setNetworkStatus({ isConnected: isOnline, isReachable: isOnline })
    );
  });
  await settle();
};
const signIn = (uid: string) => {
  mockAuth.currentUser = fakeUser(uid);
  store.dispatch(setUserAuth({ uid, isLoggedIn: true }));
};

/** Starts the app and returns the functions to add and remove drinks */
const startApp = async () => {
  const hook = await renderHook(() => {
    useDatabaseSync();
    return useDrinkManager();
  });
  await settle();

  return {
    /** For calls during a running sync, which already runs inside of `act` */
    hook,
    add: async (count = 1) => {
      await act(async () => {
        await Promise.all(
          Array.from({ length: count }, () =>
            hook.current[0](drinkTypeList[0]!, 250)
          )
        );
      });
      await settle();
      return localIds().slice(-count);
    },
    remove: async (id: string) => {
      const item = store.getState().drinkHistory.find((d) => d.id === id)!;
      await act(async () => {
        hook.current[1](item);
        await new Promise((resolve) => setTimeout(resolve, 200));
      });
    },
  };
};

/** Only the storage of the device survives */
const restartApp = async () => {
  await act(async () => {
    store.dispatch(setUserAuth(initialUserAuth));
  });
  store.dispatch(setHistory(await getDrinkHistory()));
  signIn("anna");
  return startApp();
};

const openAppAgain = async () => {
  const listeners = jest.mocked(AppState.addEventListener).mock.calls;
  await act(async () => {
    listeners[listeners.length - 1]![1]("active");
  });
  await settle();
};

beforeEach(async () => {
  store.dispatch(setUserAuth(initialUserAuth));
  store.dispatch(setHistory([]));
  store.dispatch(setUserMetrics(metrics));
  store.dispatch(setNetworkStatus({ isConnected: true, isReachable: true }));
  await new Promise((resolve) => setTimeout(resolve, 20));
  await AsyncStorage.clear();

  fakeCloud.reset();
  mockUpdateProfile.mockClear();
  jest
    .spyOn(AppState, "addEventListener")
    .mockReturnValue({ remove: () => {} } as ReturnType<
      typeof AppState.addEventListener
    >);
  jest.spyOn(console, "error").mockImplementation(() => {});
  signIn("anna");
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("drinks of this device", () => {
  it("are uploaded right away when online", async () => {
    const { add } = await startApp();

    const [id] = await add();

    expect(fakeCloud.ids("anna")).toEqual([id]);
    expect(localIds()).toEqual([id]);
  });

  it("are uploaded once the connection is back", async () => {
    await setOnline(false);
    const { add } = await startApp();
    const added = await add(3);
    expect(fakeCloud.ids("anna")).toEqual([]);

    await setOnline(true);

    expect(fakeCloud.ids("anna").sort()).toEqual(added.sort());
  });

  it("are uploaded after a restart if the server was not reachable", async () => {
    const { add, remove } = await startApp();
    const [first] = await add();
    fakeCloud.isServerDown = true;
    const [second] = await add();
    await remove(first!);
    expect(fakeCloud.ids("anna")).toEqual([first]);

    fakeCloud.isServerDown = false;
    await restartApp();

    expect(fakeCloud.ids("anna")).toEqual([second]);
    expect(localIds()).toEqual([second]);
  });

  it("are saved once if the answer of the server got lost", async () => {
    const { add } = await startApp();
    fakeCloud.loseNextAnswer = true;
    const [id] = await add();

    await openAppAgain();

    expect(fakeCloud.ids("anna")).toEqual([id]);
    expect(localIds()).toEqual([id]);
  });

  it("are not sent again once the server has confirmed them", async () => {
    const { add, remove } = await startApp();
    const [id] = await add();
    await remove(id!);

    await openAppAgain();

    const requests = jest.mocked(globalThis.fetch).mock.calls;
    const [, lastRequest] = requests[requests.length - 1]!;
    expect(JSON.parse(String(lastRequest?.body))).toMatchObject({
      add: [],
      remove: [],
      profile: null,
    });
  });

  it("are not lost when they are added during a running sync", async () => {
    const { add, hook } = await startApp();
    fakeCloud.duringSync = async () => {
      hook.current[0](drinkTypeList[0]!, 250);
    };
    await add();
    await settle();

    expect(localIds()).toHaveLength(2);
    expect(fakeCloud.ids("anna").sort()).toEqual(localIds().sort());
  });

  it("don't come back when they are removed during their upload", async () => {
    const { add, hook } = await startApp();
    fakeCloud.duringSync = async () => {
      hook.current[1](store.getState().drinkHistory[0]!);
      await new Promise((resolve) => setTimeout(resolve, 200));
    };
    await add();
    await settle();

    expect(localIds()).toEqual([]);
    expect(fakeCloud.ids("anna")).toEqual([]);
  });

  it("never end up in the account of another user", async () => {
    await setOnline(false);
    const { add } = await startApp();
    const [id] = await add();

    await act(async () => {
      store.dispatch(setHistory([]));
      signIn("ben");
    });
    await setOnline(true);

    expect(fakeCloud.ids("ben")).toEqual([]);

    await act(async () => signIn("anna"));
    await settle();
    expect(fakeCloud.ids("anna")).toEqual([id]);
  });
});

describe("changes of another phone", () => {
  it("appear when the app is opened again", async () => {
    store.dispatch(setHistory([drink("a", NOW - 3000), drink("b", NOW - 1000)]));
    await startApp();
    fakeCloud.sync("anna", {
      add: [drink("c", NOW - 2000)],
      remove: ["a"],
      profile: profile(65, NOW),
    });

    await openAppAgain();

    // In the order they were drunk
    expect(localIds()).toEqual(["c", "b"]);
    expect(localWeight()).toBe(65);
    await expect(getDrinkHistory()).resolves.toHaveLength(2);
  });

  it("are not loaded if they are older than a month", async () => {
    await startApp();
    fakeCloud.sync("anna", { add: [drink("old", NOW - ONE_MONTH - 60_000)] });

    await openAppAgain();

    expect(localIds()).toEqual([]);
  });

  it("are not shown to a user who signed in meanwhile", async () => {
    await startApp();
    fakeCloud.sync("anna", { add: [drink("a")] });
    fakeCloud.duringSync = async () => {
      signIn("ben");
    };

    await openAppAgain();
    expect(localIds()).toEqual([]);

    // Nothing is missing when the first user is back
    await act(async () => signIn("anna"));
    await settle();
    expect(localIds()).toEqual(["a"]);
  });
});

describe("profile", () => {
  it("is uploaded when it changes", async () => {
    await startApp();
    expect(cloudWeight()).toBe(70);

    await act(async () => {
      store.dispatch(setUserMetrics({ weight: 71 }));
    });
    await settle();

    expect(cloudWeight()).toBe(71);
  });

  it("changed offline doesn't replace a later change of another phone", async () => {
    await startApp();
    await setOnline(false);
    await act(async () => {
      store.dispatch(setUserMetrics({ weight: 71 }));
    });
    await settle();
    fakeCloud.sync("anna", { profile: profile(65, Date.now() + 1000) });

    await setOnline(true);

    expect(cloudWeight()).toBe(65);
    expect(localWeight()).toBe(65);
  });

  it("changed during a sync is kept", async () => {
    await startApp();
    fakeCloud.sync("anna", { profile: profile(65, Date.now() - 1000) });
    fakeCloud.duringSync = async () => {
      store.dispatch(setUserMetrics({ weight: 71 }));
      await new Promise((resolve) => setTimeout(resolve, 20));
    };

    await openAppAgain();
    await settle();

    expect(localWeight()).toBe(71);
    expect(cloudWeight()).toBe(71);
  });

  it("can be changed on a phone whose clock is behind", async () => {
    fakeCloud.sync("anna", { profile: profile(65, NOW + 3_600_000) });
    await startApp();
    expect(localWeight()).toBe(65);

    await act(async () => {
      store.dispatch(setUserMetrics({ weight: 71 }));
    });
    await settle();

    expect(cloudWeight()).toBe(71);
  });
});

describe("update from a version that used Firestore", () => {
  const oldDrink = (id: string, date?: number) => ({
    ...drink(id, date),
    label: "drinks.water",
    imageSrc: "waterbottle",
    drinkType: "normal",
    hydrationQuantity: 250,
    abv: 0,
  });
  const setLegacy = (drinks: DrinkHistoryItem[], userMetrics: object = metrics) =>
    fakeCloud.setLegacyUser("anna", {
      userAuth: { uid: "anna", userName: "Anna", firstLogin: false },
      userMetrics,
      userDrinkHistory: drinks,
    });

  it("copies everything to the server", async () => {
    const old = oldDrink("old", NOW - 2 * ONE_MONTH);
    setLegacy([old, oldDrink("a")]);
    store.dispatch(setHistory([oldDrink("a"), drink("local")]));

    await startApp();

    expect(fakeCloud.ids("anna")).toEqual(["old", "a", "local"]);
    expect(fakeCloud.drinks("anna")[0]).toEqual({
      ...drink("old", NOW - 2 * ONE_MONTH),
      rev: 1,
      removed: false,
    });
    expect(localIds()).toEqual(["a", "local"]);
    expect(cloudWeight()).toBe(70);
    expect(mockUpdateProfile).toHaveBeenCalledWith(mockAuth.currentUser, {
      displayName: "Anna",
    });
  });

  it("takes over changes that were still waiting for their upload", async () => {
    setLegacy([oldDrink("removed"), oldDrink("a")]);
    await AsyncStorage.setItem(
      "localDrinksToAddSync",
      JSON.stringify([oldDrink("oldest-version")])
    );
    await AsyncStorage.setItem(
      "localDrinksToAddSync:anna",
      JSON.stringify([drink("last-version")])
    );
    await AsyncStorage.setItem(
      "localDrinksToRemoveSync:anna",
      JSON.stringify([drink("removed")])
    );

    await startApp();

    expect(fakeCloud.ids("anna").sort()).toEqual([
      "a",
      "last-version",
      "oldest-version",
    ]);
    expect(localIds()).not.toContain("removed");
  });

  it("copies long histories in several requests", async () => {
    setLegacy(
      Array.from({ length: 1201 }, (_, i) =>
        oldDrink(`d${i}`, NOW - 2 * ONE_MONTH + i)
      )
    );

    await startApp();

    expect(fakeCloud.ids("anna")).toHaveLength(1201);
    expect(
      fakeCloud.requests.filter((request) => request.startsWith("POST"))
    ).toHaveLength(3);
  });

  it("repeats an interrupted copy", async () => {
    setLegacy([oldDrink("a")]);
    fakeCloud.isServerDown = true;
    await startApp();

    fakeCloud.isServerDown = false;
    await restartApp();

    expect(fakeCloud.ids("anna")).toEqual(["a"]);
    expect(localIds()).toEqual(["a"]);
  });

  it("reads the document again only after an old phone has changed it", async () => {
    setLegacy([oldDrink("a"), oldDrink("b")]);
    const { remove } = await startApp();
    await remove("a");
    expect(firestoreRequests()).toHaveLength(1);

    await openAppAgain();
    expect(firestoreRequests()).toHaveLength(2);
    expect(firestoreRequests()[1]).toContain("?mask");

    setLegacy([oldDrink("a"), oldDrink("b"), oldDrink("c")]);
    await openAppAgain();

    expect(localIds().sort()).toEqual(["b", "c"]);
    expect(fakeCloud.ids("anna").sort()).toEqual(["b", "c"]);
  });

  it("keeps working while Firestore can't be reached", async () => {
    setLegacy([oldDrink("a")]);
    fakeCloud.isFirestoreDown = true;
    const { add } = await startApp();
    const [id] = await add();
    expect(fakeCloud.ids("anna")).toEqual([id]);

    fakeCloud.isFirestoreDown = false;
    await openAppAgain();

    expect(fakeCloud.ids("anna")).toEqual(["a", id]);
    expect(localIds()).toEqual(["a", id]);
  });

  it("works without a document", async () => {
    store.dispatch(setHistory([drink("local")]));

    await startApp();

    expect(fakeCloud.ids("anna")).toEqual(["local"]);
  });

  it("repairs numbers stored as text", async () => {
    setLegacy([]);
    store.dispatch(
      setUserMetrics({ weight: "99." as unknown as number })
    );

    await startApp();

    expect(cloudWeight()).toBe(99);
  });

  it("uses the profile of Firestore if the device has none", async () => {
    setLegacy([], { ...metrics, weight: "82.5" });
    store.dispatch(setUserMetrics(initialUserMetrics));

    await startApp();

    expect(cloudWeight()).toBe(82.5);
    expect(localWeight()).toBe(82.5);
  });

  it("doesn't replace a newer profile with the one of a forgotten phone", async () => {
    fakeCloud.sync("anna", { profile: profile(65, NOW - ONE_MONTH) });
    setLegacy([]);

    await startApp();

    expect(cloudWeight()).toBe(65);
    expect(localWeight()).toBe(65);
  });
});

describe("unusual situations", () => {
  it("uploads everything again after the server lost data", async () => {
    const { add } = await startApp();
    const added = await add(2);
    fakeCloud.users.clear();

    await openAppAgain();

    expect(fakeCloud.ids("anna").sort()).toEqual([...added].sort());
    expect(cloudWeight()).toBe(70);
    expect(localIds()).toHaveLength(2);
  });

  it("sends nothing while Firebase has a different user", async () => {
    mockAuth.currentUser = fakeUser("ben");
    const { add } = await startApp();
    await add();

    expect(fakeCloud.requests).toEqual([]);
    expect(localIds()).toHaveLength(1);
  });

  it("does not wait forever for the server", async () => {
    await startApp();
    jest.useFakeTimers();
    try {
      jest.mocked(globalThis.fetch).mockImplementation(
        (_, request) =>
          new Promise((_resolve, reject) => {
            request?.signal?.addEventListener("abort", () =>
              reject(new Error("Aborted"))
            );
          })
      );
      await act(async () => {
        jest.mocked(AppState.addEventListener).mock.calls[0]![1]("active");
        await jest.advanceTimersByTimeAsync(31_000);
      });
      expect(console.error).toHaveBeenLastCalledWith(
        "Error syncing, keeping the changes for later:",
        new Error("Aborted")
      );
    } finally {
      jest.useRealTimers();
    }
  });
});
