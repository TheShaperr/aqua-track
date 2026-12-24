import { color } from "@/utils/constants";
import { drinkTypeList } from "@/utils/maps";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

interface DrinkShare {
  typeID: number;
  /** Translation key of the drink */
  label: string;
  color: string;
  percent: number;
}

/**
 * Calculates how much of the total quantity each type of drink makes up.
 *
 * @returns the shares, the largest one first
 */
const getDrinkShares = (drinkHistory: DrinkHistoryItem[]): DrinkShare[] => {
  const quantities = new Map<number, number>();
  let total = 0;

  drinkHistory.forEach(({ typeID, quantity }) => {
    quantities.set(typeID, (quantities.get(typeID) ?? 0) + quantity);
    total += quantity;
  });

  return [...quantities]
    .filter(([, quantity]) => quantity > 0)
    .sort(([, a], [, b]) => b - a)
    .map(([typeID, quantity]) => {
      const drinkType = drinkTypeList.find((item) => item.typeID === typeID);

      return {
        typeID,
        label: drinkType?.label ?? "",
        color: drinkType?.color ?? color.BLACK,
        percent: (quantity / total) * 100,
      };
    });
};

export { getDrinkShares };
