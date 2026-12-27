import { ms } from "@/utils/scaling";

/** In relation to the largest height the system allows */
const sheetHeight = 0.6;
/** Wide screens show the sheet as a smaller window in the middle */
const sheetHeightWide = 1;
const sheetWideMinWidth = 600;

/** Leaves room for the grabber of the system */
const sheetPaddingTop = ms(29);
const sheetPaddingBottom = ms(28);

export {
  sheetHeight,
  sheetHeightWide,
  sheetWideMinWidth,
  sheetPaddingTop,
  sheetPaddingBottom,
};
