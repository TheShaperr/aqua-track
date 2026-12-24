import { describe, expect, it } from "@jest/globals";

import { createScaling, ms, ScaledSheet } from "@/utils/scaling";
import { ScreenSize } from "@/enums/maps/ScreenSize";

const scalingOf = (width: number, height: number) =>
  createScaling({ width, height });

describe("scaling", () => {
  it.each([
    ["iPhone SE", 375, 667, ScreenSize.SMALL, 62.14, 59.43],
    ["iPhone 13 mini", 375, 812, ScreenSize.MEDIUM, 62.14, 65.82],
    ["iPhone 18 Pro Max", 440, 956, ScreenSize.MEDIUM, 67.71, 72.18],
  ])(
    "keeps the sizes of the %s",
    (_, width, height, screenSize, scaled, scaledVertically) => {
      const scaling = scalingOf(width, height);

      expect(scaling.isTablet).toBe(false);
      expect(scaling.screenSize).toBe(screenSize);
      expect(scaling.ms(60)).toBeCloseTo(scaled, 1);
      expect(scaling.mvs(60)).toBeCloseTo(scaledVertically, 1);
      expect(scaling.scaleFont(20)).toBe(20);
    }
  );

  it("lets components and texts grow with the tablet", () => {
    const small = scalingOf(744, 1133);
    const large = scalingOf(1032, 1376);

    expect(small.screenSize).toBe(ScreenSize.LARGE);
    expect(large.screenSize).toBe(ScreenSize.LARGE);
    expect(large.ms(60)).toBeGreaterThan(small.ms(60));
    expect(small.scaleFont(20)).toBe(20);
    expect(large.scaleFont(20)).toBe(26);
  });

  it("does not depend on the orientation of a tablet", () => {
    const portrait = scalingOf(1032, 1376);
    const landscape = scalingOf(1376, 1032);

    expect(landscape.screenSize).toBe(portrait.screenSize);
    expect(landscape.ms(60)).toBe(portrait.ms(60));
    expect(landscape.scaleFont(20)).toBe(portrait.scaleFont(20));
  });

  it("has almost the same sizes on the folded and unfolded iPhone Duo", () => {
    const folded = scalingOf(466, 678);
    const unfolded = scalingOf(951, 669);

    expect(unfolded.screenSize).toBe(folded.screenSize);
    expect(unfolded.scaleFont(20)).toBe(folded.scaleFont(20));
    expect(Math.abs(unfolded.ms(60) - folded.ms(60))).toBeLessThan(2);
  });

  it("scales only the sizes marked in a style sheet", () => {
    const styles = ScaledSheet.create({
      box: { height: "60@ms", width: "90%", flex: 1, alignItems: "center" },
    });

    expect(styles.box).toEqual({
      height: ms(60),
      width: "90%",
      flex: 1,
      alignItems: "center",
    });
  });
});
