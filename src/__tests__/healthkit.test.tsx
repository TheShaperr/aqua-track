import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
  deleteObjects,
  isHealthDataAvailable,
  requestAuthorization,
} from "@kingstinct/react-native-healthkit";

import { renderHook } from "@/__tests__/helpers/renderHook";

import store from "@/store";
import { setHistory } from "@/store/drinkHistory";
import { useDrinkManager } from "@/hooks/useDrinkManager";
import { drinkTypeList } from "@/utils/maps";
import { requestHealthKitPermission } from "@/utils/healthkit-api";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

interface Sample {
  uuid: string;
  quantity: number;
  startDate: Date;
}

interface QueryOptions {
  filter: { date: { startDate: Date; endDate: Date } };
}

let mockSamples: Sample[] = [];
let mockError: Error | null = null;

const mockAnswer = <T,>(answer: () => T) =>
  mockError ? Promise.reject(mockError) : Promise.resolve(answer());

/** Behaves like the health database of the phone */
jest.mock("@kingstinct/react-native-healthkit", () => ({
  isHealthDataAvailable: jest.fn(() => true),
  requestAuthorization: jest.fn(() => mockAnswer(() => true)),
  saveQuantitySample: jest.fn(
    (_type: string, unit: string, quantity: number, startDate: Date) =>
      mockAnswer(() => {
        if (unit !== "L") throw new Error(`Unexpected unit ${unit}`);
        mockSamples.push({ uuid: `${mockSamples.length}`, quantity, startDate });
      })
  ),
  queryQuantitySamples: jest.fn((_type: string, { filter }: QueryOptions) =>
    mockAnswer(() =>
      mockSamples.filter(
        ({ startDate }) =>
          startDate >= filter.date.startDate && startDate < filter.date.endDate
      )
    )
  ),
  deleteObjects: jest.fn((_type: string, { uuid }: { uuid: string }) =>
    mockAnswer(() => {
      mockSamples = mockSamples.filter((sample) => sample.uuid !== uuid);
      return 1;
    })
  ),
}));
jest.mock("firebase/auth", () => ({}));
jest.mock("@/utils/database", () => ({}));

const NOON = new Date(2026, 5, 10, 12).getTime();
const water = drinkTypeList.find(({ typeID }) => typeID === 1)!;
const tea = drinkTypeList.find(({ label }) => label === "drinks.tea")!;

const sample = (uuid: string, liters: number, offset: number): Sample => ({
  uuid,
  quantity: liters,
  startDate: new Date(NOON + offset),
});

const drink = (quantity: number, typeID = water.typeID): DrinkHistoryItem => ({
  id: "drink",
  date: NOON,
  quantity,
  typeID,
});

/** Removing a drink waits for the button animation */
const settle = () => new Promise((resolve) => setTimeout(resolve, 200));

const remove = async (item: DrinkHistoryItem) => {
  store.dispatch(setHistory([item]));
  const [, removeDrink] = (await renderHook(useDrinkManager)).current;
  removeDrink(item);
  await settle();
};

const add = async (drinkType: typeof water, quantity: number) => {
  const [addDrink] = (await renderHook(useDrinkManager)).current;
  addDrink(drinkType, quantity);
  await settle();
};

const savedDrink = () => store.getState().drinkHistory[0]!;

const remainingSamples = () => mockSamples.map(({ uuid }) => uuid);

describe("HealthKit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, "error").mockImplementation(() => {});
    store.dispatch(setHistory([]));
    mockSamples = [];
    mockError = null;
  });

  it("saves water in liters at the time of the drink", async () => {
    await add(water, 250);

    expect(mockSamples).toEqual([
      { uuid: "0", quantity: 0.25, startDate: new Date(savedDrink().date) },
    ]);
  });

  it("does not save other drinks", async () => {
    await add(tea, 250);

    expect(store.getState().drinkHistory).toHaveLength(1);
    expect(mockSamples).toEqual([]);
  });

  it("keeps the drink if HealthKit refuses to save it", async () => {
    mockError = new Error("Not authorized");
    await add(water, 250);

    expect(store.getState().drinkHistory).toHaveLength(1);
  });

  it("deletes the water it has saved", async () => {
    await add(water, 250);
    await remove(savedDrink());

    expect(mockSamples).toEqual([]);
  });

  it("deletes only the sample that belongs to the drink", async () => {
    mockSamples = [
      sample("other amount", 0.3, 0),
      sample("later", 0.25, 900),
      sample("saved by 1.6.8", 0.25, 40),
      sample("another day", 0.25, -24 * 60 * 60 * 1000),
    ];
    await remove(drink(250));

    expect(remainingSamples()).toEqual([
      "other amount",
      "later",
      "another day",
    ]);
  });

  it("deletes nothing if there is no matching sample", async () => {
    mockSamples = [sample("other amount", 0.3, 0)];
    await remove(drink(250));

    expect(deleteObjects).not.toHaveBeenCalled();
    expect(store.getState().drinkHistory).toEqual([]);
  });

  it("leaves water alone when another drink is removed", async () => {
    mockSamples = [sample("water", 0.25, 0)];
    await remove(drink(250, tea.typeID));

    expect(remainingSamples()).toEqual(["water"]);
  });

  it("removes the drink even if HealthKit fails", async () => {
    mockSamples = [sample("water", 0.25, 0)];
    mockError = new Error("Database inaccessible");
    await remove(drink(250));

    expect(store.getState().drinkHistory).toEqual([]);
    expect(remainingSamples()).toEqual(["water"]);
  });

  it("asks for no permission on devices without health data", async () => {
    jest.mocked(isHealthDataAvailable).mockReturnValueOnce(false);
    await requestHealthKitPermission();

    expect(requestAuthorization).not.toHaveBeenCalled();
  });
});
