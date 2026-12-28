/**
 * Names and hydration factors of the drinks in the app (`drinkTypeList` and
 * `inputDrinkConfig`). A test of the app checks that both are the same.
 */
export const drinkTypes: Record<number, { name: string; hydroFactor: number }> = {
  1: { name: "Water", hydroFactor: 1 },
  2: { name: "Tea", hydroFactor: 0.9 },
  3: { name: "Soda", hydroFactor: 0.85 },
  4: { name: "Coffee", hydroFactor: 0.75 },
  5: { name: "Beer", hydroFactor: -0.4 },
  6: { name: "Wine", hydroFactor: -1 },
  7: { name: "Spirit", hydroFactor: -3 },
  8: { name: "Energy Drink", hydroFactor: 0.75 },
  9: { name: "Cocktail", hydroFactor: -1 },
  10: { name: "Juice", hydroFactor: 1 },
  11: { name: "Dairy", hydroFactor: 1 },
};
