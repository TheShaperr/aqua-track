import { saveQuantitySample } from "@kingstinct/react-native-healthkit";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

import { ONE_THOUSAND } from "@/utils/constants";
import { WATER, LITER } from "@/utils/healthkit-api/water";

const addWaterToHealthKit = async (drinkItem: DrinkHistoryItem) => {
  const date = new Date(drinkItem.date);

  try {
    await saveQuantitySample(
      WATER,
      LITER,
      drinkItem.quantity / ONE_THOUSAND,
      date,
      date
    );
  } catch (error) {
    // E.g. the user did not allow writing, the drink is saved in the app anyway
    console.error("Error saving water data: ", error);
  }
};

export { addWaterToHealthKit };
