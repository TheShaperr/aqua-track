import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";

import { MeasurementSystem } from "@/enums/settings/MeasurementSystem";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

import { type UserDataState } from "@/types/store/UserDataState";

import { AVOIRDUPOIS_POUND_FACTOR, FLUID_OUNCE_FACTOR } from "@/utils/constants";
import { formatNumber } from "@/utils/helpers";

/**
 * Custom hook to convert and format volumes and weights for the display.
 *
 * @param unsavedMeasurementSystem - use this measurement system instead of the
 * saved one, e.g. while the user is still editing the profile
 */
function useDisplayUnits(unsavedMeasurementSystem?: MeasurementSystem | null) {
  const { t } = useTranslation();

  const savedMeasurementSystem = useSelector(
    (state: UserDataState) => state.userData.userMetrics.measurementSystem
  );
  const measurementSystem = unsavedMeasurementSystem ?? savedMeasurementSystem;

  const displayVolume = (volume: number) => {
    if (measurementSystem === MeasurementSystem.Imperial) {
      return volume / FLUID_OUNCE_FACTOR;
    } else {
      return volume;
    }
  };

  const displayRoundedVolume = (volume: number) => {
    return formatNumber(displayVolume(volume));
  };

  const displayVolumeUnit = (): string => {
    return measurementSystem === MeasurementSystem.Imperial
      ? "unit.oz"
      : "unit.ml";
  };

  const displayVolumeWithUnit = (volume: number): string => {
    return `${displayRoundedVolume(volume)} ${t(displayVolumeUnit())}`;
  };

  /** Sum of the rounded volumes, so that it fits to the single drinks */
  const displayTotalVolume = (drinks: DrinkHistoryItem[]) => {
    return drinks.reduce(
      (acc, { quantity }) => acc + displayRoundedVolume(quantity),
      0
    );
  };

  const displayWeight = (weight: number) => {
    if (measurementSystem === MeasurementSystem.Imperial) {
      return weight / AVOIRDUPOIS_POUND_FACTOR;
    } else {
      return weight;
    }
  };

  const displayRoundedWeight = (weight: number) => {
    return formatNumber(displayWeight(weight));
  };

  const displayWeightUnit = (): string => {
    return measurementSystem === MeasurementSystem.Imperial
      ? "unit.lbs"
      : "unit.kg";
  };

  const displayWeightWithUnit = (weight: number): string => {
    return `${displayRoundedWeight(weight)} ${t(displayWeightUnit())}`;
  };

  return {
    displayVolume,
    displayRoundedVolume,
    displayVolumeUnit,
    displayVolumeWithUnit,
    displayTotalVolume,
    displayWeight,
    displayRoundedWeight,
    displayWeightUnit,
    displayWeightWithUnit,
  };
}

export { useDisplayUnits };
