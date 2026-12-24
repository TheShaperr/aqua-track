import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { act, create, ReactTestRenderer } from "react-test-renderer";
import {
  Dimensions,
  FlatList,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { GradientWrapper } from "@/components/wrappers";
import { CardButton } from "@/components/buttons";
import { CustomFlatList } from "@/components/lists";
import { DrinkSelection } from "@/screens/drinkInput/DrinkSelection";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ navigate: () => {} }),
}));
jest.mock("@/components/buttons", () => ({
  BackButton: () => null,
  CardButton: () => null,
}));

/** The folded iPhone Duo has the camera and the clock at the side */
const FOLDED = { width: 466, height: 678 };
const UNFOLDED = { width: 951, height: 669 };
const FOLDED_INSETS = { top: 0, right: 84, bottom: 34, left: 0 };
const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };

let screen: ReactTestRenderer;

const setWindow = (size: { width: number; height: number }) => {
  const dimensions = { ...size, scale: 3, fontScale: 1 };
  Dimensions.set({ window: dimensions, screen: dimensions });
};

const render = (element: React.JSX.Element) =>
  act(async () => {
    screen = create(element);
  });

const styleOf = (instance: { props: { style?: unknown } }) =>
  StyleSheet.flatten(instance.props.style as object) as Record<string, number>;

afterEach(async () => {
  await act(async () => screen.unmount());
});

describe("space for the camera", () => {
  /** All margins between the text and the edge of the screen */
  const marginsRight = () => {
    const margins: number[] = [];
    let { parent: instance } = screen.root.findAllByType(Text)[0]!;
    while (instance) {
      const { marginRight } = styleOf(instance) ?? {};
      if (instance.type === "View" && marginRight) margins.push(marginRight);
      instance = instance.parent;
    }
    return margins;
  };

  it("stays free once, also if the wrappers are nested", async () => {
    await render(
      <SafeAreaInsetsContext.Provider value={FOLDED_INSETS}>
        <GradientWrapper>
          <GradientWrapper>
            <Text>content</Text>
          </GradientWrapper>
        </GradientWrapper>
      </SafeAreaInsetsContext.Provider>
    );

    expect(marginsRight()).toEqual([84]);
  });

  it("is not needed for the background of the app, outside of the provider", async () => {
    await render(
      <SafeAreaInsetsContext.Provider value={null}>
        <GradientWrapper>
          <Text>content</Text>
        </GradientWrapper>
      </SafeAreaInsetsContext.Provider>
    );

    expect(marginsRight()).toEqual([]);
  });
});

describe("drink selection", () => {
  const list = () => screen.root.findAllByType(FlatList)[0]!.props;

  const itemWidth = () => {
    let instance = screen.root.findAllByType(CardButton)[0]!.parent;
    while (instance && !styleOf(instance)?.width) instance = instance.parent;
    return styleOf(instance!).width!;
  };

  const selection = (insets: typeof NO_INSETS) => (
    <SafeAreaInsetsContext.Provider value={insets}>
      <DrinkSelection />
    </SafeAreaInsetsContext.Provider>
  );

  it("follows the window when the iPhone Duo is folded and unfolded", async () => {
    setWindow(FOLDED);
    await render(selection(FOLDED_INSETS));

    expect(list().numColumns).toBe(2);
    expect(itemWidth() * 2).toBeLessThan(FOLDED.width - FOLDED_INSETS.right);

    await act(async () => {
      setWindow(UNFOLDED);
      screen.update(selection(NO_INSETS));
    });

    expect(list().numColumns).toBe(3);
    expect(itemWidth() * 3).toBeLessThan(UNFOLDED.width);
    expect(itemWidth() * 3).toBeGreaterThan(UNFOLDED.width * 0.85);

    await act(async () => {
      setWindow(FOLDED);
      screen.update(selection(FOLDED_INSETS));
    });

    expect(list().numColumns).toBe(2);
  });
});

describe("list", () => {
  const rowHeight = async (
    listHeight: number,
    minItemHeight?: { minItemHeight: number }
  ) => {
    await render(
      <CustomFlatList
        data={["row"]}
        rowsOfListItemsOnScreen={5}
        {...minItemHeight}
        wrapperStyles={{}}
        renderItem={({ item }) => <Text>{item}</Text>}
      />
    );
    await act(async () => {
      screen.root.findAllByType(View)[0]!.props.onLayout?.({
        nativeEvent: {
          layout: { x: 0, y: 0, width: 300, height: listHeight },
        },
      } as LayoutChangeEvent);
    });
    let { parent: instance } = screen.root.findAllByType(Text)[0]!;
    while (instance && styleOf(instance)?.height === undefined)
      instance = instance.parent;
    return styleOf(instance!).height;
  };

  it("shares the height between the rows", async () => {
    expect(await rowHeight(500, { minItemHeight: 80 })).toBe(100);
  });

  it("does not squeeze the rows on a short screen", async () => {
    expect(await rowHeight(300, { minItemHeight: 80 })).toBe(80);
  });

  it("has no minimum unless it is set", async () => {
    expect(await rowHeight(300)).toBe(60);
  });
});
