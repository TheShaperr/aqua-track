import AsyncStorage from "@react-native-async-storage/async-storage";
import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, create, ReactTestRenderer } from "react-test-renderer";
import { Provider } from "react-redux";
import { Image, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { fakeFirestore } from "@/__tests__/helpers/fakeFirestore";
import { renderHook } from "@/__tests__/helpers/renderHook";

import store from "@/store";
import { setHistory } from "@/store/drinkHistory";
import { setNetworkStatus } from "@/store/general";
import { setUserAuth, setUserMetrics } from "@/store/userData";
import { useDrinkManager } from "@/hooks/useDrinkManager";
import { drinkImageMap, drinkTypeList } from "@/utils/maps";
import { inputDrinkConfig } from "@/utils/constants";
import { getDrinkShares } from "@/utils/drinkShares";
import {
  calculateCurrentBAC,
  totalDrinkQuantity,
  totalHydratingDrinkQuantity,
} from "@/utils/helpers";

import { HistoryBottom, HistoryItem } from "@/components/history";
import { History } from "@/screens/History";

import { Gender } from "@/enums/settings/Gender";
import { MeasurementSystem } from "@/enums/settings/MeasurementSystem";
import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

jest.mock(
  "firebase/firestore",
  () =>
    jest.requireActual<typeof import("./helpers/fakeFirestore")>(
      "./helpers/fakeFirestore"
    ).firestoreModule
);
jest.mock("../../firebase", () => ({ firestore: {} }));
jest.mock("@/utils/healthkit-api", () => ({
  addWaterToHealthKit: () => {},
  deleteWaterFromHealthKit: () => {},
}));
jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("i18next", () => ({ t: (key: string) => key }));
jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: () => {} }),
}));
jest.mock("@/hooks", () => ({
  ...jest.requireActual<object>("@/hooks/useDisplayUnits"),
  ...jest.requireActual<object>("@/hooks/useTodaysDrinks"),
  ...jest.requireActual<object>("@/hooks/useDrinkManager"),
  usePeriodicRerender: () => {},
}));
/** The list measures its height first, which never happens in a test */
jest.mock("@/components/lists", () => ({
  CustomFlatList: ({
    data,
    renderItem,
  }: {
    data: { id: string }[];
    renderItem: (row: { item: { id: string } }) => React.JSX.Element;
  }) => {
    const { createElement, Fragment } =
      jest.requireActual<typeof import("react")>("react");
    return data.map((item) =>
      createElement(Fragment, { key: item.id }, renderItem({ item }))
    );
  },
}));

const WATER = 1;
const BEER = 5;

const newDrink = (id: string, typeID: number, quantity: number) => ({
  id,
  typeID,
  quantity,
  date: Date.now(),
});

/** Same drink with the ten fields saved by versions up to 1.6.8 */
const oldDrink = (id: string, typeID: number, quantity: number) => {
  const type = drinkTypeList.find((item) => item.typeID === typeID)!;
  const { hydroFactor, abv } = inputDrinkConfig.find(
    ({ drinkType }) => drinkType === type.drinkType
  )!;
  return {
    ...type,
    ...newDrink(id, typeID, quantity),
    hydrationQuantity: quantity * hydroFactor,
    abv,
  };
};

const mixed = () => [
  oldDrink("oldWater", WATER, 500),
  newDrink("newWater", WATER, 200),
  oldDrink("oldBeer", BEER, 500),
  newDrink("newBeer", BEER, 300),
];
const allNew = () =>
  mixed().map(({ id, typeID, quantity }) => newDrink(id, typeID, quantity));

