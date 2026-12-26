import { ms } from "@/utils/scaling";

const bottomSheetRadius = ms(28);

/** In relation to the height of the window */
const bottomSheetHeight = 0.6;
const bottomSheetHeightLandscape = 0.85;

/** Duration in milliseconds */
const bottomSheetDuration = 250;

/** Closes when it is dragged this far, or faster than this speed */
const bottomSheetCloseDistance = ms(80);
const bottomSheetCloseVelocity = 0.5;

export {
  bottomSheetRadius,
  bottomSheetHeight,
  bottomSheetHeightLandscape,
  bottomSheetDuration,
  bottomSheetCloseDistance,
  bottomSheetCloseVelocity,
};
