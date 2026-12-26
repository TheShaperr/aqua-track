import { useCallback, useEffect } from "react";
import { AppState } from "react-native";
import { useSelector, useStore } from "react-redux";

import { mergeHistory } from "@/store/drinkHistory";
import { setUserMetrics } from "@/store/userData";

import { type DrinkHistoryState } from "@/types/DrinkHistoryState";
import { type GeneralState } from "@/types/store/GeneralState";
import { type UserDataState } from "@/types/store/UserDataState";

import {
  Profile,
  saveProfileChange,
  SyncResult,
  syncWithServer,
} from "@/utils/database";
import { saveUserName } from "@/utils/auth";

/** The app has no use for the date of the last change */
const toUserMetrics = ({ updatedAt: _, ...metrics }: Profile) => metrics;

/**
 * Returns a function that exchanges all changes with the server and shows the
 * changes of other devices in the app.
 */
function useServerSync() {
  const store = useStore<UserDataState & DrinkHistoryState>();

  return useCallback(
    (userId: string, { checkLegacy = false } = {}) => {
      const showResult = async (result: SyncResult) => {
        // The user may have signed out in the meantime
        if (store.getState().userData.userAuth.uid !== userId) return false;

        const { drinks, removed, profile, userName } = result;
        if (profile) store.dispatch(setUserMetrics(toUserMetrics(profile)));
        // The middleware finishes once the drinks are stored on the device
        await store.dispatch(mergeHistory({ drinks, removed }));
        if (userName) saveUserName(userName);
        return true;
      };

      return syncWithServer(userId, {
        localHistory: store.getState().drinkHistory,
        checkLegacy,
        onResult: showResult,
      });
    },
    [store]
  );
}

/**
 * Keeps the data of a logged in user in sync with the server: when the app is
 * opened, when the internet becomes reachable and when the profile changes.
 */
function useDatabaseSync() {
  const syncWithServer = useServerSync();

  const isInternetReachable = useSelector(
    (state: GeneralState) => state.general.networkStatus.isReachable
  );
  const userMetrics = useSelector(
    (state: UserDataState) => state.userData.userMetrics
  );
  const userUID = useSelector(
    (state: UserDataState) => state.userData.userAuth.uid
  );

  /** Has to come first, so that the first sync finds the profile */
  useEffect(() => {
    if (!userUID) return;

    saveProfileChange(userUID, userMetrics).then((isChanged) => {
      if (isChanged && isInternetReachable) syncWithServer(userUID);
    });
  }, [userMetrics, userUID]);

  useEffect(() => {
    if (!userUID || !isInternetReachable) return;

    const syncEverything = () => syncWithServer(userUID, { checkLegacy: true });
    syncEverything();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") syncEverything();
    });
    return () => subscription.remove();
  }, [isInternetReachable, userUID]);
}

export { useDatabaseSync, useServerSync, toUserMetrics };
