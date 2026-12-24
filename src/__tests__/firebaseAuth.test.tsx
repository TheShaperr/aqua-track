import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import { act } from "react-test-renderer";

import { fakeFirestore } from "@/__tests__/helpers/fakeFirestore";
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

const mockAuth = {
  currentUser: null as null | {
    uid: string;
    providerData: { providerId: string }[];
    getIdToken: () => Promise<string>;
  },
};
const mockSignOut = jest.fn(async () => {});
const mockDeleteUser = jest.fn(async () => {});
const mockReauthenticate = jest.fn(async () => {});
const mockNavigate = jest.fn();
let mockAppleCode: string | null = "apple-code";
const mockCreateUser = jest.fn(async () => ({ user: { uid: "anna" } }));
const mockSendVerification = jest.fn(async () => {});

const mockSignIn = async () => ({
  user: { uid: "anna", email: "anna@example.com", emailVerified: true },
});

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
}));
jest.mock(
  "firebase/firestore",
  () =>
    jest.requireActual<typeof import("./helpers/fakeFirestore")>(
      "./helpers/fakeFirestore"
    ).firestoreModule
);
jest.mock("../../firebase", () => ({ firestore: {} }));

const drink = (id: string, date = Date.now() - 1000): DrinkHistoryItem => ({
  id,
  date,
  quantity: 250,
  typeID: 1,
});

const cloudIds = () => fakeFirestore.history(UID).map(({ id }) => id);
const localIds = () => store.getState().drinkHistory.map(({ id }) => id);
const modalText = () => {
  const { visible, modalContent } = store.getState().modal;
  return visible ? modalContent.modalText : null;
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
  fakeFirestore.reset();
  mockAuth.currentUser = null;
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
    fakeFirestore.users[UID] = { userAuth: { firstLogin: true } };
    store.dispatch(setHistory([drink("local")]));

    await signIn();

    expect(cloudIds()).toEqual(["local"]);
    expect(fakeFirestore.users[UID]).toMatchObject({
      userMetrics: { weight: 70 },
      userAuth: { firstLogin: false },
    });
    expect(store.getState().userData.userAuth.isLoggedIn).toBe(true);
  });

  it("creates the data of a user without a document", async () => {
    store.dispatch(setHistory([drink("local")]));

    await signIn();

    expect(cloudIds()).toEqual(["local"]);
    expect(fakeFirestore.users[UID]?.userAuth).toMatchObject({
      uid: UID,
      email: "anna@example.com",
      firstLogin: false,
    });
    expect(store.getState().userData.userAuth.isLoggedIn).toBe(true);
  });

  it("loads the data of a returning user", async () => {
    fakeFirestore.users[UID] = {
      userAuth: { firstLogin: false },
      userMetrics: cloudMetrics,
      userDrinkHistory: [
        drink("old", Date.now() - ONE_MONTH - 1000),
        drink("recent"),
      ],
    };

    await signIn();

    expect(localIds()).toEqual(["recent"]);
    expect(cloudIds()).toEqual(["old", "recent"]);
    expect(store.getState().userData.userMetrics.weight).toBe(82);
  });

  it("changes nothing and signs out when loading fails", async () => {
    const user = {
      userAuth: { firstLogin: false },
      userMetrics: cloudMetrics,
      userDrinkHistory: [drink("cloud")],
    };
    fakeFirestore.users[UID] = user;
    fakeFirestore.failingRequests = true;
    store.dispatch(setHistory([drink("local")]));

    await signIn();

    expect(fakeFirestore.users[UID]).toEqual(user);
    expect(localIds()).toEqual(["local"]);
    expect(store.getState().userData.userAuth.isLoggedIn).toBe(false);
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(modalText()).toBe("error.dataFetchFailedErr");
  });

  it("includes drinks that were still waiting for their upload", async () => {
    fakeFirestore.users[UID] = {
      userAuth: { firstLogin: false },
      userMetrics: cloudMetrics,
      userDrinkHistory: [drink("cloud")],
    };
    await addDrinkToUserHistory(UID, drink("pending"), false);

    await signIn();

    expect(cloudIds()).toEqual(["cloud", "pending"]);
    expect(localIds()).toEqual(["cloud", "pending"]);
  });
});

describe("login with Apple", () => {
  it("keeps the history of older accounts without the firstLogin flag", async () => {
    fakeFirestore.users[UID] = {
      userAuth: { userName: "Anna" },
      userMetrics: cloudMetrics,
      userDrinkHistory: [
        drink("old", Date.now() - ONE_MONTH - 1000),
        drink("both"),
      ],
    };
    store.dispatch(setHistory([drink("both"), drink("local")]));

    await signInWithApple();

    expect(cloudIds()).toEqual(["old", "both", "local"]);
    expect(localIds()).toEqual(["both", "local"]);
    expect(fakeFirestore.users[UID]).toMatchObject({
      userMetrics: { weight: 82 },
      userAuth: { userName: "Anna", firstLogin: false },
    });
    expect(store.getState().userData.userMetrics.weight).toBe(82);
  });

  it("signs out when the first upload fails, so that it can be repeated", async () => {
    store.dispatch(setHistory([drink("local")]));
    const setDoc = jest
      .spyOn(
        jest.requireMock<{ setDoc: () => Promise<void> }>("firebase/firestore"),
        "setDoc"
      )
      .mockRejectedValueOnce(new Error("unavailable"));

    await signInWithApple();
    expect(store.getState().userData.userAuth.isLoggedIn).toBe(false);
    expect(localIds()).toEqual(["local"]);

    setDoc.mockRestore();
    await signInWithApple();
    expect(cloudIds()).toEqual(["local"]);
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
    await register();

    expect(fakeFirestore.users[UID]?.userAuth).toMatchObject({
      firstLogin: true,
    });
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

  const realFetch = globalThis.fetch;
  const mockFetch = jest.fn<typeof fetch>();
  const answer = (status: number, body: object) =>
    ({ ok: status < 400, status, json: async () => body }) as Response;
  const signedInWith = (providerId: string) => {
    mockAuth.currentUser = {
      uid: UID,
      providerData: [{ providerId }],
      getIdToken: async () => "id-token",
    };
  };

  beforeEach(() => {
    fakeFirestore.users[UID] = { userDrinkHistory: [drink("cloud")] };
    signedInWith("apple.com");
    mockAppleCode = "apple-code";
    mockFetch.mockReset().mockResolvedValue(answer(200, {}));
    globalThis.fetch = mockFetch as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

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
      idToken: "id-token",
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

    expect(fakeFirestore.users[UID]).toBeUndefined();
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
    await removeAccount();

    expect(fakeFirestore.users[UID]).toBeUndefined();
    expect(mockDeleteUser).toHaveBeenCalledTimes(1);
    expect(modalText()).toBe("settings.account.accountDeleted");
  });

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
