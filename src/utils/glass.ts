/** Sizes of the glass in units of its drawing, which is the one of the app icon */
const GLASS_VIEW = { x: 102, y: 100, width: 820, height: 830 };

const CENTER_X = 512;
const TOP_Y = 227;
const BOTTOM_Y = 830;
const TOP_RADIUS = 270;
const BOTTOM_RADIUS = 180;
/** The glass is seen a little from above, which makes ellipses of its circles */
const FLATNESS = 0.385;

const FULL_Y = 320;
const EMPTY_Y = 800;

/** Highest and lowest point of the face */
const FACE_TOP = 656;
const FACE_BOTTOM = 790;
const FACE_GAP = 36;
/** Further down, the face would leave the glass */
const FACE_MAX_DOWN = 60;

/** Keeps the water inside of the glass when it sloshes */
const MIN_LEVEL = -0.02;
const MAX_LEVEL = 1.1;

/** Below this percentage, the glass doesn't smile anymore */
const THIRSTY_PERCENT = 20;

type GlassMood = "happy" | "thirsty" | "tipsy";

/**
 * @param level - from 0 (empty) to 1 (full)
 * @returns the shape of the water and its surface
 */
const getWater = (level: number) => {
  "worklet";
  const shownLevel = Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, level));
  const y = EMPTY_Y + (FULL_Y - EMPTY_Y) * shownLevel;
  const rx =
    TOP_RADIUS -
    ((TOP_RADIUS - BOTTOM_RADIUS) * (y - TOP_Y)) / (BOTTOM_Y - TOP_Y);

  return {
    y,
    rx,
    ry: rx * FLATNESS,
    path: `M${CENTER_X - rx} ${y}L332 ${BOTTOM_Y}a180 69 0 0 0 360 0L${
      CENTER_X + rx
    } ${y}z`,
  };
};

/**
 * The surface must not cross the face: it is either under water or looks out.
 *
 * @returns how far the face moves down, negative if it moves up
 */
const getFaceOffset = (level: number) => {
  const { y, ry } = getWater(level);
  const down = Math.max(0, y + ry + FACE_GAP - FACE_TOP);

  return down <= FACE_MAX_DOWN ? down : y - ry - FACE_GAP - FACE_BOTTOM;
};

const getGlassMood = (percent: number, isTipsy: boolean): GlassMood => {
  if (isTipsy) return "tipsy";
  return percent < THIRSTY_PERCENT ? "thirsty" : "happy";
};

/** Easing which overshoots a little, like real water */
const splash = (time: number) => {
  "worklet";
  return 1 - Math.cos(time * 9) * (1 - time) ** 3;
};

export { GLASS_VIEW, getWater, getFaceOffset, getGlassMood, splash };
export type { GlassMood };
