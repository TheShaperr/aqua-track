import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, create, ReactTestRenderer } from "react-test-renderer";
import { Provider } from "react-redux";
import { LayoutChangeEvent, Modal, Text, View } from "react-native";

import store from "@/store";
import { setHistory } from "@/store/drinkHistory";
import { setUserMetrics } from "@/store/userData";
import { DrinkSummaryCard, TipCard } from "@/components/cards";
import { Glass } from "@/components/glass";
import { SettingsButton } from "@/components/buttons";
import { RootScreen } from "@/screens/RootScreen";
import { Statistics } from "@/screens/Statistics";

import { MeasurementSystem } from "@/enums/settings/MeasurementSystem";

const mockNavigate = jest.fn();
let mockIsFocused = true;

jest.mock("react-native-worklets", () =>
  jest.requireActual("react-native-worklets/src/mock")
);
jest.mock("react-native-reanimated", () =>
  jest.requireActual("react-native-reanimated/mock")
);
jest.mock("react-native-haptic-feedback", () => ({ trigger: () => {} }));
jest.mock("victory-native", () => ({ VictoryPie: () => null }));
jest.mock("i18next", () => ({ t: (key: string) => key }));
jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useFocusEffect: (effect: () => void) => {
    const { useEffect } = jest.requireActual<typeof import("react")>("react");
    useEffect(() => {
      if (mockIsFocused) effect();
    }, [effect, mockIsFocused]);
  },
}));
jest.mock("@/hooks", () => ({
  ...jest.requireActual<object>("@/hooks/useDisplayUnits"),
  ...jest.requireActual<object>("@/hooks/useHydration"),
  ...jest.requireActual<object>("@/hooks/usePeriodicRerender"),
  ...jest.requireActual<object>("@/hooks/useTodaysDrinks"),
}));

const WATER = 1;
const TEA = 2;
const COFFEE = 4;
const BEER = 5;

const drink = (typeID: number, quantity: number, id = `${typeID}`) => ({
  id,
  typeID,
  quantity,
  date: Date.now(),
});

let screen: ReactTestRenderer;

const app = () => (
  <Provider store={store}>
    <RootScreen />
  </Provider>
);

const setDrinks = (...drinks: ReturnType<typeof drink>[]) =>
  act(async () => {
    store.dispatch(setHistory(drinks));
  });

const show = async (...drinks: ReturnType<typeof drink>[]) => {
  await setDrinks(...drinks);
  await act(async () => {
    screen = create(app());
  });
  // The glass is drawn as soon as it knows its size
  const wrapper = screen.root
    .findAllByType(Glass)[0]!
    .findAllByType(View)[0]!;
  await act(async () => {
    wrapper.props.onLayout?.({
      nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 400 } },
    } as LayoutChangeEvent);
  });
};

const count = <P,>(type: React.ComponentType<P>) =>
  screen.root.findAllByType(type).length;

const level = () => screen.root.findAllByType(Glass)[0]!.props.level;

const isDrawn = (testID: string) =>
  screen.root.findAllByProps({ testID }).length > 0;

const texts = <P,>(type: React.ComponentType<P>) =>
  screen.root
    .findAllByType(type)[0]!
    .findAllByType(Text)
    .map(({ props }) => props.children);

const byLabel = (accessibilityLabel: string) =>
  screen.root.findAllByProps({ accessibilityLabel })[0]!;

const glassButton = () =>
  byLabel(`home.header: ${Math.round(level() * 100)}%`);

const press = ({ props }: { props: { onPress?: unknown } }) =>
  act(async () => {
    (props.onPress as (() => void) | undefined)?.();
  });

const finishAnimations = () =>
  act(async () => {
    jest.advanceTimersByTime(1000);
  });

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 5, 10, 12) });
  mockIsFocused = true;
  mockNavigate.mockClear();
  store.dispatch(
    setUserMetrics({
      measurementSystem: MeasurementSystem.Metric,
      weight: 75,
      dailyHydrationGoal: 2500,
    })
  );
});

afterEach(async () => {
  await act(async () => screen.unmount());
  jest.useRealTimers();
});

