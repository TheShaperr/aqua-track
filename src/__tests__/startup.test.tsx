import AsyncStorage from "@react-native-async-storage/async-storage";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, create } from "react-test-renderer";
import { Provider } from "react-redux";

import store from "@/store";
import { setHistory } from "@/store/drinkHistory";
import { MainAppScreen } from "@/screens/MainAppScreen";
import { getDrinkHistory } from "@/utils/storage";
import { ONE_MONTH } from "@/utils/constants";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

jest.mock("@react-native-community/netinfo", () => ({
  addEventListener: () => () => {},
}));
jest.mock("react-native-health", () => ({
  Constants: { Permissions: {} },
  initHealthKit: () => {},
}));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 }),
}));
jest.mock("@react-navigation/native", () => ({
  NavigationContainer: ({ children }: { children: unknown }) => children,
}));
jest.mock("@/navigation/AppNavigation", () => ({
  MainNavigation: () => null,
  StartupNavigation: () => null,
}));
jest.mock("@/components/modals", () => ({ ActionModal: () => null }));
jest.mock("@/utils/database", () => ({}));
jest.mock("@/hooks", () => ({
  ...jest.requireActual<object>("@/hooks/useDataFromAsyncStorage"),
  useAuth: () => {},
  useDatabaseSync: () => {},
}));

const drink = (id: string, date: number): DrinkHistoryItem => ({
  id,
  date,
  quantity: 250,
  typeID: 1,
});

const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

const startApp = () =>
  act(async () => {
    create(
      <Provider store={store}>
        <MainAppScreen />
      </Provider>
    );
    await settle();
  });

describe("app start", () => {
  beforeEach(async () => {
    store.dispatch(setHistory([]));
    await settle();
    await AsyncStorage.clear();
  });

  it("loads the recent drinks and drops those older than a month for good", async () => {
    const recent = drink("recent", Date.now() - 1000);
    const old = drink("old", Date.now() - ONE_MONTH - 1000);
    await AsyncStorage.setItem("drinkHistory", JSON.stringify([old, recent]));

    await startApp();

    expect(store.getState().drinkHistory).toEqual([recent]);
    expect(await getDrinkHistory()).toEqual([recent]);
  });

  it("starts with an empty history on a new device", async () => {
    await startApp();

    expect(store.getState().drinkHistory).toEqual([]);
  });
});
