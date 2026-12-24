import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, create, ReactTestRenderer } from "react-test-renderer";
import { Provider } from "react-redux";

import store from "@/store";
import { removeFromHistory, setHistory } from "@/store/drinkHistory";
import { setUserMetrics } from "@/store/userData";
import { ONE_DAY } from "@/utils/constants";

import { HistoryItem } from "@/components/history";
import { History } from "@/screens/History";

import { MeasurementSystem } from "@/enums/settings/MeasurementSystem";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: () => {} }),
}));
jest.mock("@/components/buttons", () => ({ SettingsButton: () => null }));
jest.mock("@/components/history", () => ({
  HistoryItem: () => null,
  HistoryBottom: () => null,
}));
jest.mock("@/components/lists", () => {
  const { createElement, Fragment } =
    jest.requireActual<typeof import("react")>("react");
  return {
    CustomFlatList: ({
      data,
      renderItem,
    }: {
      data: { id: string }[];
      renderItem: (row: { item: { id: string } }) => React.JSX.Element;
    }) =>
      data.map((item) =>
        createElement(Fragment, { key: item.id }, renderItem({ item }))
      ),
  };
});
jest.mock("@/hooks", () => ({
  ...jest.requireActual<object>("@/hooks/useDisplayUnits"),
  ...jest.requireActual<object>("@/hooks/useTodaysDrinks"),
  usePeriodicRerender: () => {},
}));

const drink = (id: string, typeID: number, quantity: number, date?: number) => ({
  id,
  typeID,
  quantity,
  date: date ?? Date.now(),
});

describe("history", () => {
  let screen: ReactTestRenderer;

  const totals = () =>
    screen.root
      .findAllByType(HistoryItem)
      .map(({ props }) => [props.item.id, props.totalQuantity]);

  beforeEach(async () => {
    store.dispatch(
      setUserMetrics({ measurementSystem: MeasurementSystem.Metric })
    );
    store.dispatch(
      setHistory([
        drink("yesterday", 1, 999, Date.now() - ONE_DAY),
        drink("water1", 1, 500),
        drink("coffee", 4, 250),
        drink("water2", 1, 330),
      ])
    );
    await act(async () => {
      screen = create(
        <Provider store={store}>
          <History />
        </Provider>
      );
    });
  });

  afterEach(() => act(async () => screen.unmount()));

  it("shows today's total of the same drink type for every entry", () => {
    expect(totals()).toEqual([
      ["water1", 830],
      ["coffee", 250],
      ["water2", 830],
    ]);
  });

  it("updates the totals when a drink is removed", async () => {
    await act(async () => {
      store.dispatch(removeFromHistory("water1"));
    });

    expect(totals()).toEqual([
      ["coffee", 250],
      ["water2", 330],
    ]);
  });
});
