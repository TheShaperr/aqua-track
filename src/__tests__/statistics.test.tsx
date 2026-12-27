import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { ComponentType } from "react";
import { act, create, ReactTestRenderer } from "react-test-renderer";
import { Provider } from "react-redux";
import { LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import { VictoryPie } from "victory-native";

import store from "@/store";
import { setHistory } from "@/store/drinkHistory";
import { setUserMetrics } from "@/store/userData";
import { Statistics } from "@/screens/Statistics";
import { getDrinkShares } from "@/utils/drinkShares";
import { drinkTypeList } from "@/utils/maps";
import { ONE_DAY } from "@/utils/constants";

import { MeasurementSystem } from "@/enums/settings/MeasurementSystem";

jest.mock("i18next", () => ({ t: (key: string) => key }));
jest.mock("victory-native", () => ({ VictoryPie: () => null }));
jest.mock("@react-navigation/native", () => ({ useFocusEffect: () => {} }));
jest.mock("@/hooks", () => ({
  ...jest.requireActual<object>("@/hooks/useDisplayUnits"),
  ...jest.requireActual<object>("@/hooks/useTodaysDrinks"),
}));

const WATER = 1;
const TEA = 2;
const COFFEE = 4;

const drink = (id: string, typeID: number, quantity: number, date?: number) => ({
  id,
  typeID,
  quantity,
  date: date ?? Date.now(),
});

interface PieProps {
  width: number;
  height: number;
  labels: (slice: { datum: { y: number } }) => string;
}

describe("shares of the drinks", () => {
  it("adds up each type and puts the largest first", () => {
    const shares = getDrinkShares([
      drink("a", COFFEE, 250),
      drink("b", WATER, 500),
      drink("c", WATER, 250),
    ]);

    expect(shares.map(({ typeID, percent }) => [typeID, percent])).toEqual([
      [WATER, 75],
      [COFFEE, 25],
    ]);
  });

  it("has no shares without drinks", () => {
    expect(getDrinkShares([])).toEqual([]);
    expect(getDrinkShares([drink("empty", WATER, 0)])).toEqual([]);
  });

  it("does not fail for a type of a newer version", () => {
    expect(getDrinkShares([drink("new", 99, 100)])).toEqual([
      { typeID: 99, label: "", color: "#000000", percent: 100 },
    ]);
  });

  it("uses a different color for every drink", () => {
    const colors = drinkTypeList.map(({ color }) => color);

    expect(new Set(colors).size).toBe(drinkTypeList.length);
  });
});

describe("pie chart", () => {
  let screen: ReactTestRenderer;

  const texts = () =>
    screen.root.findAllByType(Text).map(({ props }) => props.children);

  /** The size is the one of the pie, or of everything if `target` is the wrapper */
  const setSize = (target: "wrapper" | "pie", width: number, height: number) =>
    act(async () => {
      const views = screen.root
        .findAllByType(View)
        .filter(({ props }) => props.onLayout);
      views[target === "wrapper" ? 0 : 1]!.props.onLayout?.({
        nativeEvent: { layout: { x: 0, y: 0, width, height } },
      } as LayoutChangeEvent);
    });

  const show = async (width: number, height: number) => {
    await act(async () => {
      screen = create(
        <Provider store={store}>
          <Statistics />
        </Provider>
      );
    });
    await setSize("pie", width, height);
  };

  const direction = () =>
    StyleSheet.flatten(screen.root.findAllByType(View)[0]!.props.style)
      ?.flexDirection;

  const pie = () => screen.root.findAllByType(VictoryPie as ComponentType<PieProps>)[0]!.props;

  beforeEach(() => {
    store.dispatch(
      setUserMetrics({ measurementSystem: MeasurementSystem.Metric })
    );
    store.dispatch(
      setHistory([
        drink("yesterday", TEA, 999, Date.now() - ONE_DAY),
        drink("water", WATER, 950),
        drink("coffee", COFFEE, 45),
        drink("tea", TEA, 5),
      ])
    );
  });

  afterEach(async () => {
    await act(async () => screen.unmount());
  });

  it("lists all drinks of today and the total", async () => {
    await show(300, 200);

    expect(texts()).toEqual([
      "1000 unit.ml",
      "history.todayTotal",
      "drinks.water",
      "95%",
      "drinks.coffee",
      "5%",
      "drinks.tea",
      "1%",
    ]);
  });

  it("fits into the space it gets", async () => {
    await show(300, 120);

    expect(pie().width).toBe(120);
    expect(pie().height).toBe(120);
  });

  it("has the legend beside it only if there is little height", async () => {
    await show(300, 200);
    expect(direction()).toBeUndefined();

    await setSize("wrapper", 800, 300);
    expect(direction()).toBe("row");

    // A sheet on a tablet, also when the tablet is turned
    await setSize("wrapper", 520, 560);
    expect(direction()).toBeUndefined();
  });

  it("has labels only on slices with enough room", async () => {
    await show(300, 200);
    const label = (y: number) => pie().labels({ datum: { y } });

    expect(label(95)).toBe("95%");
    expect(label(7.6)).toBe("8%");
    expect(label(4.5)).toBe("");
  });
});
