// Try-out glass of the home page
import { drink, levelOf, minutesUntilSober } from "/hydration.js";

const TOP = 227;
const BOTTOM = 830;
const FULL_Y = 320;
const EMPTY_Y = 800;
// Highest and lowest point of the face
const FACE_TOP = 656;
const FACE_BOTTOM = 790;
const GAP = 36;

const demo = document.querySelector(".demo");
const water = demo.querySelector(".water");
const surface = demo.querySelector(".surface");
const face = demo.querySelector(".face");
const pill = demo.querySelector(".pill");
const percentText = demo.querySelector(".percent");
const sober = demo.querySelector(".sober");
const soberTime = demo.querySelector(".sober-time");
const reset = demo.querySelector(".reset");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const start = { hydration: Number(demo.dataset.start), bac: 0 };
let state = start;
let shown = levelOf(start);
let animation;

const drawWater = (level) => {
  const y = EMPTY_Y + (FULL_Y - EMPTY_Y) * level;
  const rx = 270 - (90 * (y - TOP)) / (BOTTOM - TOP);
  const ry = rx * 0.385;
  water.setAttribute(
    "d",
    `M${512 - rx} ${y}L332 ${BOTTOM}a180 69 0 0 0 360 0L${512 + rx} ${y}z`
  );
  surface.setAttribute("cy", y);
  surface.setAttribute("rx", rx);
  surface.setAttribute("ry", ry);
  shown = level;
};

/** The surface must not cross the face: it is either under water or looks out */
const moveFace = (level) => {
  const y = EMPTY_Y + (FULL_Y - EMPTY_Y) * level;
  const ry = (270 - (90 * (y - TOP)) / (BOTTOM - TOP)) * 0.385;
  const down = Math.max(0, y + ry + GAP - FACE_TOP);
  const offset = down <= 60 ? down : y - ry - GAP - FACE_BOTTOM;
  face.style.transform = `translateY(${offset}px)`;
};

const moveWater = (level) => {
  cancelAnimationFrame(animation);
  if (calm.matches) return drawWater(level);

  const from = shown;
  const startTime = performance.now();
  const step = (now) => {
    const time = Math.min(1, Math.max(0, (now - startTime) / 900));
    // Overshoots a little, like real water
    const progress = 1 - Math.cos(time * 9) * (1 - time) ** 3;
    drawWater(from + (level - from) * progress);
    if (time < 1) animation = requestAnimationFrame(step);
  };
  animation = requestAnimationFrame(step);
};

const show = () => {
  const level = levelOf(state);
  const percent = Math.round(level * 100);
  const minutes = minutesUntilSober(state);

  percentText.textContent = `${percent}%`;
  pill.classList.toggle("done", percent === 100);
  sober.hidden = minutes === 0;
  soberTime.textContent = demo.dataset.time
    .replace("{h}", Math.floor(minutes / 60))
    .replace("{m}", minutes % 60);
  demo.dataset.mood =
    state.bac > 0 ? "tipsy" : percent < 20 ? "thirsty" : "happy";
  reset.hidden = state === start;
  moveFace(level);
  moveWater(level);
};

for (const button of demo.querySelectorAll("[data-ml]")) {
  button.addEventListener("click", () => {
    state = drink(state, button.dataset);
    show();
  });
}
reset.addEventListener("click", () => {
  state = start;
  show();
  demo.querySelector("[data-ml]").focus({ preventScroll: true });
});

demo.classList.add("ready");
show();