describe("history with entries of 1.6.8 and 1.7.0", () => {
  it("writes ten fields before and four now", () => {
    expect(Object.keys(oldDrink("a", WATER, 1))).toHaveLength(10);
    expect(Object.keys(newDrink("a", WATER, 1))).toHaveLength(4);
  });

  it("calculates the same as with new entries only", () => {
    expect(totalDrinkQuantity(mixed())).toBe(1500);
    expect(totalHydratingDrinkQuantity(mixed())).toBe(
      totalHydratingDrinkQuantity(allNew())
    );
    expect(getDrinkShares(mixed())).toEqual(getDrinkShares(allNew()));
    expect(getDrinkShares(mixed()).map(({ typeID }) => typeID)).toEqual([
      BEER,
      WATER,
    ]);

    const bac = (drinks: DrinkHistoryItem[]) =>
      calculateCurrentBAC(drinks, Gender.Female, 65);
    expect(bac(mixed())).toBeGreaterThan(0);
    expect(bac(mixed())).toBe(bac(allNew()));
  });

  it.each(drinkTypeList.map(({ typeID }) => typeID))(
    "gets the stored hydration of drink type %i without the old field",
    (typeID) => {
      const drink = oldDrink("a", typeID, 330);
      expect(totalHydratingDrinkQuantity([drink])).toBe(drink.hydrationQuantity);
    }
  );

  describe("on the screen", () => {
    let screen: ReactTestRenderer;

    beforeEach(async () => {
      jest.useFakeTimers({ doNotFake: ["queueMicrotask", "setImmediate"] });
      await AsyncStorage.clear();
      fakeFirestore.reset();
      fakeFirestore.users = { anna: { userDrinkHistory: mixed() } };
      store.dispatch(
        setUserMetrics({ measurementSystem: MeasurementSystem.Metric })
      );
      store.dispatch(setUserAuth({ uid: "anna", isLoggedIn: true }));
      store.dispatch(setNetworkStatus({ isConnected: true, isReachable: true }));
      store.dispatch(setHistory(mixed()));
      await act(async () => {
        screen = create(
          <Provider store={store}>
            <SafeAreaProvider>
              <History />
            </SafeAreaProvider>
          </Provider>
        );
      });
    });

    afterEach(async () => {
      await act(async () => screen.unmount());
      jest.useRealTimers();
    });

    it("shows name, picture and totals of every entry", () => {
      const items = screen.root.findAllByType(HistoryItem);
      expect(
        items.map(({ props }) => [props.item.id, props.totalQuantity])
      ).toEqual([
        ["oldWater", 700],
        ["newWater", 700],
        ["oldBeer", 800],
        ["newBeer", 800],
      ]);
      expect(
        screen.root.findAllByType(HistoryBottom)[0]!.props
          .totalDrinkQuantityToday
      ).toBe(1500);

      const texts = screen.root
        .findAllByType(Text)
        .map(({ props }) => props.children);
      expect(texts.filter((text) => text === "drinks.water")).toHaveLength(2);
      expect(texts.filter((text) => text === "drinks.beer")).toHaveLength(2);

      const pictures = screen.root
        .findAllByType(Image)
        .map(({ props }) => props.source)
        .filter(
          (source) => source && Object.values(drinkImageMap).includes(source)
        );
      expect(pictures).toHaveLength(4);
    });

    it.each(["oldWater", "newWater", "oldBeer", "newBeer"])(
      "removes %s from the phone and from Firestore, and nothing else",
      async (id) => {
        const hook = await renderHook(useDrinkManager);
        const [, removeDrink] = hook.current;
        const item = store
          .getState()
          .drinkHistory.find((drink: DrinkHistoryItem) => drink.id === id)!;

        await act(async () => {
          removeDrink(item);
          await jest.advanceTimersByTimeAsync(500);
        });

        const rest = mixed()
          .map((drink) => drink.id)
          .filter((other) => other !== id);
        const ids = (drinks: DrinkHistoryItem[]) => drinks.map((d) => d.id);
        expect(ids(store.getState().drinkHistory)).toEqual(rest);
        expect(ids(fakeFirestore.history("anna"))).toEqual(rest);
      }
    );
  });
});
