import AsyncStorage from "@react-native-async-storage/async-storage";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act } from "react-test-renderer";

import { fakeCloud, fakeUser } from "@/__tests__/helpers/fakeCloud";
import { renderHook } from "@/__tests__/helpers/renderHook";

import appConfig from "../../app.json";

import store from "@/store";
import { setHistory } from "@/store/drinkHistory";
import { setNetworkStatus } from "@/store/general";
import { setModalActive, setModalContent } from "@/store/modal";
import { setUserAuth, setUserMetrics } from "@/store/userData";

import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";
import { revokeAppleToken } from "@/utils/auth";
import { addDrinkToUserHistory } from "@/utils/database";
import {
  initialUserAuth,
  initialUserMetrics,
  ONE_MONTH,
} from "@/utils/constants";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

const UID = "anna";

type MockUser = ReturnType<typeof fakeUser> & {
  displayName?: string | null;
  email?: string;
  emailVerified?: boolean;
  providerData?: { providerId: string }[];
};
const mockAuth = {
  currentUser: null as null | MockUser,
  authStateReady: async () => {},
};
let mockDisplayName: string | null = null;
const mockSignOut = jest.fn(async () => {});
const mockDeleteUser = jest.fn(async () => {});
const mockReauthenticate = jest.fn(async () => {});
const mockNavigate = jest.fn();
let mockAppleCode: string | null = "apple-code";
const mockCreateUser = jest.fn(async () => {
  mockAuth.currentUser = fakeUser("anna");
  return { user: mockAuth.currentUser };
});
const mockSendVerification = jest.fn(async () => {});

const mockUpdateProfile = jest.fn(
  async (_: MockUser, { displayName }: { displayName: string }) => {
    mockDisplayName = displayName;
  }
);

const mockSignIn = async () => {
  mockAuth.currentUser = {
    ...fakeUser("anna"),
    email: "anna@example.com",
    emailVerified: true,
    displayName: mockDisplayName,
  };
  return { user: mockAuth.currentUser };
};

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));
jest.mock("expo-apple-authentication", () => ({
  AppleAuthenticationScope: {},
  signInAsync: async () => ({
    identityToken: "token",
    authorizationCode: mockAppleCode,
  }),
}));
jest.mock("firebase/auth", () => ({
  getAuth: () => mockAuth,
  OAuthProvider: class {
    credential = () => ({});
  },
  EmailAuthProvider: { credential: () => ({}) },
  signInWithCredential: () => mockSignIn(),
  signInWithEmailAndPassword: () => mockSignIn(),
  reauthenticateWithCredential: () => mockReauthenticate(),
  createUserWithEmailAndPassword: () => mockCreateUser(),
  sendEmailVerification: () => mockSendVerification(),
  signOut: () => mockSignOut(),
  deleteUser: () => mockDeleteUser(),
  updateProfile: (...args: Parameters<typeof mockUpdateProfile>) =>
    mockUpdateProfile(...args),
}));

const drink = (id: string, date = Date.now() - 1000): DrinkHistoryItem => ({
  id,
  date,
  quantity: 250,
  typeID: 1,
});

const cloudIds = () => fakeCloud.ids(UID);
const cloudWeight = () => fakeCloud.users.get(UID)?.profile?.weight;
const localIds = () => store.getState().drinkHistory.map(({ id }) => id);
const modalText = () => {
  const { visible, modalContent } = store.getState().modal;
  return visible ? modalContent.modalText : null;
};

const serverProfile = {
  gender: null,
  exerciseLvl: null,
  measurementSystem: null,
  weight: null,
  dailyHydrationGoal: 0,
};
const localMetrics = { ...initialUserMetrics, weight: 70 };
const cloudMetrics = { ...initialUserMetrics, weight: 82 };

const signInWithApple = async () => {
  const hook = await renderHook(useFirebaseAuth);
  await act(async () => {
    await hook.current.firebaseSignInWithApple();
  });
};

const setLoading = jest.fn();

const signInWithEmail = async () => {
  const hook = await renderHook(useFirebaseAuth);
  await act(async () => {
    await hook.current.firebaseLogin("a", "b", jest.fn(), setLoading, true);
  });
};

const signInMethods = [
  { method: "Apple", signIn: signInWithApple },
  { method: "email", signIn: signInWithEmail },
];

