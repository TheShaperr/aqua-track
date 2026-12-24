import { afterEach, describe, expect, it, jest } from "@jest/globals";

import { renderHook } from "@/__tests__/helpers/renderHook";

import store from "@/store";
import { setHistory } from "@/store/drinkHistory";
import { useTodaysDrinks } from "@/hooks/useTodaysDrinks";

const drinksOfDay = async (now: Date, drinks: Record<string, Date>) => {
  jest.useFakeTimers({ now, doNotFake: ["setImmediate", "queueMicrotask"] });
  store.dispatch(
    setHistory(
      Object.entries(drinks).map(([id, date]) => ({
        id,
        date: date.getTime(),
        quantity: 250,
        typeID: 1,
      }))
    )
  );
  const hook = await renderHook(useTodaysDrinks);
  return hook.current.map(({ id }) => id);
};

/** The tests run in the time zone Europe/Vienna, see package.json */
describe("today's drinks", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("starts and ends at midnight", async () => {
    expect(
      await drinksOfDay(new Date(2026, 5, 10, 12), {
        yesterday: new Date(2026, 5, 9, 23, 59),
        first: new Date(2026, 5, 10, 0, 0),
        last: new Date(2026, 5, 10, 23, 59),
        tomorrow: new Date(2026, 5, 11, 0, 0),
      })
    ).toEqual(["first", "last"]);
  });

  it("includes the last hour of the 25 hour day", async () => {
    expect(
      await drinksOfDay(new Date(2026, 9, 25, 23, 45), {
        late: new Date(2026, 9, 25, 23, 30),
        tomorrow: new Date(2026, 9, 26, 0, 30),
      })
    ).toEqual(["late"]);
  });

  it("excludes the next day on the 23 hour day", async () => {
    expect(
      await drinksOfDay(new Date(2026, 2, 29, 12), {
        late: new Date(2026, 2, 29, 23, 30),
        tomorrow: new Date(2026, 2, 30, 0, 30),
      })
    ).toEqual(["late"]);
  });
});
