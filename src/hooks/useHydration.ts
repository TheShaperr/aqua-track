import { useSelector } from "react-redux";

import { type DrinkHistoryState } from "@/types/DrinkHistoryState";
import { type UserDataState } from "@/types/store/UserDataState";

import {
  calculateCurrentBAC,
  displayPositivePercent,
  hoursUntilSoberInteger,
  minsUntilSoberInteger,
  totalHydratingDrinkQuantity,
} from "@/utils/helpers";

import { useTodaysDrinks } from "./useTodaysDrinks";

/**
 * Custom hook to calculate how much of the daily goal is reached and
 * how long it takes until the user is sober.
 */
function useHydration() {
  const drinkHistory = useSelector(
    (state: DrinkHistoryState) => state.drinkHistory
  );
  const todaysDrinks = useTodaysDrinks();
  const { gender, weight, dailyHydrationGoal } = useSelector(
    (state: UserDataState) => state.userData.userMetrics
  );

  /**
   * Calculate BAC down to 10 decimals to get
   * as accurately as possible to be able to
   * update minutes left until sober more frequently
   */
  const currentBAC = calculateCurrentBAC(drinkHistory, gender, weight, 10);
  const hrsUntilSober = hoursUntilSoberInteger(currentBAC);
  const minsUntilSober = minsUntilSoberInteger(currentBAC);

  return {
    hydrationLevelInPercent: Math.min(
      displayPositivePercent(
        totalHydratingDrinkQuantity(todaysDrinks),
        dailyHydrationGoal
      ),
      100
    ),
    hrsUntilSober,
    minsUntilSober,
    isTipsy: hrsUntilSober > 0 || minsUntilSober > 0,
  };
}

export { useHydration };