describe("glass on the home screen", () => {
  it("is empty and thirsty on a day without drinks, with a tip below", async () => {
    await show();

    expect(level()).toBe(0);
    expect(isDrawn("flat-mouth")).toBe(true);
    expect(count(TipCard)).toBe(1);
    expect(count(DrinkSummaryCard)).toBe(0);
  });

  it("draws a new mouth when the last drink is removed, instead of changing the smile", async () => {
    await show(drink(WATER, 1500));
    const [smile] = screen.root.findAllByProps({ testID: "smile" });
    expect(smile).toBeDefined();

    await setDrinks();
    const [flatMouth] = screen.root.findAllByProps({ testID: "flat-mouth" });
    expect(flatMouth).toBeDefined();
    expect(flatMouth === smile).toBe(false);
  });

  it("is as full as the goal is reached", async () => {
    await show(drink(WATER, 1500), drink(COFFEE, 200));

    expect(level()).toBe(0.66);
    expect(isDrawn("smile")).toBe(true);
    expect(isDrawn("cheeks")).toBe(false);
    expect(byLabel("home.header: 66%")).toBeDefined();
  });

  it("is never fuller than full or emptier than empty", async () => {
    await show(drink(WATER, 9000));
    expect(level()).toBe(1);

    await setDrinks(drink(BEER, 1000));
    expect(level()).toBe(0);
  });

  it("winks as long as the user has alcohol in the blood", async () => {
    await show(drink(WATER, 1500), drink(BEER, 500));
    expect(isDrawn("cheeks")).toBe(true);
    expect(isDrawn("wink")).toBe(true);

    await act(async () => {
      jest.advanceTimersByTime(4 * 60 * 60 * 1000);
    });
    expect(isDrawn("cheeks")).toBe(false);
    expect(isDrawn("eye")).toBe(true);
  });

  it("moves the water only when the user is back on the screen", async () => {
    await show(drink(WATER, 500));
    expect(level()).toBe(0.2);

    mockIsFocused = false;
    await act(async () => screen.update(app()));
    await setDrinks(drink(WATER, 500), drink(WATER, 500, "second"));
    expect(level()).toBe(0.2);

    mockIsFocused = true;
    await act(async () => {
      jest.advanceTimersByTime(60 * 1000);
    });
    expect(level()).toBe(0.4);
  });
});

describe("short statistics below the glass", () => {
  it("has the total and the three most frequent drinks", async () => {
    await show(
      drink(TEA, 250),
      drink(WATER, 1500),
      drink(COFFEE, 200),
      drink(BEER, 550)
    );

    expect(texts(DrinkSummaryCard)).toEqual([
      "2500 unit.ml",
      "history.todayTotal",
      "drinks.water",
      "60%",
      "drinks.beer",
      "22%",
      "drinks.tea",
      "10%",
    ]);
  });

  it("uses the units of the user", async () => {
    store.dispatch(
      setUserMetrics({ measurementSystem: MeasurementSystem.Imperial })
    );
    await show(drink(WATER, 500));

    expect(texts(DrinkSummaryCard)[0]).toBe("17 unit.oz");
  });

  it("does not fail for a drink of a newer version", async () => {
    await show(drink(99, 100));

    expect(texts(DrinkSummaryCard)[0]).toBe("100 unit.ml");
  });
});

describe("statistics", () => {
  const open = () => press(glassButton());

  it("open from the glass and from the card, and close again", async () => {
    await show(drink(WATER, 500));
    expect(count(Statistics)).toBe(0);

    await open();
    expect(count(Statistics)).toBe(1);

    await press(byLabel("button.back"));
    await finishAnimations();
    expect(count(Statistics)).toBe(0);

    await press(screen.root.findAllByType(DrinkSummaryCard)[0]!);
    expect(count(Statistics)).toBe(1);

    await act(async () => {
      const { onRequestClose } = screen.root.findAllByType(Modal)[0]!.props;
      (onRequestClose as () => void)();
    });
    await finishAnimations();
    expect(count(Statistics)).toBe(0);
  });

  it("do not open without drinks", async () => {
    await show();

    expect(glassButton().props.disabled).toBe(true);
    await open();
    expect(count(Statistics)).toBe(0);
  });

  it("close when the day ends, and stay closed after the next drink", async () => {
    await show(drink(WATER, 500));
    await open();

    await setDrinks();
    expect(count(Statistics)).toBe(0);
    expect(count(TipCard)).toBe(1);

    await setDrinks(drink(WATER, 250));
    expect(count(Statistics)).toBe(0);
  });
});

it("still leads to the settings", async () => {
  await show();
  await press(screen.root.findAllByType(SettingsButton)[0]!);

  expect(mockNavigate).toHaveBeenCalledTimes(1);
});
