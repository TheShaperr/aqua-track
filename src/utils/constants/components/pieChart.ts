import { ms } from "@/utils/scaling";

const pieMaxDiameter = ms(250);
const piePadAngle = 2.5;

/** In relation to the radius of the pie */
const pieInnerRadius = 0.62;
const pieCornerRadius = 0.08;

/** Narrower slices have no room for a label, they are only in the legend */
const pieLabelMinPercent = 8;

/** More drinks need a second column beside the pie */
const pieLegendMaxRows = 6;

/** The legend is beside the pie if the space is that much wider than high */
const pieLandscapeRatio = 1.5;

const pieLegendDotSize = ms(12);
const pieLegendGap = ms(8);

export {
  pieMaxDiameter,
  piePadAngle,
  pieInnerRadius,
  pieCornerRadius,
  pieLabelMinPercent,
  pieLegendMaxRows,
  pieLandscapeRatio,
  pieLegendDotSize,
  pieLegendGap,
};
