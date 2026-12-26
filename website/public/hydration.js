// Calculates like the app, for a person of 75 kg who has not told their gender
const GOAL_ML = 2500;
const WEIGHT_G = 75_000;
const DISTRIBUTION_RATIO = 0.615;
const ALCOHOL_DENSITY = 0.789;
const ELIMINATION_PER_HOUR = 0.015;

/** State after a drink. The glass can't be emptier than empty. */
export const drink = ({ hydration, bac }, { ml, factor, abv }) => {
  const alcohol = ml * abv * ALCOHOL_DENSITY;
  const added = (alcohol / (WEIGHT_G * DISTRIBUTION_RATIO)) * 100;
  return {
    hydration: Math.max(0, hydration + ml * factor),
    bac: bac + Number(added.toFixed(3)),
  };
};

/** Level of the glass from 0 to 1 */
export const levelOf = ({ hydration }) => Math.min(1, hydration / GOAL_ML);

/** Full minutes until the alcohol is gone */
export const minutesUntilSober = ({ bac }) =>
  Math.floor(Number(((bac / ELIMINATION_PER_HOUR) * 60).toFixed(6)));
