export const origin = "https://drinky.party";
export const appStoreId = "6478781926";
export const appStoreUrl = `https://apps.apple.com/app/id${appStoreId}`;
export const email = "support@drinky.party";
export const provider = "Andor Nemeth";
/** Date of the last change of the privacy policy and the terms */
export const legalDate = "2026-12-28";
/** Years in the footer, separate from the date of the legal texts */
export const copyrightYears = "2024–2027";

/** Share of a drink that counts towards the daily goal, same numbers as in the app */
export const drinks = [
  { id: "water", image: "water-bottle", factor: 1 },
  { id: "juice", image: "juice", factor: 1 },
  { id: "dairy", image: "milk", factor: 1 },
  { id: "tea", image: "tea", factor: 0.9 },
  { id: "soda", image: "soda", factor: 0.85 },
  { id: "coffee", image: "coffee", factor: 0.75 },
  { id: "energyDrink", image: "energy-drink", factor: 0.75 },
  { id: "beer", image: "beer", factor: -0.4 },
  { id: "cocktail", image: "cocktail", factor: -1 },
  { id: "wine", image: "wine", factor: -1 },
  { id: "spirit", image: "spirit", factor: -3 },
];

/** Drinks to try out on the home page */
export const samples = [
  { id: "water", ml: 500, abv: 0 },
  { id: "coffee", ml: 250, abv: 0 },
  { id: "beer", ml: 500, abv: 0.05 },
];