beforeEach(async () => {
  jest.clearAllMocks();
  fakeCloud.reset();
  mockAuth.currentUser = null;
  mockDisplayName = null;
  mockReauthenticate.mockImplementation(async () => {});
  store.dispatch(setHistory([]));
  store.dispatch(setUserAuth(initialUserAuth));
  store.dispatch(setUserMetrics(localMetrics));
  store.dispatch(setNetworkStatus({ isConnected: true, isReachable: true }));
  store.dispatch(setModalContent({ modalText: "" }));
  store.dispatch(setModalActive(false));
  await new Promise((resolve) => setTimeout(resolve, 20));
  await AsyncStorage.clear();
});

describe.each(signInMethods)("login with $method", ({ signIn }) => {
  it("uploads the local data on the first login", async () => {
    fakeCloud.setLegacyUser(UID, { userAuth: { firstLogin: true } });
    store.dispatch(setHistory([drink("local")]));

    await signIn();

    expect(cloudIds()).toEqual(["local"]);
    expect(localIds()).toEqual(["local"]);
    expect(cloudWeight()).toBe(70);
    expect(store.getState().userData.userAuth.isLoggedIn).toBe(true);
  });

  it("creates the data of a new user", async () => {
    store.dispatch(setHistory([drink("local")]));
    store.dispatch(setUserAuth({ userName: "Anna" }));

    await signIn();

    expect(cloudIds()).toEqual(["local"]);
    expect(cloudWeight()).toBe(70);
    expect(store.getState().userData.userAuth).toEqual({
      isLoggedIn: true,
      uid: UID,
      email: "anna@example.com",
      userName: "Anna",
    });
    expect(mockDisplayName).toBe("Anna");
  });

  it("loads the data on a second phone", async () => {
    fakeCloud.sync(UID, {
      add: [drink("old", Date.now() - ONE_MONTH - 1000), drink("recent")],
      profile: { ...serverProfile, weight: 82, updatedAt: 1 },
    });
    mockDisplayName = "Anna";
    store.dispatch(setHistory([drink("of somebody else")]));

    await signIn();

    expect(localIds()).toEqual(["recent"]);
    expect(cloudIds()).toEqual(["old", "recent"]);
    expect(store.getState().userData.userMetrics.weight).toBe(82);
    expect(store.getState().userData.userAuth.userName).toBe("Anna");
  });

  it("loads the data of a user who comes from an earlier version", async () => {
    fakeCloud.setLegacyUser(UID, {
      userAuth: { firstLogin: false, userName: "Anna" },
      userMetrics: cloudMetrics,
      userDrinkHistory: [
        drink("old", Date.now() - ONE_MONTH - 1000),
        drink("recent"),
      ],
    });

    await signIn();

    expect(mockDisplayName).toBe("Anna");
    expect(store.getState().userData.userAuth.userName).toBe("Anna");

    expect(localIds()).toEqual(["recent"]);
    expect(cloudIds()).toEqual(["old", "recent"]);
    expect(store.getState().userData.userMetrics.weight).toBe(82);
  });

  it.each(["isServerDown", "isFirestoreDown"] as const)(
    "changes nothing and signs out when loading fails (%s)",
    async (failure) => {
      fakeCloud.setLegacyUser(UID, {
        userAuth: { firstLogin: false },
        userMetrics: cloudMetrics,
        userDrinkHistory: [drink("cloud")],
      });
      fakeCloud[failure] = true;
      store.dispatch(setHistory([drink("local")]));

      await signIn();

      expect(cloudIds()).toEqual([]);
      expect(localIds()).toEqual(["local"]);
      expect(store.getState().userData.userAuth.isLoggedIn).toBe(false);
      expect(mockSignOut).toHaveBeenCalledTimes(1);
      expect(modalText()).toBe("error.dataFetchFailedErr");
    }
  );

  it("includes drinks that were still waiting for their upload", async () => {
    fakeCloud.sync(UID, {
      add: [drink("cloud", Date.now() - 2000)],
      profile: { ...serverProfile, updatedAt: 1 },
    });
    await addDrinkToUserHistory(UID, drink("pending"));

    await signIn();

    expect(cloudIds()).toEqual(["cloud", "pending"]);
    expect(localIds()).toEqual(["cloud", "pending"]);
  });
});

