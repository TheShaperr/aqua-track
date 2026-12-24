import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

type StoredUser = Record<string, unknown> & {
  userDrinkHistory?: DrinkHistoryItem[];
};
type Reference = { id: string };
type ArrayChange = { change: "union" | "remove"; items: DrinkHistoryItem[] };

/**
 * In-memory replacement for the parts of firebase/firestore used by the app.
 * Mimics the real behaviour the app depends on: updateDoc rejects for missing
 * documents, arrays are replaced as a whole by setDoc, and arrayUnion and
 * arrayRemove compare whole objects.
 */
export const fakeFirestore = {
  users: {} as Record<string, StoredUser>,
  failingRequests: false,
  /** Runs before a write is applied */
  beforeWrite: null as null | (() => Promise<void>),

  reset() {
    this.users = {};
    this.failingRequests = false;
    this.beforeWrite = null;
  },
  history(userId: string) {
    return this.users[userId]?.userDrinkHistory ?? [];
  },
};

const request = async () => {
  await Promise.resolve();
  if (fakeFirestore.failingRequests) throw new Error("unavailable");
};

const applyChange = (current: DrinkHistoryItem[], value: ArrayChange) => {
  const isSame = (a: DrinkHistoryItem) => (b: DrinkHistoryItem) =>
    JSON.stringify(a) === JSON.stringify(b);

  return value.change === "union"
    ? [...current, ...value.items.filter((i) => !current.some(isSame(i)))]
    : current.filter((i) => !value.items.some(isSame(i)));
};

export const firestoreModule = {
  getFirestore: () => ({}),
  doc: (_: unknown, __: string, id: string): Reference => ({ id }),
  arrayUnion: (...items: DrinkHistoryItem[]) => ({ change: "union", items }),
  arrayRemove: (...items: DrinkHistoryItem[]) => ({ change: "remove", items }),
  getDoc: async ({ id }: Reference) => {
    await request();
    const data = fakeFirestore.users[id];
    return { exists: () => data !== undefined, data: () => data };
  },
  setDoc: async ({ id }: Reference, data: StoredUser) => {
    await request();
    fakeFirestore.users[id] = { ...fakeFirestore.users[id], ...data };
  },
  updateDoc: async (
    { id }: Reference,
    { userDrinkHistory }: { userDrinkHistory: ArrayChange }
  ) => {
    await fakeFirestore.beforeWrite?.();
    await request();
    const user = fakeFirestore.users[id];
    if (!user) throw new Error("not-found");
    user.userDrinkHistory = applyChange(
      user.userDrinkHistory ?? [],
      userDrinkHistory
    );
  },
  deleteDoc: async ({ id }: Reference) => {
    await request();
    delete fakeFirestore.users[id];
  },
};
