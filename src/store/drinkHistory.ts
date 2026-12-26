import { PayloadAction, createSlice } from "@reduxjs/toolkit";

import { DrinkHistoryItem } from "@/models/DrinkHistoryItem";

import { type UID } from "@/types/UID";

const initialState: DrinkHistoryItem[] = [];

type DrinkChanges = { drinks: DrinkHistoryItem[]; removed: UID[] };

/** Adds and removes drinks that were changed on other devices */
const applyDrinkChanges = (
  history: DrinkHistoryItem[],
  { drinks, removed }: DrinkChanges
) => {
  const knownIds = new Set(history.map(({ id }) => id));
  const removedIds = new Set(removed);
  const newDrinks = drinks.filter(({ id }) => !knownIds.has(id));
  if (newDrinks.length === 0 && !history.some(({ id }) => removedIds.has(id)))
    return history;

  return [...history, ...newDrinks]
    .filter(({ id }) => !removedIds.has(id))
    .sort((a, b) => a.date - b.date);
};

const drinkHistorySlice = createSlice({
  name: "drinkHistory",
  initialState,
  reducers: {
    setHistory: (_, action: PayloadAction<DrinkHistoryItem[]>) => {
      return action.payload;
    },
    addToHistory: (state, action: PayloadAction<DrinkHistoryItem>) => {
      state.push(action.payload);
    },
    mergeHistory: (state, action: PayloadAction<DrinkChanges>) => {
      return applyDrinkChanges(state, action.payload);
    },
    removeFromHistory: (state, action: PayloadAction<UID>) => {
      return state.filter((item) => item.id !== action.payload);
    },
  },
});

export const { addToHistory, setHistory, mergeHistory, removeFromHistory } =
  drinkHistorySlice.actions;

export { applyDrinkChanges };

export default drinkHistorySlice.reducer;
