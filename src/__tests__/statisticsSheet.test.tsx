import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { ComponentType } from "react";
import { act, create, ReactTestRenderer } from "react-test-renderer";
import { Provider } from "react-redux";
import { Dimensions } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import store from "@/store";
import { setHistory } from "@/store/drinkHistory";
import { MainNavigation } from "@/navigation/AppNavigation";
import { StatisticsSheet } from "@/screens/StatisticsSheet";
import { sheetHeight, sheetHeightWide } from "@/utils/constants/components";

import { MainRouteName } from "@/enums/routes/MainRouteName";

interface ScreenProps {
  name: string;
  options?: Record<string, unknown>;
}

const mockGoBack = jest.fn();
const mockScreen: ComponentType<ScreenProps> = () => null;

jest.mock("@react-navigation/native", () => ({
  useNavigation: () => ({ goBack: mockGoBack }),
}));
jest.mock("@react-navigation/native-stack", () => ({
  createNativeStackNavigator: () => ({
    Navigator: ({ children }: { children: React.ReactNode }) => children,
    Screen: (props: ScreenProps) => {
      const { createElement } =
        jest.requireActual<typeof import("react")>("react");
      return createElement(mockScreen, props);
    },
  }),
}));
jest.mock("@react-navigation/bottom-tabs", () => ({
  createBottomTabNavigator: () => ({}),
}));
jest.mock("@/navigation/CustomTabBar", () => ({}));
jest.mock("@/components/settings/SettingsList", () => ({}));
jest.mock("@/screens", () => ({}));
jest.mock("@/screens/settings", () => ({}));
jest.mock("@/screens/startup", () => ({}));
jest.mock("@/screens/startup/CalculateDailyIntake", () => ({}));
jest.mock("@/screens/DeleteAccount", () => ({}));
jest.mock("@/screens/InAppBrowser", () => ({}));
jest.mock("@/screens/Statistics", () => ({ Statistics: () => null }));
jest.mock("@/hooks", () => ({
  ...jest.requireActual<object>("@/hooks/useTodaysDrinks"),
}));

let screen: ReactTestRenderer;

const setDrinks = (...ids: string[]) =>
  act(async () => {
    store.dispatch(
      setHistory(
        ids.map((id) => ({ id, typeID: 1, quantity: 250, date: Date.now() }))
      )
    );
  });

beforeEach(() => {
  mockGoBack.mockClear();
});

afterEach(() => act(async () => screen.unmount()));

describe("sheet of the statistics", () => {
  const options = async (width: number, height: number) => {
    const window = { width, height, scale: 3, fontScale: 1 };
    Dimensions.set({ window, screen: window });
    await act(async () => {
      screen = create(<MainNavigation />);
    });
    return screen.root
      .findAllByType(mockScreen)
      .find(({ props }) => props.name === MainRouteName.Statistics)!.props
      .options!;
  };

  it("is the one of the system, so that it can be swiped down", async () => {
    const { presentation, gestureEnabled, sheetGrabberVisible } = await options(
      402,
      874
    );

    expect(presentation).toBe("formSheet");
    expect(gestureEnabled).not.toBe(false);
    expect(sheetGrabberVisible).toBe(true);
  });

  it.each([
    { device: "phone", width: 402, height: 874, detent: sheetHeight },
    { device: "folded phone", width: 466, height: 678, detent: sheetHeight },
    { device: "tablet", width: 1032, height: 1376, detent: sheetHeightWide },
  ])("has the right height on a $device", async ({ width, height, detent }) => {
    const { sheetAllowedDetents } = await options(width, height);

    expect(sheetAllowedDetents).toEqual([detent]);
  });
});

describe("content of the sheet", () => {
  const show = () =>
    act(async () => {
      screen = create(
        <SafeAreaInsetsContext.Provider
          value={{ top: 0, right: 0, bottom: 34, left: 0 }}
        >
          <Provider store={store}>
            <StatisticsSheet />
          </Provider>
        </SafeAreaInsetsContext.Provider>
      );
    });

  it("stays open while there are drinks", async () => {
    await setDrinks("a", "b");
    await show();
    await setDrinks("a");

    expect(mockGoBack).not.toHaveBeenCalled();
  });

  it("closes once when the day ends", async () => {
    await setDrinks("a");
    await show();

    await setDrinks();
    expect(mockGoBack).toHaveBeenCalledTimes(1);

    await setDrinks("b");
    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });
});
