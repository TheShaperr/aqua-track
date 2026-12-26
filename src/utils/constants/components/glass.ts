import { ms } from "@/utils/scaling";

const glassMaxHeight = ms(420);

/** Durations in milliseconds */
const glassWaterDuration = 900;
const glassFaceDuration = 250;

/** The water waits until the screen before has slid away */
const glassDelay = 300;

export { glassMaxHeight, glassWaterDuration, glassFaceDuration, glassDelay };
