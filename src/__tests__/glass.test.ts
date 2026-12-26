import { describe, expect, it } from "@jest/globals";

import { getFaceOffset, getGlassMood, getWater, splash } from "@/utils/glass";

const RIM_Y = 227;
const BOTTOM_Y = 830;
/** Highest and lowest point of the face, before it moves */
const FACE = { top: 656, bottom: 790 };

const levels = Array.from({ length: 101 }, (_, percent) => percent / 100);

describe("water in the glass", () => {
  it("rises with the level", () => {
    const heights = levels.map((level) => getWater(level).y);

    expect(heights).toEqual([...heights].sort((a, b) => b - a));
    expect(new Set(heights).size).toBe(levels.length);
  });

  it("stays between the bottom and the rim, also when it sloshes", () => {
    for (const level of [-1, -0.3, 0, 1, 1.3, 2]) {
      const { y } = getWater(level);

      expect(y).toBeGreaterThan(RIM_Y);
      expect(y).toBeLessThan(BOTTOM_Y);
    }
  });

  it("sloshes, but starts and ends at the right level", () => {
    const steps = levels.map(splash);

    expect(splash(0)).toBe(0);
    expect(splash(1)).toBe(1);
    expect(Math.max(...steps)).toBeGreaterThan(1);
  });
});

describe("face of the glass", () => {
  it("is never crossed by the surface of the water", () => {
    for (const level of levels) {
      const { y, ry } = getWater(level);
      const offset = getFaceOffset(level);
      const isUnderWater = FACE.top + offset > y + ry;
      const isAboveWater = FACE.bottom + offset < y - ry;

      expect([level, isUnderWater || isAboveWater]).toEqual([level, true]);
    }
  });

  it("stays inside of the glass", () => {
    for (const level of levels) {
      const offset = getFaceOffset(level);

      expect(FACE.top + offset).toBeGreaterThan(RIM_Y + 103);
      expect(FACE.bottom + offset).toBeLessThan(BOTTOM_Y + 69);
    }
  });

  it("shows how the user is", () => {
    expect(getGlassMood(0, false)).toBe("thirsty");
    expect(getGlassMood(19, false)).toBe("thirsty");
    expect(getGlassMood(20, false)).toBe("happy");
    expect(getGlassMood(100, false)).toBe("happy");
    expect(getGlassMood(0, true)).toBe("tipsy");
    expect(getGlassMood(100, true)).toBe("tipsy");
  });
});
