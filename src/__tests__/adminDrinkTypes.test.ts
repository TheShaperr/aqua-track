import { expect, it } from "@jest/globals";

import { inputDrinkConfig } from "@/utils/constants";
import { drinkTypeList } from "@/utils/maps";

import en from "../i18n/locales/en.json";
import { drinkTypes } from "../../server/src/dashboard/drinkTypes";

it("the admin page knows the same drinks as the app", () => {
  const names: Record<string, string> = en.drinks;

  expect(drinkTypes).toEqual(
    Object.fromEntries(
      drinkTypeList.map(({ typeID, label, drinkType }) => [
        typeID,
        {
          name: names[label.replace("drinks.", "")],
          hydroFactor: inputDrinkConfig.find((config) => config.drinkType === drinkType)
            ?.hydroFactor,
        },
      ])
    )
  );
});
