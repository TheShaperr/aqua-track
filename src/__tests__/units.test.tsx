import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { act, create, ReactTestRenderer } from "react-test-renderer";
import { Provider } from "react-redux";

import { renderHook } from "@/__tests__/helpers/renderHook";

import store from "@/store";
import { setUserMetrics } from "@/store/userData";

import { CustomSelectBox, CustomTextField } from "@/components/input";
import { PrimaryButton } from "@/components/buttons";
import { AskWrapper } from "@/components/startup/AskWrapper";
import { ProfileSettings } from "@/screens/settings/ProfileSettings";
import { useDisplayUnits } from "@/hooks";

import { FormInputType } from "@/enums/input/FormInputType";
import { StartupRouteName } from "@/enums/routes/StartupRouteName";
import { ExerciseLevel } from "@/enums/settings/ExerciseLevel";
import { MeasurementSystem } from "@/enums/settings/MeasurementSystem";
import { initialUserMetrics } from "@/utils/constants";

const mockNavigation = { navigate: jest.fn(), dispatch: jest.fn() };

jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock("@react-navigation/native", () => ({
  useNavigation: () => mockNavigation,
  StackActions: { pop: () => ({}) },
}));
jest.mock("@/components/wrappers", () => ({
  ContentPage: ({ children }: { children: unknown }) => children,
  GradientWrapper: ({ children }: { children: unknown }) => children,
}));
jest.mock("@/hooks", () => ({
  ...jest.requireActual<object>("@/hooks/useDisplayUnits"),
  ...jest.requireActual<object>("@/hooks/useFormValidation"),
  ...jest.requireActual<object>("@/hooks/useModal"),
  ...jest.requireActual<object>("@/hooks/useSelectBoxItems"),
}));

const metrics = () => store.getState().userData.userMetrics;

const render = async (element: React.JSX.Element) => {
  let screen: ReactTestRenderer | undefined;
  await act(async () => {
    screen = create(<Provider store={store}>{element}</Provider>);
  });
  return screen as ReactTestRenderer;
};

const weightField = (screen: ReactTestRenderer) => {
  const field = screen.root
    .findAllByType(CustomTextField)
    .find((item) => item.props.append);
  if (!field) throw new Error("No weight field on screen");
  return field.props;
};

const typeWeight = (screen: ReactTestRenderer, value: string) =>
  act(async () => weightField(screen).handleOnChangeText?.(value));

const pressButton = (screen: ReactTestRenderer) =>
  act(async () => screen.root.findAllByType(PrimaryButton)[0]?.props.onPress());

beforeEach(() => {
  store.dispatch(
    setUserMetrics({
      ...initialUserMetrics,
      weight: 70,
      exerciseLvl: ExerciseLevel.No,
      measurementSystem: MeasurementSystem.Metric,
      dailyHydrationGoal: 2300,
    })
  );
});

describe("volumes", () => {
  it.each([
    { ml: 500, oz: 17 },
    { ml: 250, oz: 8 },
    { ml: 1000, oz: 34 },
    { ml: 3000, oz: 101 },
    { ml: 0, oz: 0 },
  ])("shows $ml ml as $oz US fluid ounces", async ({ ml, oz }) => {
    store.dispatch(
      setUserMetrics({ measurementSystem: MeasurementSystem.Imperial })
    );
    const units = await renderHook(() => useDisplayUnits());

    expect(units.current.displayRoundedVolume(ml)).toBe(oz);
  });

  it("shows milliliters unchanged in the metric system", async () => {
    const units = await renderHook(() => useDisplayUnits());

    expect(units.current.displayVolumeWithUnit(330)).toBe("330 unit.ml");
  });
});

describe("weight in the profile", () => {
  const selectSystem = (screen: ReactTestRenderer, system: MeasurementSystem) =>
    act(async () => {
      screen.root
        .findAllByType(CustomSelectBox)
        .find(
          (item) => item.props.label === "settings.profile.measurementSystem"
        )
        ?.props.handleOnSelect(system);
    });

  it("switches value and unit together with the unsaved system and back", async () => {
    const screen = await render(<ProfileSettings />);
    expect(weightField(screen)).toMatchObject({
      value: "70",
      append: "unit.kg",
    });

    await selectSystem(screen, MeasurementSystem.Imperial);
    expect(weightField(screen)).toMatchObject({
      value: "154",
      append: "unit.lbs",
    });

    await selectSystem(screen, MeasurementSystem.Metric);
    expect(weightField(screen)).toMatchObject({
      value: "70",
      append: "unit.kg",
    });
  });

  it("saves a weight typed in pounds as kilograms with the matching goal", async () => {
    const screen = await render(<ProfileSettings />);
    await selectSystem(screen, MeasurementSystem.Imperial);
    await typeWeight(screen, "200");
    expect(weightField(screen).value).toBe("200");

    await pressButton(screen);

    expect(metrics().weight).toBeCloseTo(90.7, 1);
    expect(metrics().measurementSystem).toBe(MeasurementSystem.Imperial);
    expect(metrics().dailyHydrationGoal).toBe(3000);
  });

  it("does not change the saved metrics just by opening the profile", async () => {
    const before = metrics();
    await render(<ProfileSettings />);

    expect(metrics()).toBe(before);
  });

  it("corrects a missing goal when opening the profile", async () => {
    store.dispatch(setUserMetrics({ dailyHydrationGoal: 0 }));
    await render(<ProfileSettings />);

    expect(metrics().dailyHydrationGoal).toBe(2300);
  });
});

describe("weight in the onboarding", () => {
  it.each([
    { system: MeasurementSystem.Metric, typed: "72", kg: 72 },
    { system: MeasurementSystem.Imperial, typed: "160", kg: 72.6 },
  ])("stores $typed ($system) as a number in kg", async (testCase) => {
    store.dispatch(
      setUserMetrics({ weight: null, measurementSystem: testCase.system })
    );
    const screen = await render(
      <AskWrapper
        question="?"
        inputType={FormInputType.Weight}
        nextRoute={StartupRouteName.Exercise}
      />
    );
    await typeWeight(screen, testCase.typed);
    await pressButton(screen);

    expect(typeof metrics().weight).toBe("number");
    expect(metrics().weight).toBeCloseTo(testCase.kg, 1);
    expect(mockNavigation.navigate).toHaveBeenCalledWith(
      StartupRouteName.Exercise
    );
  });
});
