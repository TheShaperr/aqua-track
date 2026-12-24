import { Dimensions, StyleSheet } from "react-native";

import { ScreenSize } from "@/enums/maps/ScreenSize";

/** The sizes in the styles are meant for a screen of this size */
const BASE_WIDTH = 350;
const BASE_HEIGHT = 680;

const TABLET_MIN_WIDTH = 700;

/**
 * The unfolded iPhone Duo is almost as wide as a small tablet. It keeps the
 * sizes of a phone, because it can be folded while the app is running.
 */
const PHONE_MAX_WIDTH = 480;

/** The font sizes for ScreenSize.LARGE are meant for a tablet of this width */
const TABLET_FONT_BASE_WIDTH = 800;

/** Grows half as fast as the screen */
const moderate = (size: number, ratio: number) =>
  size + (size * ratio - size) * 0.5;

/**
 * Calculates how much components and texts grow with the window.
 */
const createScaling = ({ width, height }: { width: number; height: number }) => {
  const shortSide = Math.min(width, height);
  const longSide = Math.max(width, height);

  const isTablet = shortSide >= TABLET_MIN_WIDTH;
  const scaledWidth = isTablet
    ? shortSide
    : Math.min(shortSide, PHONE_MAX_WIDTH);

  let screenSize = ScreenSize.MEDIUM;
  if (isTablet) {
    screenSize = ScreenSize.LARGE;
  } else if (shortSide < 400 && longSide < 700) {
    screenSize = ScreenSize.SMALL;
  }

  const fontFactor = isTablet
    ? Math.max(1, shortSide / TABLET_FONT_BASE_WIDTH)
    : 1;

  return {
    isTablet,
    screenSize,
    /** Scales a size with the width of the screen */
    ms: (size: number) => moderate(size, scaledWidth / BASE_WIDTH),
    /** Scales a size with the height of the screen */
    mvs: (size: number) => moderate(size, longSide / BASE_HEIGHT),
    scaleFont: (size: number) => Math.round(size * fontFactor),
  };
};

const { isTablet, screenSize, ms, mvs, scaleFont } = createScaling(
  Dimensions.get("window")
);

type ScaledSize = `${number}@ms`;

type ScaledStyles<T> = {
  [Name in keyof T]: {
    [Property in keyof T[Name]]: T[Name][Property] extends ScaledSize
      ? number
      : T[Name][Property];
  };
};

const scaleValue = (value: unknown) =>
  typeof value === "string" && value.endsWith("@ms")
    ? ms(parseFloat(value))
    : value;

/** A StyleSheet which also takes sizes like "10@ms", see ms */
const ScaledSheet = {
  create: <const T extends Record<string, object>>(styles: T) =>
    StyleSheet.create(
      Object.fromEntries(
        Object.entries(styles).map(([name, style]) => [
          name,
          Object.fromEntries(
            Object.entries(style).map(([property, value]) => [
              property,
              scaleValue(value),
            ])
          ),
        ])
      )
    ) as ScaledStyles<T>,
};

export { createScaling, isTablet, screenSize, ms, mvs, scaleFont, ScaledSheet };
