import { type Point, type Range, RANGES, type Stats } from "./stats";

const RANGE_LABELS: Record<Range, string> = {
  "7d": "7D",
  "30d": "30D",
  "90d": "90D",
  all: "All",
};

/** Blue of the website, the others are checked for color blindness next to it */
const BLUE = "#1b66b5";
const ORANGE = "#e0702a";
const GREEN = "#1f9d7a";

export const escapeHtml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const numberFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const format = (value: number) => numberFormat.format(value);
const average = (value: number, count: number) =>
  count > 0 ? format(value / count) : "–";
const percent = (value: number, count: number) =>
  count > 0 ? `${Math.round((value / count) * 100)}%` : "–";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const formatDate = (day: string) => dateFormat.format(new Date(day));

/** Lowest round number that is not below the highest value */
export const getAxisMax = (max: number) => {
  if (max <= 2) return 2;
  const power = 10 ** Math.floor(Math.log10(max));
  const factor = [1, 2, 4, 6, 8, 10].find((value) => value * power >= max) ?? 10;
  return factor * power;
};

interface Series {
  name: string;
  color: string;
  values: number[];
}

interface ChartData {
  /** Names of the positions on the x axis, shown while hovering */
  titles: string[];
  /** Labels below the first, middle and last position */
  labels: string[];
  series: Series[];
}

const renderChart = (
  { titles, labels, series }: ChartData,
  renderMarks: (max: number) => string,
  getCenter: (index: number) => number
) => {
  const max = getAxisMax(Math.max(...series.flatMap(({ values }) => values)));
  const grid = [0, max / 2, max]
    .map(
      (value) =>
        `<span class="grid-line" style="bottom:${(value / max) * 100}%"><span>${format(value)}</span></span>`
    )
    .join("");

  // Works without a script: every position has an invisible column with its values
  const columns = titles
    .map((title, index) => {
      const rows = series
        .map(
          ({ name, color, values }) =>
            `<span><i style="background:${color}"></i><b>${format(values[index] ?? 0)}</b> ${escapeHtml(name)}</span>`
        )
        .join("");
      const isRight = index >= titles.length / 2;
      return `<div class="column${isRight ? " right" : ""}" style="left:${getCenter(index).toFixed(2)}%;width:${(100 / titles.length).toFixed(2)}%"><div class="tip"><span>${escapeHtml(title)}</span>${rows}</div></div>`;
    })
    .join("");

  const legend =
    series.length > 1
      ? `<div class="legend">${series
          .map(
            ({ name, color }) =>
              `<span><i style="background:${color}"></i>${escapeHtml(name)}</span>`
          )
          .join("")}</div>`
      : "";

  return `${legend}<div class="chart"><div class="plot">${grid}${renderMarks(max)}${columns}</div><div class="x-axis">${labels.map((label) => `<span>${escapeHtml(label)}</span>`).join("")}</div></div>`;
};

