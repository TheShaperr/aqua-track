import {
  deleteObjects,
  queryQuantitySamples,
} from "@kingstinct/react-native-healthkit";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

import { ONE_THOUSAND } from "@/utils/constants";
import { WATER, LITER } from "@/utils/healthkit-api/water";

/**
 * Versions up to 1.6.8 saved the time of saving instead of the time of the
 * drink, which is slightly later.
 */
const DATE_TOLERANCE_MS = 2000;
const LITER_TOLERANCE = 0.0005;

const deleteWaterFromHealthKit = async (item: DrinkHistoryItem) => {
  const liters = item.quantity / ONE_THOUSAND;

  const distance = ({ startDate }: { startDate: Date }) =>
    Math.abs(startDate.getTime() - item.date);

  try {
    const samples = await queryQuantitySamples(WATER, {
      unit: LITER,
      limit: 0, // No limit
      filter: {
        date: {
          startDate: new Date(item.date - DATE_TOLERANCE_MS),
          endDate: new Date(item.date + DATE_TOLERANCE_MS),
        },
      },
    });

    const [closest] = samples
      .filter(({ quantity }) => Math.abs(quantity - liters) < LITER_TOLERANCE)
      .sort((a, b) => distance(a) - distance(b));

    if (closest) {
      await deleteObjects(WATER, { uuid: closest.uuid });
    }
  } catch (error) {
    console.error("Error deleting water data: ", error);
  }
};

export { deleteWaterFromHealthKit };
