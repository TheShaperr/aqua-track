import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, create, ReactTestRenderer } from "react-test-renderer";
import {
  FlatList,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { CustomFlatList } from "@/components/lists";
import { FadeInOnFocus } from "@/components/wrappers";
import { CustomTabBar } from "@/navigation/CustomTabBar";
import { color } from "@/utils/constants";

import { DrinkRouteName } from "@/enums/routes/DrinkRouteName";
import { MainRouteName } from "@/enums/routes/MainRouteName";

let mockIsFocused = true;

jest.mock("react-native-worklets", () =>
  jest.requireActual("react-native-worklets/src/mock")
);
/** The values of the mock start again with every render, these stay and show their changes */
jest.mock("react-native-reanimated", () => {
  const { useState } = jest.requireActual<typeof import("react")>("react");
  return {
    ...jest.requireActual<object>("react-native-reanimated/mock"),
    __esModule: true,
    default: jest.requireActual<{ default: object }>(
      "react-native-reanimated/mock"
    ).default,
    useSharedValue: (initialValue: unknown) => {
      const [value, setValue] = useState(initialValue);
      return {
        get value() {
          return value;
        },
        set value(newValue) {
          setValue(newValue);
        },
      };
    },
  };
});
jest.mock("@/components/navigation", () => ({ WaterDropButton: () => null }));
jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@react-navigation/native", () => ({
  useFocusEffect: (effect: () => void) => {
    const { useEffect } = jest.requireActual<typeof import("react")>("react");
    useEffect(() => {
      if (mockIsFocused) effect();
    }, [effect, mockIsFocused]);
  },
}));

let screen: ReactTestRenderer;

const show = (element: React.JSX.Element) =>
  act(async () => {
    if (screen) screen.update(element);
    else screen = create(element);
  });

const layout = (x: number, width: number, height: number) =>
  ({ nativeEvent: { layout: { x, y: 0, width, height } } }) as LayoutChangeEvent;

const styleOf = ({ props }: { props: { style?: unknown } }) =>
  StyleSheet.flatten(props.style as object) as Record<string, unknown>;

beforeEach(() => {
  mockIsFocused = true;
});

afterEach(async () => {
  await act(async () => screen.unmount());
  screen = undefined as unknown as ReactTestRenderer;
});

describe("list with animated removal", () => {
  const list = (ids: string[], animatesRemoval: boolean) => (
    <CustomFlatList
      data={ids.map((id) => ({ id }))}
      rowsOfListItemsOnScreen={5}
      wrapperStyles={{}}
      animatesRemoval={animatesRemoval}
      renderItem={({ item }) => <Text>{item.id}</Text>}
    />
  );

  const shownIds = () =>
    screen.root.findAllByType(Text).map(({ props }) => props.children);

  const animated = () =>
    screen.root
      .findAllByType(Animated.View)
      .filter(({ props }) => props.exiting);

  const setHeight = () =>
    act(async () => {
      screen.root.findAllByType(View)[0]!.props.onLayout?.(layout(0, 300, 500));
    });

  it("waits for its height, so that the items do not grow visibly", async () => {
    await show(list(["a", "b"], true));
    expect(shownIds()).toEqual([]);

    await setHeight();
    expect(shownIds()).toEqual(["a", "b"]);
  });

  it("fades items out and keeps the others", async () => {
    await show(list(["a", "b", "c"], true));
    await setHeight();
    expect(animated()).toHaveLength(3);

    await show(list(["a", "c"], true));
    expect(shownIds()).toEqual(["a", "c"]);

    await show(list([], true));
    expect(shownIds()).toEqual([]);

    await show(list(["d"], true));
    expect(shownIds()).toEqual(["d"]);
  });

  it("stays a normal list without the option", async () => {
    await show(list(["a", "b"], false));

    expect(shownIds()).toEqual(["a", "b"]);
    expect(animated()).toHaveLength(0);
    expect(screen.root.findAllByType(FlatList)).toHaveLength(1);
  });
});

describe("tab bar", () => {
  const HOME = 0;
  const HISTORY = 2;

  const routes = [
    MainRouteName.Home,
    DrinkRouteName.DrinkInput,
    MainRouteName.History,
  ].map((name) => ({ name, key: name }));

  const tabBar = (index: number) => (
    <SafeAreaInsetsContext.Provider
      value={{ top: 0, right: 0, bottom: 0, left: 0 }}
    >
      <CustomTabBar
        {...({ state: { index, routes }, navigation: {} } as unknown as Parameters<
          typeof CustomTabBar
        >[0])}
      />
    </SafeAreaInsetsContext.Provider>
  );

  const setTabLayouts = () =>
    act(async () => {
      const tabs = screen.root
        .findAllByType(View)
        .filter(({ props }) => props.onLayout);
      tabs[0]!.props.onLayout?.(layout(0, 120, 60));
      tabs[1]!.props.onLayout?.(layout(200, 120, 60));
    });

  const highlightPositions = () =>
    screen.root
      .findAllByType(Animated.View)
      .map((view) => styleOf(view)?.transform as { translateX?: number }[])
      .flatMap((transform) => transform?.[0]?.translateX ?? []);

  const highlighted = () =>
    screen.root
      .findAllByType(View)
      .filter((view) => styleOf(view)?.backgroundColor === color.LIGHTBLUE)
      .length;

  const labelColors = () =>
    screen.root.findAllByType(Animated.Text).map((text) => styleOf(text).color);

  it("highlights the focused tab before the size of the tabs is known", async () => {
    await show(tabBar(HOME));

    expect(highlightPositions()).toEqual([]);
    expect(highlighted()).toBe(1);
    expect(labelColors()).toEqual([color.WHITE, color.LIGHTBLUE]);
  });

  it("moves the only highlight to the other tab and back", async () => {
    await show(tabBar(HOME));
    await setTabLayouts();
    expect(highlightPositions()).toEqual([0]);

    await show(tabBar(HISTORY));
    expect(highlightPositions()).toEqual([200]);
    expect(labelColors()).toEqual([color.LIGHTBLUE, color.WHITE]);

    await show(tabBar(HOME));
    expect(highlightPositions()).toEqual([0]);
    expect(labelColors()).toEqual([color.WHITE, color.LIGHTBLUE]);
    expect(highlighted()).toBe(1);
  });
});

describe("content that fades in", () => {
  const content = (name: string) => (
    <FadeInOnFocus key={name}>
      <Text>{name}</Text>
    </FadeInOnFocus>
  );

  const opacity = () =>
    styleOf(screen.root.findAllByType(Animated.View)[0]!).opacity;

  it("appears when the user is on the screen", async () => {
    await show(content("tip"));

    expect(opacity()).toBe(1);
  });

  it("waits hidden until the user is back, every time it is replaced", async () => {
    await show(content("tip"));

    for (const name of ["summary", "tip"]) {
      mockIsFocused = false;
      await show(content(name));
      expect(opacity()).toBe(0);

      mockIsFocused = true;
      await show(content(name));
      expect(opacity()).toBe(1);
    }
  });

  it("stays visible while the user is on another screen", async () => {
    await show(content("tip"));
    mockIsFocused = false;
    await show(content("tip"));

    expect(opacity()).toBe(1);
  });
});