export const renderLines = (data: ChartData) => {
  const count = data.titles.length;
  const getX = (index: number) => (count > 1 ? (index / (count - 1)) * 100 : 50);

  return renderChart(
    data,
    (max) => {
      const paths = data.series
        .map(({ color, values }) => {
          const path = values
            .map(
              (value, i) =>
                `${i === 0 ? "M" : "L"}${getX(i).toFixed(2)},${(100 - (value / max) * 100).toFixed(2)}`
            )
            .join("");
          // Without a length, a single value is drawn as a dot
          return `<path d="${path}h0" stroke="${color}"/>`;
        })
        .join("");
      return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>`;
    },
    getX
  );
};

export const renderBars = (data: ChartData) => {
  const count = data.titles.length;
  const values = data.series[0]?.values ?? [];

  return renderChart(
    data,
    (max) =>
      `<div class="bars">${values.map((value) => `<i style="height:${((value / max) * 100).toFixed(2)}%"></i>`).join("")}</div>`,
    (index) => ((index + 0.5) / count) * 100
  );
};

const renderTypes = (types: Stats["types"]) => {
  if (types.length === 0) return `<p class="note">No drinks in this period.</p>`;

  const max = Math.max(...types.map(({ drinks }) => drinks));
  const total = types.reduce((all, { drinks }) => all + drinks, 0);
  return `<dl class="types">${types
    .map(
      ({ name, drinks }) =>
        `<dt>${escapeHtml(name)}</dt><dd><span class="track"><i style="width:${((drinks / max) * 100).toFixed(1)}%"></i></span><b>${format(drinks)}</b><span class="note">${percent(drinks, total)}</span></dd>`
    )
    .join("")}</dl>`;
};

const renderTile = (label: string, value: string, detail: string) =>
  `<div class="card tile"><h3>${escapeHtml(label)}</h3><p class="value">${escapeHtml(value)}</p><p class="note">${escapeHtml(detail)}</p></div>`;

const renderCard = (title: string, note: string, content: string, isWide = false) =>
  `<section class="card${isWide ? " wide" : ""}"><h2>${escapeHtml(title)}</h2><p class="note">${escapeHtml(note)}</p>${content}</section>`;

const renderTable = (points: Point[], step: number) => {
  const rows = [...points]
    .reverse()
    .map(
      (point) =>
        `<tr><th scope="row">${formatDate(point.day)}</th>${[point.drinks, point.active1, point.active7, point.active30, point.newAccounts].map((value) => `<td>${format(value)}</td>`).join("")}</tr>`
    )
    .join("");
  const heading = step > 1 ? `${step} days up to` : "Day";
  return `<details class="card"><summary>All values as a table</summary><div class="scroll"><table><thead><tr>${[heading, "Drinks", "Active on the day", "Active, 7 days", "Active, 30 days", "New accounts"].map((name) => `<th scope="col">${name}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div></details>`;
};

const STYLE = `
:root { --ink: #003061; --soft: #4a6b8c; --line: #dbe8f5; --blue: ${BLUE}; color-scheme: light; }
* { box-sizing: border-box; margin: 0; }
html { min-height: 100%; background: linear-gradient(#fff, #cce7ff) no-repeat #cce7ff; -webkit-text-size-adjust: 100%; }
body { max-width: 75rem; margin: 0 auto; padding: 2rem 1.25rem 4rem; color: var(--ink); font: 0.9375rem/1.45 ui-rounded, "SF Pro Rounded", system-ui, sans-serif; }
header { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; justify-content: space-between; }
h1 { font-size: 1.75rem; }
h2 { font-size: 1.0625rem; }
h3 { font-size: 0.875rem; font-weight: 600; }
.section { margin: 2rem 0 0.75rem; font-size: 1.25rem; }
.note { color: var(--soft); font-size: 0.8125rem; }
nav { display: flex; padding: 0.25rem; border-radius: 99px; background: #fff; }
nav a { padding: 0.4rem 0.9rem; border-radius: 99px; color: var(--blue); text-decoration: none; }
nav a[aria-current] { background: #8fc7ff; color: var(--ink); font-weight: 600; }
.tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.875rem; }
.cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.875rem; margin: 0.875rem 0; }
.card { min-width: 0; padding: 1.125rem; border-radius: 20px; background: #fff; box-shadow: 0 4px 14px rgb(60 145 230 / 0.12); }
.wide { grid-column: 1 / -1; }
.value { margin: 0.15rem 0; font-size: 1.875rem; font-weight: 700; line-height: 1.2; }
.legend { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; margin-top: 0.75rem; font-size: 0.8125rem; }
.legend i, .tip i { display: inline-block; width: 12px; height: 3px; margin-right: 6px; border-radius: 2px; vertical-align: middle; }
.chart { margin-top: 1.25rem; padding-left: 2.75rem; }
.plot { position: relative; height: 11rem; }
.plot svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.plot path { fill: none; stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.grid-line { position: absolute; left: 0; right: 0; border-top: 1px solid var(--line); }
.grid-line span { position: absolute; right: calc(100% + 0.5rem); transform: translateY(-50%); color: var(--soft); font-size: 0.75rem; }
.x-axis { display: flex; justify-content: space-between; margin-top: 0.4rem; color: var(--soft); font-size: 0.75rem; }
.bars { position: absolute; inset: 0; display: flex; align-items: flex-end; }
.bars i { flex: 1; max-width: 24px; margin: 0 auto; border: solid transparent; border-width: 0 1px; border-radius: 4px 4px 0 0; background: var(--blue) padding-box; }
.column { position: absolute; top: 0; bottom: 0; transform: translateX(-50%); }
.column::before { position: absolute; top: 0; bottom: 0; left: 50%; border-left: 1px solid var(--soft); content: ""; opacity: 0; }
.tip { position: absolute; top: 0; left: calc(50% + 10px); z-index: 1; display: none; padding: 0.5rem 0.7rem; border-radius: 10px; background: #fff; box-shadow: 0 4px 18px rgb(0 48 97 / 0.25); font-size: 0.8125rem; white-space: nowrap; pointer-events: none; }
.tip > span { display: block; }
.right .tip { right: calc(50% + 10px); left: auto; }
.column:hover::before { opacity: 0.5; }
.column:hover .tip { display: block; }
.types { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0.5rem 1rem; align-items: center; margin-top: 1rem; }
.types dd { display: grid; grid-template-columns: minmax(0, 1fr) auto 2.5rem; gap: 0.75rem; align-items: center; }
.types .note { text-align: right; }
.track i { display: block; height: 10px; border-radius: 0 4px 4px 0; background: var(--blue); }
summary { cursor: pointer; font-weight: 600; }
.scroll { overflow-x: auto; }
table { width: 100%; margin-top: 0.75rem; border-collapse: collapse; font-size: 0.8125rem; font-variant-numeric: tabular-nums; }
th, td { padding: 0.35rem 0.5rem; border-bottom: 1px solid var(--line); text-align: right; white-space: nowrap; }
th:first-child { text-align: left; }
@media (max-width: 50rem) {
  .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cards { grid-template-columns: minmax(0, 1fr); }
}`;

export const renderPage = (stats: Stats, range: Range): string => {
  const { accounts, drinks, period, points, step, types, hours } = stats;
  const first = points[0]?.day ?? "";
  const middle = points[Math.floor((points.length - 1) / 2)]?.day ?? "";
  const last = points[points.length - 1]?.day ?? "";

  const days = {
    titles: points.map(({ day }) =>
      step > 1 ? `${step} days up to ${formatDate(day)}` : formatDate(day)
    ),
    labels: [...new Set([first, middle, last])].map(formatDate),
  };
  const perStep = step > 1 ? `Sum of ${step} days each` : "Per day";
  const periodName =
    range === "all" ? "since the first drink" : `last ${period.days} days`;

  const tiles = [
    renderTile("Accounts", format(accounts.total), `${format(accounts.new7)} new in 7 days`),
    renderTile(
      "Active, 7 days",
      format(accounts.active7),
      `${format(accounts.active1)} today · ${format(accounts.active30)} in 30 days`
    ),
    renderTile(
      "Inactive",
      format(accounts.total - accounts.active30),
      "No drink in the last 30 days"
    ),
    renderTile(
      "Only opened, 7 days",
      format(accounts.onlyOpened7),
      "Opened the app, logged nothing"
    ),
    renderTile(
      "Drinks",
      format(drinks.total),
      `${format(drinks.removed)} more were removed`
    ),
    renderTile(
      "Accounts without drinks",
      format(accounts.withoutDrinks),
      "Never logged one"
    ),
    renderTile(
      "Back after 7 days",
      percent(accounts.returned7, accounts.started7),
      `${format(accounts.returned7)} of ${format(accounts.started7)} accounts`
    ),
    renderTile(
      "Back after 30 days",
      percent(accounts.returned30, accounts.started30),
      `${format(accounts.returned30)} of ${format(accounts.started30)} accounts`
    ),
  ].join("");

  const periodTiles = [
    renderTile("Drinks logged", format(period.drinks), periodName),
    renderTile(
      "Drinks per day",
      average(period.drinks, period.days),
      "All users together"
    ),
    renderTile(
      "Per user and day",
      average(period.drinks, period.userDays),
      period.userDays > 0
        ? `drinks · ${format(Math.round(period.quantity / period.userDays))} ml, days with a drink`
        : "drinks, days with a drink"
    ),
    renderTile(
      "Daily goal reached",
      percent(period.goalsReached, period.userDaysWithGoal),
      `${format(period.goalsReached)} of ${format(period.userDaysWithGoal)} days, with today's goals`
    ),
  ].join("");

  const nav = RANGES.map(
    (name) =>
      `<a href="?range=${name}"${name === range ? ' aria-current="true"' : ""}>${RANGE_LABELS[name]}</a>`
  ).join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Drinky admin</title>
<style>${STYLE}</style>
</head>
<body>
<header><div><h1>Drinky admin</h1><p class="note">Only accounts that have synced with version 1.8 or later. Without an account, nothing reaches the server. Days in Vienna time.</p></div></header>
<main>
<h2 class="section">Now</h2>
<div class="tiles">${tiles}</div>
<header><h2 class="section">Period</h2><nav aria-label="Period">${nav}</nav></header>
<div class="tiles">${periodTiles}</div>
<div class="cards">
${renderCard("Drinks", perStep, renderBars({ ...days, series: [{ name: "drinks", color: BLUE, values: points.map((point) => point.drinks) }] }), true)}
${renderCard(
  "Active users",
  "Logged a drink within 1, 7 and 30 days",
  renderLines({
    ...days,
    titles: points.map(({ day }) => formatDate(day)),
    series: [
      { name: "30 days", color: BLUE, values: points.map((point) => point.active30) },
      { name: "7 days", color: ORANGE, values: points.map((point) => point.active7) },
      { name: "1 day", color: GREEN, values: points.map((point) => point.active1) },
    ],
  })
)}
${renderCard("New accounts", `${perStep}, by first sync: includes accounts that moved from an older version`, renderBars({ ...days, series: [{ name: "new accounts", color: BLUE, values: points.map((point) => point.newAccounts) }] }))}
${renderCard("Types of drinks", "Number of drinks", renderTypes(types))}
${renderCard("Time of day", "Drinks per hour, Vienna time", renderBars({ titles: hours.map((_, hour) => `${hour}:00–${hour + 1}:00`), labels: ["0:00", "12:00", "24:00"], series: [{ name: "drinks", color: BLUE, values: hours }] }))}
</div>
${renderTable(points, step)}
</main>
</body>
</html>`;
};
