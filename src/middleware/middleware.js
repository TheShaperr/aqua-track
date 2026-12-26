import { applyDrinkChanges } from "@/store/drinkHistory";

import { updateDrinkHistory, writeAsyncStorage } from "@/utils/storage";

const storeModalHandlers = (onConfirm, onCancel) => {
  window.modalHandlers = {
    onConfirm: onConfirm || (() => {}),
    onCancel: onCancel || (() => {}),
  };
};

const addDrink = (newDrink) =>
  updateDrinkHistory((history) => [...history, newDrink]);

const removeDrink = (drinkId) =>
  updateDrinkHistory((history) =>
    history.filter((drink) => drink.id !== drinkId)
  );

const middleware = (store) => (next) => async (action) => {
  // Always replace the handlers, so that a modal opened without any can never run
  // the ones of a previous modal. Must happen before the modal gets rendered.
  if (
    action.type === "modal/setModalContent" ||
    action.type === "modal/setModal"
  ) {
    const { onConfirm, onCancel } = action.payload.modalContent || action.payload;
    storeModalHandlers(onConfirm, onCancel);
  }

  const result = next(action); // Call the next dispatch method in the middleware chain.
  const newState = store.getState(); // Get the new state after the action is processed.

  const actionType = action.type;
  const actionPayload = action.payload;

  const userAuthAction = actionType.startsWith("userData/setUserAuth");
  const userMetricsAction = actionType.startsWith("userData/setUserMetrics");
  const drinkHistoryAction = actionType.startsWith("drinkHistory");

  // Update AsyncStorage based on specific actions or state changes.
  if (drinkHistoryAction) {
    const action = actionType.split("drinkHistory/")[1];

    switch (action) {
      case "addToHistory":
        addDrink(actionPayload);
        break;
      case "removeFromHistory":
        removeDrink(actionPayload);
        break;
      case "setHistory":
        await updateDrinkHistory(() => actionPayload);
        break;
      case "mergeHistory":
        await updateDrinkHistory((history) =>
          applyDrinkChanges(history, actionPayload)
        );
        break;
    }
  }

  if (userMetricsAction) {
    await writeAsyncStorage("userMetrics", newState.userData.userMetrics);
  }

  if (userAuthAction) {
    await writeAsyncStorage("userAuth", newState.userData.userAuth);
  }

  return result;
};

export { middleware };