describe("login with Apple", () => {
  it("keeps the history of older accounts without the firstLogin flag", async () => {
    const both = drink("both", Date.now() - 2000);
    fakeCloud.setLegacyUser(UID, {
      userAuth: { userName: "Anna" },
      userMetrics: cloudMetrics,
      userDrinkHistory: [drink("old", Date.now() - ONE_MONTH - 1000), both],
    });
    store.dispatch(setHistory([both, drink("local")]));

    await signInWithApple();

    expect(cloudIds()).toEqual(["old", "both", "local"]);
    expect(localIds()).toEqual(["both", "local"]);
    expect(cloudWeight()).toBe(82);
    expect(store.getState().userData.userAuth.userName).toBe("Anna");
    expect(store.getState().userData.userMetrics.weight).toBe(82);
  });

  it("signs out when the first upload fails, so that it can be repeated", async () => {
    store.dispatch(setHistory([drink("local")]));
    // The first sync only reads, the second one uploads
    fakeCloud.duringSync = async () => {
      fakeCloud.isServerDown = true;
    };

    await signInWithApple();
    expect(store.getState().userData.userAuth.isLoggedIn).toBe(false);
    expect(localIds()).toEqual(["local"]);

    fakeCloud.isServerDown = false;
    await signInWithApple();
    expect(cloudIds()).toEqual(["local"]);
    expect(localIds()).toEqual(["local"]);
  });

  it("keeps the local drinks if the first upload stops halfway", async () => {
    const many = Array.from({ length: 700 }, (_, i) =>
      drink(`d${i}`, Date.now() - 100_000 + i)
    );
    store.dispatch(setHistory(many));
    const realFetch = globalThis.fetch;
    let count = 0;
    globalThis.fetch = (async (...args: Parameters<typeof fetch>) => {
      if (String(args[0]).endsWith("/v1/sync") && ++count === 3)
        throw new Error("Network request failed");
      return realFetch(...args);
    }) as typeof fetch;

    await signInWithApple();
    expect(cloudIds()).toHaveLength(500);
    expect(localIds()).toHaveLength(700);

    await signInWithApple();
    expect(cloudIds()).toHaveLength(700);
    expect(localIds()).toHaveLength(700);
  });

  it("doesn't depend on saving the name", async () => {
    mockUpdateProfile.mockRejectedValueOnce(new Error("unavailable"));

    await signInWithApple();

    expect(store.getState().userData.userAuth).toMatchObject({
      isLoggedIn: true,
      userName: "Apple user :)",
    });
  });
});

describe("registration", () => {
  const register = async () => {
    const hook = await renderHook(useFirebaseAuth);
    await act(async () => {
      await hook.current.firebaseRegister(
        "anna@example.com",
        "Password1",
        jest.fn(),
        setLoading,
        () => true
      );
    });
  };

  it("creates the user and sends the verification email", async () => {
    store.dispatch(setUserAuth({ userName: "Anna" }));

    await register();

    expect(mockDisplayName).toBe("Anna");
    expect(store.getState().userData.userAuth.isLoggedIn).toBe(false);
    expect(mockSendVerification).toHaveBeenCalledTimes(1);
    expect(modalText()).toBe("settings.account.verifyEmail");
  });

  it("explains that the email address is already taken", async () => {
    mockCreateUser.mockRejectedValueOnce(
      new Error("Firebase: Error (auth/email-already-in-use).")
    );
    await register();

    expect(modalText()).toBe("error.emailAlreadyInUse");
  });

  it("does not blame the email address for other errors", async () => {
    mockCreateUser.mockRejectedValueOnce(
      new Error("Firebase: Error (auth/network-request-failed).")
    );
    await register();

    expect(modalText()).toBe("error.general");
  });
});

describe("account deletion", () => {
  const removeAccount = async (onDone?: (isLoading: boolean) => void) => {
    const hook = await renderHook(useFirebaseAuth);
    await act(async () => {
      await hook.current.firebaseRemoveAccount("", onDone);
    });
  };

  /** Only the revocation, everything else goes to the fake cloud */
  const mockFetch = jest.fn<typeof fetch>();
  const answer = (status: number, body: object) =>
    ({ ok: status < 400, status, json: async () => body }) as Response;
  const signedInWith = (providerId: string) => {
    mockAuth.currentUser = { ...fakeUser(UID), providerData: [{ providerId }] };
  };

  beforeEach(() => {
    fakeCloud.sync(UID, { add: [drink("cloud")] });
    fakeCloud.setLegacyUser(UID, { userDrinkHistory: [drink("cloud")] });
    signedInWith("apple.com");
    mockAppleCode = "apple-code";
    mockFetch.mockReset().mockResolvedValue(answer(200, {}));
    const cloudFetch = globalThis.fetch;
    globalThis.fetch = ((url: string, request) =>
      url.includes("revokeToken")
        ? mockFetch(url, request)
        : cloudFetch(url, request)) as typeof fetch;
  });

  const expectNoData = () => {
    expect(fakeCloud.users.has(UID)).toBe(false);
    expect(fakeCloud.legacyUsers.has(UID)).toBe(false);
  };

  it("revokes the Apple token while the account still exists", async () => {
    mockFetch.mockImplementationOnce(async () => {
      expect(cloudIds()).toEqual(["cloud"]);
      expect(mockDeleteUser).not.toHaveBeenCalled();
      return answer(200, {});
    });

    await removeAccount();

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, request] = mockFetch.mock.calls[0]!;
    expect(url).toContain("/v2/accounts:revokeToken?key=");
    expect(request?.headers).toMatchObject({
      "X-Ios-Bundle-Identifier": appConfig.expo.ios.bundleIdentifier,
    });
    expect(JSON.parse(request?.body as string)).toEqual({
      providerId: "apple.com",
      tokenType: "CODE",
      token: "apple-code",
      idToken: "token-of-anna",
    });
    expect(modalText()).toBe("settings.account.accountDeleted");
  });

  it.each([
    [
      "is refused",
      async () => answer(400, { error: { message: "INVALID_CODE" } }),
    ],
    [
      "has no connection",
      async () => {
        throw new Error("Network request failed");
      },
    ],
  ])("deletes the account even if the revocation %s", async (_, reply) => {
    mockFetch.mockImplementationOnce(reply);

    await removeAccount();

    expectNoData();
    expect(mockDeleteUser).toHaveBeenCalledTimes(1);
    expect(modalText()).toBe("settings.account.accountDeleted");
  });

  it("does not wait forever for the revocation", async () => {
    jest.useFakeTimers();
    try {
      mockFetch.mockImplementationOnce(
        (_, request) =>
          new Promise((_resolve, reject) => {
            request?.signal?.addEventListener("abort", () =>
              reject(new Error("Aborted"))
            );
          })
      );
      const result = expect(revokeAppleToken("id", "code")).rejects.toThrow(
        "Aborted"
      );
      await jest.advanceTimersByTimeAsync(10_000);
      await result;
    } finally {
      jest.useRealTimers();
    }
  });

  it("has nothing to revoke for email users and without a code", async () => {
    mockAppleCode = null;
    await removeAccount();
    expect(mockDeleteUser).toHaveBeenCalledTimes(1);

    signedInWith("password");
    store.dispatch(setUserAuth({ email: "anna@example.com" }));
    const hook = await renderHook(useFirebaseAuth);
    await act(async () => {
      await hook.current.firebaseRemoveAccount("Password1");
    });
    expect(mockDeleteUser).toHaveBeenCalledTimes(2);

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("deletes the data and the account of an Apple user", async () => {
    await addDrinkToUserHistory(UID, drink("pending"));

    await removeAccount();

    expectNoData();
    expect(mockDeleteUser).toHaveBeenCalledTimes(1);
    expect(modalText()).toBe("settings.account.accountDeleted");
    const keys = await AsyncStorage.getAllKeys();
    expect(keys.filter((key) => key.includes(UID))).toEqual([]);
  });

  it.each(["isServerDown", "isFirestoreDown"] as const)(
    "keeps the account until all data is deleted (%s)",
    async (failure) => {
      fakeCloud[failure] = true;
      await removeAccount();

      expect(cloudIds()).toEqual(["cloud"]);
      expect(mockDeleteUser).not.toHaveBeenCalled();
      expect(modalText()).toBe("error.removeAccountErr");

      fakeCloud[failure] = false;
      await removeAccount();

      expectNoData();
      expect(mockDeleteUser).toHaveBeenCalledTimes(1);
    }
  );

  it("deletes nothing when the Apple confirmation fails", async () => {
    mockReauthenticate.mockRejectedValueOnce(new Error("canceled"));

    await removeAccount();

    expect(cloudIds()).toEqual(["cloud"]);
    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockDeleteUser).not.toHaveBeenCalled();
    expect(modalText()).toBe("error.removeAccountErr");
  });

  it("explains the missing connection and stops the loading indicator", async () => {
    store.dispatch(
      setNetworkStatus({ isConnected: false, isReachable: false })
    );
    const onDone = jest.fn();

    await removeAccount(onDone);

    expect(cloudIds()).toEqual(["cloud"]);
    expect(onDone).toHaveBeenCalledWith(false);
    expect(modalText()).toBe("error.noInternetErr");
  });
});
